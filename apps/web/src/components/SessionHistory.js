import { localize as L, formatLocale } from "../i18n/index.js?v=9.99.53";
import { escapeHtml as e } from "../utils/escapeHtml.js?v=9.99.53";
import { request } from "../services/api.js?v=9.99.53";
import { renderRouteSkeleton } from "./RouteSkeleton.js?v=9.99.53";
import { portalCairoClock } from "../utils/portalClock.js?v=9.99.53";
export const recordedGroupsToday = (
  rows = [],
  date = portalCairoClock().date,
) =>
  new Set(
    rows
      .filter(
        (row) =>
          row.session_date === date &&
          !row.is_extra &&
          ["ended", "in_progress"].includes(row.status),
      )
      .map((row) => row.group_id),
  );
const statusText = (status) =>
  ({
    ended: L("منتهية", "Ended"),
    cancelled: L("ملغاة", "Cancelled"),
    rescheduled: L("مؤجلة", "Rescheduled"),
    in_progress: L("جارية", "In progress"),
    scheduled: L("مجدولة", "Scheduled"),
  })[status] || status;
const footer = () =>
  `<button class="btn btn-secondary" onclick="window.centrlyApp.closeModal()">${L("إغلاق", "Close")}</button>`;
export function sessionArchiveRows(rows, groups = []) {
  return rows.length
    ? `<div style="display:grid;gap:12px">${rows.map((row) => `<article style="border:1px solid var(--centrly-line);border-radius:12px;padding:14px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div><strong>${e(groups.find((group) => group.id === row.group_id)?.name || row.groups?.name || L("حصة", "Class"))}</strong><p style="margin:4px 0">${e(row.session_date)} · ${e(statusText(row.status))}</p></div><button class="btn btn-secondary" style="min-height:44px" onclick="window.centrlyApp.openArchivedSession('${e(row.id)}')">${L("تفاصيل الحصة", "Class details")}</button></article>`).join("")}</div>`
    : `<p role="status">${L("لا توجد حصص في الفترة المختارة.", "No classes in the selected period.")}</p>`;
}
function receiptView(summary, session = {}) {
  const money = (value) =>
    Number(value || 0).toLocaleString(formatLocale(), {
      maximumFractionDigits: 2,
    });
  const fields = [
    [L("الحاضرون", "Present"), summary.present_count],
    [L("الغائبون", "Absent"), summary.absent_count],
    [L("المعفون", "Exempt"), summary.exempt_count],
    [L("حضور التعويض", "Makeup attendance"), summary.makeup_count],
    [
      L("إجمالي إيراد الحصة", "Total class revenue"),
      money(summary.total_revenue),
    ],
    [L("حصة السنتر", "Center share"), money(summary.center_share)],
    [L("صافي حصة المدرس", "Net teacher share"), money(summary.teacher_share)],
  ];
  return `<section data-session-receipt style="display:grid;gap:16px"><h3 style="margin:0">${e(summary.group_name || session.group?.name || "")}</h3><p>${e(session.session_date || "")}</p><p>${L("المبالغ بالجنيه المصري. الإيصال خاص بهذه الحصة فقط.", "Amounts are in EGP. This receipt covers this class only.")}</p><dl style="margin:0;display:grid;gap:10px">${fields.map(([label, value]) => `<div style="display:flex;justify-content:space-between;gap:14px;border-bottom:1px solid var(--centrly-line);padding:8px 0"><dt>${label}</dt><dd style="margin:0;font-weight:800">${e(value ?? "—")}</dd></div>`).join("")}</dl></section>`;
}
export function registerSessionHistoryActions(app) {
  let revision = 0;
  const context = () =>
    [app.user?.id, app.user?.tenant_id, app.delegation?.actor?.id || ""].join(
      ":",
    );
  const begin = (title) => {
    const key = ++revision,
      identity = context();
    app.showModal(
      title,
      `<div id="session-history-content">${renderRouteSkeleton("sessions")}</div>`,
      footer(),
    );
    const target = document.getElementById("session-history-content");
    return {
      target,
      valid: () =>
        key === revision && identity === context() && target?.isConnected,
    };
  };
  const fail = (job, retry) => {
    if (job.valid())
      job.target.innerHTML = `<p role="alert">${L("تعذر تحميل البيانات. حاول مجددًا.", "Could not load data. Please retry.")}</p><button class="btn btn-secondary" onclick="window.centrlyApp.${retry}">${L("إعادة المحاولة", "Retry")}</button>`;
  };
  app.openReceiptModal = async function (sessionId = this.sessionState?.id) {
    const session =
      sessionId === this.sessionState?.id
        ? this.sessionState
        : { id: sessionId };
    if (!session.id) return;
    const job = begin(L("إيصال تصفية الحصة", "Class settlement receipt"));
    try {
      const result = await request(
        "/sessions/" + encodeURIComponent(session.id) + "/receipt",
        { method: "POST", body: { send_via_whatsapp: false } },
      );
      if (job.valid())
        job.target.innerHTML = receiptView(result.summary, session);
    } catch {
      fail(job, "openReceiptModal()");
    }
  };
  app.openSessionArchive = function () {
    const today = portalCairoClock().date,
      from = new Date(Date.parse(today + "T12:00:00Z") - 30 * 86400000)
        .toISOString()
        .slice(0, 10);
    this.showModal(
      L("أرشيف الحصص", "Class archive"),
      `<form onsubmit="event.preventDefault();window.centrlyApp.loadSessionArchive()" style="display:flex;align-items:end;gap:12px;flex-wrap:wrap;margin-bottom:16px"><label>${L("من تاريخ", "From date")}<input id="sessionArchiveFrom" type="date" class="form-input" value="${from}" required></label><label>${L("إلى تاريخ", "To date")}<input id="sessionArchiveTo" type="date" class="form-input" value="${today}" required></label><button class="btn btn-primary" type="submit" style="min-height:44px">${L("عرض الحصص", "Show classes")}</button></form><div id="session-archive-results"></div>`,
      footer(),
    );
    return this.loadSessionArchive();
  };
  app.loadSessionArchive = async function () {
    const target = document.getElementById("session-archive-results");
    if (!target) return;
    const key = ++revision,
      identity = context(),
      from = document.getElementById("sessionArchiveFrom").value,
      to = document.getElementById("sessionArchiveTo").value;
    if (
      !from ||
      !to ||
      from > to ||
      Date.parse(to) - Date.parse(from) > 365 * 86400000
    ) {
      target.innerHTML = `<p role="alert">${L("اختر فترة صحيحة لا تتجاوز سنة.", "Choose a valid period of up to one year.")}</p>`;
      return;
    }
    target.innerHTML = renderRouteSkeleton("sessions");
    const job = {
      target,
      valid: () =>
        key === revision && identity === context() && target.isConnected,
    };
    try {
      const result = await request(
        "/sessions?from=" +
          encodeURIComponent(from) +
          "&to=" +
          encodeURIComponent(to),
      );
      if (job.valid()) {
        const rows = (Array.isArray(result) ? result : result.sessions || [])
          .filter((row) => row.status !== "scheduled")
          .sort((a, b) =>
            String(b.session_date).localeCompare(String(a.session_date)),
          );
        target.innerHTML = sessionArchiveRows(rows, this.groups);
      }
    } catch {
      fail(job, "loadSessionArchive()");
    }
  };
  app.openArchivedSession = async function (id) {
    const job = begin(L("تفاصيل الحصة المؤرشفة", "Archived class details"));
    try {
      const data = await request("/sessions/" + encodeURIComponent(id));
      if (!job.valid()) return;
      const rows = data.attendance || [],
        session = data.session || {},
        scores = data.quiz_scores || [];
      job.target.innerHTML = `<h3>${e(session.groups?.name || this.groups?.find((group) => group.id === session.group_id)?.name || "")}</h3><p>${e(session.session_date)} · ${e(statusText(session.status))}</p><p>${L("عدد سجلات الحضور", "Attendance records")}: ${rows.length}</p><div style="display:grid;gap:10px">${rows
        .map(
          (row) =>
            `<article style="padding:10px;border-bottom:1px solid var(--centrly-line)"><strong>${e(row.students?.name || row.student_name || "—")}</strong><p>${row.attended ? L("حاضر", "Present") : L("غائب", "Absent")}</p>${row.comment ? `<p>${e(row.comment)}</p>` : ""}${scores
              .filter((score) => score.student_id === row.student_id)
              .map(
                (score) =>
                  `<p>${L("الدرجة", "Grade")}: <bdi>${e(score.score)} / ${e(score.max_score)}</bdi></p>`,
              )
              .join(
                "",
              )}${row.homework_status ? `<small>${L("الواجب", "Homework")}: ${e({ done: L("تم التسليم", "Submitted"), partial: L("تسليم جزئي", "Partial"), missing: L("لم يتم التسليم", "Not submitted") }[row.homework_status] || row.homework_status)}</small>` : ""}</article>`,
        )
        .join(
          "",
        )}</div><button class="btn btn-secondary" onclick="window.centrlyApp.openReceiptModal('${e(id)}')">${L("إيصال التصفية", "Settlement receipt")}</button><button class="btn btn-secondary" onclick="window.centrlyApp.openSessionArchive()">${L("العودة للأرشيف", "Back to archive")}</button>`;
    } catch {
      fail(job, `openArchivedSession('${e(id)}')`);
    }
  };
}
