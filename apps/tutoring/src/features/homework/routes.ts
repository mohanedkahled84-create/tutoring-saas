import {purgeApprovedHomework} from './cleanup.js';
import {checkCommercialStorage} from '../../shared/utils/commercialStorage.js';
import { Router, Request, Response } from "express";
import { z } from "zod";
import { AuthenticatedRequest } from "../../shared/types/index.js";
import { getServiceSupabaseClient } from "../../supabase.js";
import { config } from "../../shared/config/index.js";
import { verifyParentPortalToken } from "../../shared/utils/tokens.js";
import { logger } from "../../shared/utils/logger.js";
import { validateFileUpload } from "../../shared/utils/fileUploadValidator.js";
import { homeworkSubmissionRateLimiter } from "../../shared/middleware/rateLimit.js";

import { HOMEWORK_BUCKET, HOMEWORK_MAX_BYTES, homeworkObject, ownsHomeworkObject, signHomeworkFile } from "./files.js";
import {materialMatchesGroups} from '../materials/targets.js';

export const homeworkRouter = Router();
export const publicHomeworkRouter = Router();

// Validation Schemas
const submitHomeworkSchema = z.object({
  token: z.string().min(1, "Token is required"),
  material_id: z.string().uuid("Invalid material_id"),
  file_url: z.string().url("Invalid file_url").optional(),
  file_data: z.string().optional(),
  file_name: z.string().optional(),
  file_size: z.number().optional(),
}).refine((data) => data.file_url || data.file_data, {
  message: "يجب توفير ملف الواجب (file_data أو file_url)",
});

const reviewHomeworkSchema = z.object({
  status: z.enum(["approved", "rejected"]),
  teacher_notes: z.string().optional(),
});

/**
 * Public Endpoint: POST /api/public/homework/submit
 * Student uploads/submits their homework PDF
 */
