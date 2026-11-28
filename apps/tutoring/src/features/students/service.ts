import {portalPhone} from './portalIdentity.js';
import {
  Student,
  CreateStudentDTO,
  UpdateStudentDTO,
  PublicRegisterDTO,
  BulkImportPayload,
  ImportResult,
  IStudentsRepository,
  PortalLoginDTO,
  PortalLoginResult,
} from "./types.js";
import {
  parseCSV,
  mapRowToStudent,
  normalizePhoneNumber,
  isValidEgyptianPhone,
} from "./import.js";
import { generateParentPortalToken } from "../../shared/utils/tokens.js";

function normalizeDigits(str: unknown): string {
  if (!str && str !== 0) return "";
  return String(str)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .trim();
}

export class StudentsService {
  constructor(private readonly repo: IStudentsRepository) {}

  async listStudents(tenantId?: string, query?: string, groupId?: string): Promise<Student[]> {
    return this.repo.list(tenantId, query, groupId);
  }

  async getStudent(id: string): Promise<Student | null> {
    return this.repo.findById(id);
  }

  async createStudent(
    tenantId: string | undefined,
    data: CreateStudentDTO,
    userRole?: string
  ): Promise<Student> {
    if (!tenantId && userRole !== "admin") {
      throw new Error("NO_TENANT_CONTEXT");
    }

    if(data.student_phone && this.repo.findByPhone){
      const existing=await this.repo.findByPhone(tenantId,data.student_phone);
      if(existing)throw Object.assign(new Error('DUPLICATE_STUDENT_PHONE: الطالب مسجل بالفعل؛ يمكنك إضافته إلى مجموعة أخرى'),{existingStudent:{id:existing.id,name:existing.name,group_id:existing.group_id,group_ids:existing.group_ids || [],archived_at:(existing as any).archived_at}});
    }

    let codeToUse = normalizeDigits(data.student_code || data.code || "").trim();
    if (codeToUse) {
      // Validate uniqueness for manually specified code
      const existing = await this.repo.findByCode(tenantId, codeToUse);
      if (existing) {
        throw new Error(`DUPLICATE_STUDENT_CODE: كود الطالب (${codeToUse}) مسجل بالفعل للطالب "${existing.name}". لا يمكن تكرار الأكواد.`);
      }
    } else {
      // Auto-generate unique serial code
      let nextSerial = await this.repo.getHighestSerialCode(tenantId);
      while (await this.repo.findByCode(tenantId, String(nextSerial))) {
        nextSerial++;
      }
      codeToUse = String(nextSerial);
    }

    const autoPassword = data.portal_password || String(Math.floor(100000 + Math.random() * 900000));

    try {
      const student = await this.repo.create(tenantId, {
        name: data.name,
        parent_phone: data.parent_phone,
        student_phone: data.student_phone || null,
        code: codeToUse,
        student_code: codeToUse,
        notes: data.notes || null,
        fee_override: data.fee_override ?? null,
        exempt: data.exempt ?? false,
        portal_password: autoPassword,
      });

      if (student?.id && tenantId) {
        const token = generateParentPortalToken(student.id, tenantId, 365);
        await this.repo.update(student.id, { parent_portal_token: token }, student.tenant_id).catch(() => {});
        student.parent_portal_token = token;
      }
      return student;
    } catch (err: any) {
      const msg = err?.message || "";
      if(msg.includes('DUPLICATE_STUDENT_PHONE'))throw new Error('DUPLICATE_STUDENT_PHONE: رقم الطالب مسجل بالفعل لدى هذا المدرس');
      if (err?.code === "23505" || msg.includes("idx_students_tenant_code_unique") || msg.includes("idx_students_tenant_student_code_unique") || msg.includes("duplicate key value")) {
        throw new Error(`DUPLICATE_STUDENT_CODE: كود الطالب (${codeToUse}) مسجل بالفعل في المنصة. لا يمكن تكرار الأكواد.`);
      }
      throw err;
    }
  }

