import { localize as L } from "../i18n/index.js?v=9.99.44";
import { portalCairoClock } from "../utils/portalClock.js?v=9.99.44";
import { escapeHtml as e } from "../utils/escapeHtml.js?v=9.99.44";
export const homeworkExpired = (material, date = portalCairoClock().date) =>
  /^\d{4}-\d{2}-\d{2}$/.test(String(material.due_date || "").slice(0, 10)) &&
  String(material.due_date).slice(0, 10) < date;
export const homeworkWasSubmitted = (material) =>
  Boolean(
    material.submitted_at ||
      ["pending", "approved", "rejected", "submitted"].includes(
        material.submission_status,
      ),
  );
export function homeworkStatus(material) {
  if (homeworkExpired(material) && !homeworkWasSubmitted(material))
    return L("لم يتم التسليم", "Not submitted");
  return (
    {
      approved: L("تمت مراجعة الواجب", "Homework reviewed"),
      pending: L("تم التسليم (قيد المراجعة)", "Submitted (under review)"),
      rejected: L("طلب المعلم إعادة الحل", "Resubmission requested"),
      submitted: L("تم التسليم", "Submitted"),
    }[material.submission_status] || (homeworkWasSubmitted(material)?L("تم التسليم", "Submitted"):L("لم يُسلّم بعد", "Not submitted yet"))
  );
}
export function renderHomeworkUpload(material) {
  const expired = homeworkExpired(material),
    submitted = homeworkWasSubmitted(material),
    closed = expired || material.can_submit === false;
  if (material.submission_status === "approved")
    return `<p role="status">${L("تم اعتماد الحل. يُحتفظ بسجل المراجعة وتُحذف نسخة الملف لتوفير المساحة.", "Solution approved. The review record is kept and the uploaded file is removed to free space.")}</p>`;
  if (closed)
    return `<p role="status" style="padding:12px;border:1px solid #fecaca;border-radius:10px;background:#fff1f2;color:#9f1239;font-weight:700">${expired ? (submitted ? L("انتهى موعد التسليم. تسليمك السابق محفوظ.", "The deadline has passed. Your previous submission is retained.") : L("لم يتم التسليم — انتهى الموعد وأُغلق الرفع.", "Not submitted — the deadline has passed and uploads are closed.")) : L("أغلق المعلم استقبال التسليمات.", "The teacher closed submissions.")}</p>`;
  if (!material.id) return "";
  return `<div style="display:grid;gap:10px;margin-top:12px"><input type="file" id="hw-file-input-${e(material.id)}" accept="application/pdf,image/jpeg,image/png,image/webp" hidden onchange="window.centrlyApp.handleStudentHomeworkUpload('${e(material.id)}',this.files[0])"><button class="bs-button" type="button" id="hw-upload-btn-${e(material.id)}" style="min-height:44px;background:#0f766e;color:white;border-color:#0f766e" onclick="document.getElementById('hw-file-input-${e(material.id)}').click()">${submitted ? L("تعديل / إعادة رفع الحل", "Replace / resubmit solution") : L("رفع حل الواجب (PDF أو صورة)", "Upload homework (PDF or image)")}</button><small>${L("PDF أو صورة واضحة، حتى ٢٥ ميجابايت.", "PDF or a clear image, up to 25 MB.")}</small></div>`;
}
export function renderHomeworkPdfHelp() {
  return `<details style="padding:14px;margin:12px 0;border:1px solid #bbf7d0;border-radius:12px;background:#f0fdf4"><summary style="cursor:pointer;min-height:44px;font-weight:700">${L("إزاي أحوّل صور الحل إلى PDF؟", "How do I turn solution photos into a PDF?")}</summary><ol style="padding-inline-start:24px;line-height:1.9"><li>${L("صوّر صفحات الحل بوضوح ورتّبها.", "Take clear photos of the solution pages and put them in order.")}</li><li>${L("استخدم «طباعة / حفظ كـ PDF» من هاتفك، أو أداة تحويل الصور.", "Use Print / Save as PDF on your phone, or an image conversion tool.")} <a href="https://www.ilovepdf.com/jpg_to_pdf" target="_blank" rel="noopener noreferrer">${L("فتح أداة التحويل", "Open conversion tool")}</a></li><li>${L("ارجع للواجب واضغط رفع الحل واختَر الملف. تقدر ترفع صورة مباشرة أيضًا.", "Return to the homework, press Upload and choose the file. You can also upload an image directly.")}</li></ol></details>`;
}