publicHomeworkRouter.post("/submit", homeworkSubmissionRateLimiter, async (req: Request, res: Response): Promise<void> => {
  const parsed = submitHomeworkSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.issues } });
    return;
  }

  const { token, material_id, file_name, file_size } = parsed.data;
  let file_url = parsed.data.file_url;
  const file_data = parsed.data.file_data;
  const supabase = getServiceSupabaseClient();

  try {
    // 1. Resolve student by token
    const verified = verifyParentPortalToken(token);
    let studentId = verified?.student_id || null;
    let tenantId = verified?.tenant_id || null;

    if (!studentId || !tenantId) {
      const { data: student } = await supabase
        .from("students")
        .select("id, tenant_id")
        .eq("parent_portal_token", token)
        .maybeSingle();

      if (!student) {
        res.status(401).json({ error: { code: "UNAUTHORIZED", message: "رابط الطالب غير صالح أو منتهي الصلاحية" } });
        return;
      }
      studentId = student.id;
      tenantId = student.tenant_id;
    }

    const entitlement=await supabase.rpc('commercial_limits',{p_tenant:tenantId});
    if(entitlement.error)throw entitlement.error;
    if(!entitlement.data?.legacy && !entitlement.data?.active){res.status(403).json({error:{code:'LEARNING_UNAVAILABLE',message:'تسليم الواجب غير متاح حاليًا؛ تواصل مع المدرس'}});return;}
    // 2. Verify material belongs to same tenant AND is explicitly designated as homework (C-05)
    const { data: isTargetValid, error: targetError } = await supabase.rpc("homework_target_allowed", {
      p_material: material_id,
      p_tenant: tenantId,
      p_student: studentId,
    });
    if(targetError)throw targetError;

    if (!isTargetValid) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "الواجب غير موجود أو لا ينتمي لنفس المعلم" } });
      return;
    }
    const policy=await supabase.rpc('homework_accepts_submission',{p_material:material_id,p_tenant:tenantId});
    if(policy.error)throw policy.error;
    if(!policy.data){res.status(409).json({error:{code:'HOMEWORK_CLOSED',message:'انتهى موعد التسليم، والمعلم أغلق استقبال التسليمات المتأخرة'}});return;}

    const materialResult=await supabase.from('study_materials').select('type').eq('id',material_id).eq('tenant_id',tenantId).single();
    if(materialResult.error)throw materialResult.error;
    if(!entitlement.data?.legacy && !entitlement.data?.teaching_platform && ['video','online_quiz'].includes(materialResult.data?.type)){res.status(403).json({error:{code:'LEARNING_UNAVAILABLE',message:'هذا المحتوى متاح في البرو فقط'}});return;}

    // Keep the previous file until the replacement upload AND DB write succeed.
    const { data: priorSub, error: priorError } = await supabase
      .from("homework_submissions").select("file_url")
      .eq("tenant_id", tenantId).eq("material_id", material_id).eq("student_id", studentId).maybeSingle();
    if (priorError) throw priorError;

    // 3. If base64 file_data provided, inspect magic bytes & upload securely (C-05)
    if (file_data) {
      let contentType = "application/pdf";
      const mimeMatch = file_data.match(/^data:([^;]+);base64,/);
      if (mimeMatch && mimeMatch[1]) {
        contentType = mimeMatch[1].toLowerCase();
      } else if (file_name) {
        const lowerName = file_name.toLowerCase();
        if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) contentType = "image/jpeg";
        else if (lowerName.endsWith(".png")) contentType = "image/png";
        else if (lowerName.endsWith(".webp")) contentType = "image/webp";
        else if (lowerName.endsWith(".pdf")) contentType = "application/pdf";
      }

      const commaIdx = file_data.indexOf(",");
      const base64Clean = (commaIdx !== -1 && commaIdx < 100) ? file_data.slice(commaIdx + 1) : file_data;
      if (base64Clean.length % 4 !== 0) {
        res.status(400).json({ error: { code: "INVALID_FILE", message: "صيغة الملف غير صالحة" } });
        return;
      }
      if (base64Clean.length > Math.ceil(HOMEWORK_MAX_BYTES / 3) * 4) {
        res.status(413).json({ error: { code: "FILE_TOO_LARGE", message: "الحد الأقصى لملف الواجب 25 ميجابايت" } });
        return;
      }
      const fileBuffer = Buffer.from(base64Clean, "base64");

      const defaultFilename = contentType.startsWith("image/") ? "homework.jpg" : "homework.pdf";
      // Match the private bucket limit; reject before any upload or deletion.
      const validation = validateFileUpload({
        buffer: fileBuffer,
        originalFilename: file_name || defaultFilename,
        declaredMimeType: contentType,
        maxSizeBytes: HOMEWORK_MAX_BYTES,
      });

      if (!validation.isValid || !validation.sanitizedFilename || !validation.detectedMimeType) {
        res.status(400).json({ error: { code: "INVALID_FILE", message: "الملف مرفوض: " + (validation.error || "نوع غير مدعوم") } });
        return;
      }
      if(!await checkCommercialStorage(supabase,tenantId!,fileBuffer.length,res))return;
      const storagePath = `${tenantId}/${material_id}/${studentId}_${Date.now()}_${validation.sanitizedFilename}`;

      const { error: uploadError } = await supabase.storage
        .from(HOMEWORK_BUCKET)
        .upload(storagePath, fileBuffer, {
          contentType: validation.detectedMimeType,
          upsert: false,
        });

      if (uploadError) {
        logger.error(`[Homework] Storage upload error: ${uploadError.message}`);
        res.status(500).json({ error: { code: "STORAGE_ERROR", message: `تعذر حفظ الملف في السحابة: ${uploadError.message}` } });
        return;
      }

      // Persist the durable object path; signed URLs are generated when read.
      file_url = storagePath;
    }

    const incomingObject = homeworkObject(file_url);
    if (file_url && (!incomingObject || !ownsHomeworkObject(incomingObject.path, tenantId!, material_id, studentId!))) {
      res.status(400).json({ error: { code: "INVALID_FILE", message: "رابط الملف لا يخص هذا الطالب والواجب" } });
      return;
    }
    if (!file_url) {
      res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "تعذر استخراج رابط ملف الواجب" } });
      return;
    }

    // The server has verified this identity. One database operation rechecks
    // targeting while locking the assignment; never bypass a rejected RPC.
    const fallbackFilename = file_name || (file_data?.startsWith("data:image/") ? "homework.jpg" : "homework.pdf");
    let submission: any = null;
    let submitErr: any = null;

    const rpcRes = await supabase.rpc("submit_verified_homework", {
      p_student: studentId,
      p_tenant: tenantId,
      p_material: material_id,
      p_file_url: incomingObject!.path,
      p_file_name: fallbackFilename,
      p_file_size: file_size || null,
    });
    submission=rpcRes.data;submitErr=rpcRes.error;

    if (submitErr || !submission) {
      // On a connection failure the write may have committed. Never delete a
      // potentially referenced file or retry that unknown-outcome submission.
      if(file_data && incomingObject && ['42501','23514','22023'].includes(submitErr?.code)){
        await supabase.storage.from(incomingObject.bucket).remove([incomingObject.path]);
      }
      if(submitErr?.code==='42501'){
        res.status(403).json({error:{code:'FORBIDDEN',message:'الواجب لم يعد متاحًا لمجموعتك'}});return;
      }
      if(submitErr?.message?.includes('HOMEWORK_CLOSED')){res.status(409).json({error:{code:'HOMEWORK_CLOSED',message:'انتهى موعد التسليم، والمعلم أغلق استقبال التسليمات المتأخرة'}});return;}
      logger.error(`[Homework] Submit error: ${submitErr?.message || "Failed to persist submission"}`);
      res.status(500).json({ error: { code: "DB_ERROR", message: "فشل حفظ بيانات الواجب" } });
      return;
    }

    const previousObject = homeworkObject(priorSub?.file_url);
    if (previousObject && previousObject.path !== incomingObject?.path && ownsHomeworkObject(previousObject.path, tenantId!, material_id, studentId!)) {
      const { error: cleanupError } = await supabase.storage.from(previousObject.bucket).remove([previousObject.path]);
      if (cleanupError) logger.warn("[Homework] Previous file cleanup failed; replacement remains saved");
    }
    submission.file_url = await signHomeworkFile(supabase, incomingObject!.path, tenantId!, material_id, studentId!);
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ success: true, submission });
  } catch (err) {
    logger.error(`[Homework] Submit exception: ${(err as Error).message}`);
    res.status(500).json({ error: { code: "SERVER_ERROR", message: "حدث خطأ غير متوقع" } });
  }
});