  async updateStudent(id: string, data: UpdateStudentDTO): Promise<Student | null> {
    if(data.student_phone && this.repo.findByPhone){
      const current=await this.repo.findById(id);
      const existing=current && await this.repo.findByPhone(current.tenant_id,data.student_phone);
      if(existing && existing.id!==id)throw new Error('DUPLICATE_STUDENT_PHONE: رقم الطالب مسجل بالفعل لطالب آخر لدى هذا المدرس');
    }
    const rawCode = data.code !== undefined ? data.code : (data.student_code !== undefined ? data.student_code : undefined);
    if (rawCode !== undefined && rawCode !== null) {
      const newCode = normalizeDigits(rawCode).trim();
      if (newCode) {
        const current = await this.repo.findById(id);
        if (current) {
          const existingWithCode = await this.repo.findByCode(current.tenant_id, newCode);
          if (existingWithCode && existingWithCode.id !== id) {
            throw new Error(`DUPLICATE_STUDENT_CODE: كود الطالب (${newCode}) مسجل بالفعل للطالب "${existingWithCode.name}". لا يمكن تكرار الأكواد.`);
          }
        }
      }
      data.code = newCode;
      data.student_code = newCode;
    }
    try {
      return await this.repo.update(id, data);
    } catch (err: any) {
      const msg = err?.message || "";
      if(msg.includes('DUPLICATE_STUDENT_PHONE'))throw new Error('DUPLICATE_STUDENT_PHONE: رقم الطالب مسجل بالفعل لدى هذا المدرس');
      if (err?.code === "23505" || msg.includes("idx_students_tenant_code_unique") || msg.includes("idx_students_tenant_student_code_unique") || msg.includes("duplicate key value")) {
        throw new Error(`DUPLICATE_STUDENT_CODE: كود الطالب مسجل بالفعل في المنصة لطالب آخر.`);
      }
      throw err;
    }
  }