/**
 * Protected Endpoint: GET /api/homework/submissions
 * Lists submissions, split into submitted (مين سلّم) vs missing (مين لسه)
 */
homeworkRouter.get("/submissions", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const tenantId = req.user?.tenant_id;
  if (!tenantId) {
    res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Tenant ID required" } });
    return;
  }

  const requestedMaterialId = req.query.material_id as string | undefined;
  const requestedGroupId = req.query.group_id as string | undefined;
  const supabase = (config.supabaseServiceRoleKey ? getServiceSupabaseClient() : req.supabase) || getServiceSupabaseClient();

  try {
    // 1. Fetch all active homework assignments for this teacher/tenant
    let materialsQuery = supabase
      .from("study_materials")
      .select("id, title, description, group_id, group_ids, due_date, allow_late_submission, academic_year_id, created_at, book_name, pages, questions, url")
      .eq("tenant_id", tenantId)
      .eq("is_homework", true)
      .order("created_at", { ascending: false });

    const { data: homeworkList, error: hwErr } = await materialsQuery;
    if (hwErr) {
      res.status(500).json({ error: { code: "DB_ERROR", message: hwErr.message } });
      return;
    }

    const assignments: any[] = (homeworkList || []).filter((m:any)=>!requestedGroupId || requestedGroupId==='all' || materialMatchesGroups(m,[requestedGroupId]));
    if (assignments.length === 0) {
      res.json({
        assignments: [],
        current_homework: null,
        submitted: [],
        missing: [],
      });
      return;
    }

    // Determine current selected homework
    const currentHomework = requestedMaterialId
      ? assignments.find((h: any) => h.id === requestedMaterialId) || assignments[0]
      : assignments[0];

    // 2. Fetch all submissions for current homework
    const { data: submissions, error: subErr } = await supabase
      .from("homework_submissions")
      .select("id, material_id, student_id, file_url, file_name, file_size, status, teacher_notes, submitted_at, reviewed_at")
      .eq("material_id", currentHomework.id)
      .eq("tenant_id", tenantId)
      .order("submitted_at", { ascending: false });

    if (subErr) {
      res.status(500).json({ error: { code: "DB_ERROR", message: subErr.message } });
      return;
    }

    const submittedStudentsMap = new Set((submissions || []).map((s: any) => s.student_id));

    // 3. Fetch all tenant students to reliably resolve student details
    const { data: allTenantStudents } = await supabase
      .from("students")
      .select("id, name, code, student_code, student_phone, parent_phone, group_id")
      .eq("tenant_id", tenantId);

    const studentMap = new Map<string, any>((allTenantStudents || []).map((s: any) => [s.id, s]));
    const {data:memberships,error:membershipError}=await supabase.from('group_students').select('student_id,group_id').eq('tenant_id',tenantId);
    if(membershipError)throw membershipError;
    const studentGroups=new Map<string,Set<string>>();
    for(const student of allTenantStudents || [])studentGroups.set(student.id,new Set(student.group_id?[student.group_id]:[]));
    for(const membership of memberships || [])studentGroups.get(membership.student_id)?.add(membership.group_id);

    // Eligible students for this homework (group-filtered if assignment has group_id)
    const eligibleStudents: any[] = (allTenantStudents || []).filter((s: any) => {
      const groups=studentGroups.get(s.id) || new Set<string>();
      return materialMatchesGroups(currentHomework,groups) && (!requestedGroupId || requestedGroupId==='all' || groups.has(requestedGroupId));
    });

    // Missing students: enrolled but not in submittedStudentsMap
    const missing = eligibleStudents
      .filter((s: any) => !submittedStudentsMap.has(s.id))
      .map((s: any) => ({
        id: s.id,
        name: s.name,
        code: s.code || s.student_code || "—",
        phone: s.student_phone || s.parent_phone || "",
        student_phone: s.student_phone || "",
        parent_phone: s.parent_phone || "",
        group_id: s.group_id,
      }));

    // Formatted submitted students list
    const submitted = await Promise.all((submissions || []).filter((sub:any)=>!requestedGroupId || requestedGroupId==='all' || studentGroups.get(sub.student_id)?.has(requestedGroupId)).map(async (sub: any) => {
      const student = studentMap.get(sub.student_id) || sub.students || {};
      return {
        id: sub.id,
        student_id: sub.student_id,
        student_name: student.name || sub.students?.name || "طالب",
        student_code: student.student_code || student.code || sub.students?.student_code || sub.students?.code || "—",
        student_phone: student.student_phone || student.parent_phone || sub.students?.student_phone || sub.students?.parent_phone || "",
        file_url: await signHomeworkFile(supabase, sub.file_url, tenantId, sub.material_id, sub.student_id),
        file_name: sub.file_name,
        file_size: sub.file_size,
        status: sub.status,
        teacher_notes: sub.teacher_notes,
        submitted_at: sub.submitted_at,
        reviewed_at: sub.reviewed_at,
      };
    }));

    res.setHeader("Cache-Control", "private, no-store");
    res.json({
      assignments,
      current_homework: currentHomework,
      submitted,
      missing,
    });
  } catch (err) {
    logger.error(`[Homework] List error: ${(err as Error).message}`);
    res.status(500).json({ error: { code: "SERVER_ERROR", message: "فشل جلب قائمة الواجبات" } });
  }
});