  async deleteStudent(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  async publicRegister(
    data: PublicRegisterDTO
  ): Promise<{ student: Student; verification_message_queued: boolean }> {
    const student = await this.repo.create(data.tenant_id, {
      name: data.name,
      parent_phone: data.parent_phone,
      student_phone: data.student_phone || null,
    });

    await this.repo.enrollStudentInGroup(data.tenant_id, student.id, data.group_id);

    return {
      student,
      verification_message_queued: true,
    };
  }

  async bulkImport(
    tenantId: string | undefined,
    groupId: string,
    payload: BulkImportPayload,
    userRole?: string
  ): Promise<ImportResult> {
    if (!tenantId && userRole !== "admin") {
      throw new Error("NO_TENANT_CONTEXT");
    }

    // 1. Verify group exists
    const group = await this.repo.findGroupById(groupId);
    if (!group || (tenantId && group.tenant_id !== tenantId)) {
      throw new Error("GROUP_NOT_FOUND");
    }

    // 2. Parse input into raw row array
    let rawRows: Record<string, unknown>[] = [];
    if (Array.isArray(payload.rows) && payload.rows.length > 0) {
      rawRows = payload.rows;
    } else if (typeof payload.csv_content === "string" && payload.csv_content.trim().length > 0) {
      rawRows = parseCSV(payload.csv_content);
    } else {
      throw new Error("EMPTY_PAYLOAD");
    }

    if (rawRows.length === 0) {
      throw new Error("NO_DATA_ROWS");
    }

    // 3. Resolve starting serial sequence and build existing codes map to prevent duplicates
    let nextSerial = await this.repo.getHighestSerialCode(tenantId);
    const existingStudents = await this.repo.list(tenantId);
    const existingCodeMap = new Map<string, string>(); // code -> student name
    for (const s of existingStudents) {
      const c1 = (s.code || "").trim();
      const c2 = (s.student_code || "").trim();
      if (c1) existingCodeMap.set(c1, s.name);
      if (c2) existingCodeMap.set(c2, s.name);
    }
    const seenCodesInBatch = new Set<string>();

    const importedStudents: Array<{
      id: string;
      name: string;
      code: string;
      parent_phone: string;
      fee_override?: number | null;
      exempt?: boolean | null;
    }> = [];
    const errors: Array<{ row: number; name?: string; error: string }> = [];

    // 4. Process each row with row-level error resilience
    for (let i = 0; i < rawRows.length; i++) {
      const rowNum = i + 1;
      const raw = rawRows[i];
      const mapped = mapRowToStudent(raw, payload.column_mapping);

      const name = mapped.name?.trim();
      const parentPhone = normalizePhoneNumber(mapped.parent_phone);
      const studentPhone = normalizePhoneNumber(mapped.student_phone) || null;
      let code = mapped.code?.toString().trim() || mapped.student_code?.toString().trim();

      // Row Validation
      if (!name) {
        errors.push({ row: rowNum, error: "اسم الطالب مطلوب (Missing student name)" });
        continue;
      }

      if (!parentPhone || !isValidEgyptianPhone(parentPhone)) {
        errors.push({
          row: rowNum,
          name,
          error:
            "رقم ولي الأمر غير صالح - يجب أن يبدأ بـ 010 أو 011 أو 012 أو 015 ومكون من 11 رقماً",
        });
        continue;
      }

      if (studentPhone && !isValidEgyptianPhone(studentPhone)) {
        errors.push({
          row: rowNum,
          name,
          error:
            "رقم الطالب غير صالح - يجب أن يبدأ بـ 010 أو 011 أو 012 أو 015 ومكون من 11 رقماً",
        });
        continue;
      }

      if(studentPhone && this.repo.findByPhone){
        const existing=await this.repo.findByPhone(tenantId,studentPhone);
        if(existing){errors.push({row:rowNum,name,error:'رقم الطالب مسجل بالفعل للطالب '+existing.name+'؛ أضف سجله الحالي إلى المجموعة بدل إنشاء طالب جديد'});continue;}
      }

      // Ensure unique code: validate if code provided, or auto-assign non-colliding serial
      if (code) {
        if (seenCodesInBatch.has(code)) {
          errors.push({
            row: rowNum,
            name,
            error: `كود الطالب (${code}) مكرر في الملف نفسه. لا يمكن تكرار الأكواد.`,
          });
          continue;
        }
        if (existingCodeMap.has(code)) {
          const owner = existingCodeMap.get(code);
          errors.push({
            row: rowNum,
            name,
            error: `كود الطالب (${code}) مسجل بالفعل في المنصة للطالب "${owner}". لا يمكن تكرار الأكواد.`,
          });
          continue;
        }
        seenCodesInBatch.add(code);
      } else {
        while (existingCodeMap.has(String(nextSerial)) || seenCodesInBatch.has(String(nextSerial))) {
          nextSerial += 1;
        }
        code = String(nextSerial);
        seenCodesInBatch.add(code);
        nextSerial += 1;
      }

      // Parse fee override & exempt
      let feeOverride: number | null = null;
      if (
        mapped.fee_override !== undefined &&
        mapped.fee_override !== null &&
        mapped.fee_override !== ""
      ) {
        const parsedFee = Number(mapped.fee_override);
        if (!isNaN(parsedFee) && parsedFee >= 0) feeOverride = parsedFee;
      }

      let isExempt = false;
      if (mapped.exempt !== undefined && mapped.exempt !== null) {
        const exemptVal = String(mapped.exempt).toLowerCase().trim();
        if (
          exemptVal === "true" ||
          exemptVal === "1" ||
          exemptVal === "نعم" ||
          exemptVal === "معفي"
        ) {
          isExempt = true;
        }
      }

      try {
        const autoPassword = String(Math.floor(100000 + Math.random() * 900000));
        const student = await this.repo.create(tenantId, {
          name,
          parent_phone: parentPhone,
          student_phone: studentPhone,
          code,
          student_code: code,
          fee_override: feeOverride,
          exempt: isExempt,
          notes: mapped.notes || null,
          portal_password: autoPassword,
        });

        await this.repo.enrollStudentInGroup(tenantId, student.id, groupId);
        existingCodeMap.set(code, name);

        importedStudents.push({
          id: student.id,
          name: student.name,
          code: student.student_code || student.code || code,
          parent_phone: student.parent_phone,
          fee_override: student.fee_override,
          exempt: student.exempt,
        });
      } catch (rowErr: unknown) {
        const message = rowErr instanceof Error ? rowErr.message : "Row insertion failed";
        if (message.includes("idx_students_tenant_code_unique") || message.includes("idx_students_tenant_student_code_unique") || message.includes("23505")) {
          errors.push({ row: rowNum, name, error: `كود الطالب (${code}) مسجل بالفعل في المنصة لطالب آخر.` });
        } else {
          errors.push({ row: rowNum, name, error: message });
        }
      }
    }

    return {
      total_rows: rawRows.length,
      imported_count: importedStudents.length,
      skipped_count: errors.length,
      errors,
      imported_students: importedStudents,
    };
  }

  /**
   * DEV-PORTAL: Authenticate student or parent from unified /portal entry
   */
  async authenticatePortalUser(dto: PortalLoginDTO, tenantId?: string): Promise<PortalLoginResult> {
    const rawIdentifier = normalizeDigits(dto.identifier || "").trim();
    const rawPassword = normalizeDigits(dto.password || "").trim();

    if (!rawIdentifier || !rawPassword) {
      throw new Error("MISSING_CREDENTIALS");
    }

    const student = await this.repo.findByIdentifier(rawIdentifier, rawPassword, tenantId, dto.role);
    if (!student) {
      throw new Error("INVALID_CREDENTIALS");
    }

    const storedPassword = student.portal_password ? normalizeDigits(student.portal_password).trim() : "";
    if (!storedPassword || storedPassword !== rawPassword) {
      throw new Error("INVALID_CREDENTIALS");
    }

    const cleanIdent = rawIdentifier.replace(/[\s\-\(\)\.]/g, "");
    const cleanStudentPhone = (student.student_phone || "").replace(/[\s\-\(\)\.]/g, "");
    const cleanParentPhone = (student.parent_phone || "").replace(/[\s\-\(\)\.]/g, "");
    const identifierPhone=portalPhone(rawIdentifier),studentPhone=portalPhone(cleanStudentPhone),parentPhone=portalPhone(cleanParentPhone);

    let role: "parent" | "student" = "parent";
    // 1. If user explicitly requested a role (from /portal tabs), always respect user's choice:
    if (dto.role === "student" || dto.role === "parent") {
      role = dto.role;
    } else if (identifierPhone && identifierPhone === studentPhone && identifierPhone !== parentPhone) {
      // 2. Otherwise auto-detect strictly by phone match:
      role = "student";
    } else if (identifierPhone && identifierPhone === parentPhone && identifierPhone !== studentPhone) {
      role = "parent";
    } else if (identifierPhone && identifierPhone === studentPhone) {
      role = "student";
    }

    const token = generateParentPortalToken(student.id, student.tenant_id, 365);

    let siblings: Array<{ id: string; name: string; code: string; tenant_id: string; token: string }> = [];
    const normPhone = (value: string) => value.replace(/[^\d]/g, "").replace(/^0020|^20/, "0");
    const normIdent = normPhone(cleanIdent);
    const normStudent = normPhone(cleanStudentPhone);
    const normParent = normPhone(cleanParentPhone);
    const loggedInAsStudentPhoneOnly = Boolean(cleanStudentPhone) && normIdent === normStudent && normIdent !== normParent;
    if (role === "parent" && cleanParentPhone && normIdent === normParent && !loggedInAsStudentPhoneOnly) {
      try {
        const siblingTenantId = tenantId || student.tenant_id;
        const allSiblings = this.repo.findByParentPhone ? await this.repo.findByParentPhone(cleanParentPhone, siblingTenantId) : [];
        if (allSiblings.length > 0) {
          allSiblings.sort(
            (a, b) =>
              String(a.student_code || a.code || "").localeCompare(String(b.student_code || b.code || ""), undefined, { numeric: true }) ||
              String(a.name || "").localeCompare(String(b.name || ""), "ar")
          );
          // A child PIN does not prove access to siblings with different credentials.
          // The verified parent account provides the complete child directory.
          siblings = allSiblings.filter(s=>normalizeDigits(s.portal_password || '').trim()===rawPassword).map((s) => ({
            id: s.id,
            name: s.name,
            code: s.student_code || s.code || "",
            tenant_id: s.tenant_id,
            token: generateParentPortalToken(s.id, s.tenant_id, 365),
          }));
        }
      } catch (_) {}
    }

    return {
      success: true,
      token,
      student: {
        id: student.id,
        name: student.name,
        code: student.student_code || student.code || "",
        parent_phone: student.parent_phone,
        student_phone: student.student_phone || undefined,
        tenant_id: student.tenant_id,
      },
      role,
      students: siblings.length > 0 ? siblings : undefined,
    };
  }

  /**
   * DEV-PORTAL: Change portal password
   */
  async changePortalPassword(studentId: string, oldPassword: string, newPassword: string, tenantId?: string): Promise<void> {
    const student = await this.repo.findById(studentId, tenantId);
    if (!student) {
      throw new Error("STUDENT_NOT_FOUND");
    }

    if (!student.portal_password || student.portal_password !== oldPassword.trim()) {
      throw new Error("INVALID_OLD_PASSWORD");
    }

    if (!newPassword || newPassword.trim().length < 4) {
      throw new Error("PASSWORD_TOO_SHORT");
    }

    await this.repo.update(studentId, {
      portal_password: newPassword.trim(),
    }, tenantId);
  }
}