/**
 * Protected Endpoint: PUT /api/homework/submissions/:id/review
 * Teacher approves or rejects a student's homework submission
 */
homeworkRouter.put("/submissions/:id/review", async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const parsed = reviewHomeworkSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: { code: "VALIDATION_ERROR", details: parsed.error.issues } });
    return;
  }

  const submissionId = req.params.id;
  const { status, teacher_notes } = parsed.data;
  const tenantId = req.user?.tenant_id;
  if (!tenantId) {
    res.status(403).json({ error: { code: "NO_TENANT_CONTEXT", message: "اختر حساب المدرس أولًا" } });
    return;
  }
  const reviewerId = req.user?.id;
  const supabase = (config.supabaseServiceRoleKey ? getServiceSupabaseClient() : req.supabase) || getServiceSupabaseClient();

  try {
    // 1. Fetch existing submission
    const { data: existingSub, error: fetchErr } = await supabase
      .from("homework_submissions")
      .select("id, tenant_id, file_url, material_id, student_id, status")
      .eq("id", submissionId)
      .eq("tenant_id", tenantId)
      .maybeSingle();

    if (fetchErr || !existingSub) {
      res.status(404).json({ error: { code: "NOT_FOUND", message: "تسليم الواجب غير موجود" } });
      return;
    }

    // File deletion is performed only after the review has persisted successfully.
    // 3. Update homework_submissions record
    const updatePayload: any = {
      status,
      teacher_notes: teacher_notes || null,
      reviewed_at: new Date().toISOString(),
      reviewed_by: reviewerId || null,
    };

    if (status === "approved") {
      // Retain the object reference until Storage confirms deletion, so failures can retry.
      updatePayload.file_purged = !existingSub.file_url;
      if(!existingSub.file_url)updatePayload.file_size = 0;
    }

    const { data: updated, error } = await supabase
      .from("homework_submissions")
      .update(updatePayload)
      .eq("id", submissionId)
      .eq("tenant_id", tenantId)
      .select("*")
      .single();

    if (error) {
      res.status(500).json({ error: { code: "DB_ERROR", message: error.message } });
      return;
    }

    let storageCleanupPending=false;
    if(status==='approved' && existingSub.file_url){try{const purged=await purgeApprovedHomework(supabase,{...updated,file_url:existingSub.file_url});if(purged){updated.file_url=null;updated.file_purged=true;updated.file_size=0;}else storageCleanupPending=true;}catch{storageCleanupPending=true;logger.warn('[Homework] Approved file cleanup queued for retry');}}

    // 4. Update attendance records for this student to mark homework as 'done'
    if (status === "approved" && existingSub.student_id) {
      try {
        const { data: latestAtt } = await supabase
          .from("attendance")
          .select("id")
          .eq("student_id", existingSub.student_id)
          .eq("tenant_id", tenantId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (latestAtt?.id) {
          await supabase
            .from("attendance")
            .update({ homework_status: "done" })
            .eq("id", latestAtt.id);
        }
      } catch (attErr) {
        logger.warn(`[Homework] Attendance sync warning: ${(attErr as Error).message}`);
      }
    }

    res.json({ success: true, submission: updated, storage_cleanup_pending:storageCleanupPending });
  } catch (err) {
    logger.error(`[Homework] Review exception: ${(err as Error).message}`);
    res.status(500).json({ error: { code: "SERVER_ERROR", message: "فشل تحديث حالة مراجعة الواجب" } });
  }
});
