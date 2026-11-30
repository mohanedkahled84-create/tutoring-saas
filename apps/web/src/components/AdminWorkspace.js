import {setLocale} from '../i18n/index.js?v=9.99.48';
import {html} from '../i18n/index.js?v=9.99.48';
import { escapeHtml as e } from "../utils/escapeHtml.js?v=9.99.48";
import { getIcon } from "../utils/icons.js?v=9.99.48";
import { getLocale } from "../utils/locale.js?v=9.99.48";
import { request } from "../services/api.js?v=9.99.48";
const en = () => getLocale() === "en",
  t = (ar, english) => (en() ? english : ar);
const arg = (value) => e(JSON.stringify(String(value ?? "")));
const n = (value) =>
  Number(value || 0).toLocaleString(en() ? "en-GB" : "ar-EG");
const money = (value) => `${n(value)} ${t("ج.م", "EGP")}`;
const date = (value) =>
  value && !Number.isNaN(Date.parse(value))
    ? new Date(value).toLocaleDateString(en() ? "en-GB" : "ar-EG", {
        timeZone: "Africa/Cairo",
        day: "numeric",
        month: "short",
      })
    : "—";
const icon = (name, size = 19) => getIcon(name, size, "currentColor");
const phone = (value) => {
  const p = String(value || "").replace(/\D/g, "");
  return /^01\d{9}$/.test(p) ? "2" + p : p;
};
const button = (text, call, primary = false) =>
  `<button type="button" class="hq-button ${primary ? "hq-primary" : ""}" onclick="window.centrlyApp.${call}">${text}</button>`;
const nav = (route, text) =>
  `<a class="hq-link" href="${adminRoutePath(route)}" onclick="event.preventDefault();window.centrlyApp.navigate('${route}')">${text}</a>`;
const empty = (title, body = "") =>
  `<div class="hq-empty">${icon("info", 27)}<h3>${title}</h3><p>${body}</p></div>`;
const statuses = () => ({
  active: t("نشط", "Active"),
  trial: t("تجريبي", "Trial"),
  expired: t("منتهي", "Expired"),
  other: t("حالات أخرى", "Other states"),
  pending: t("قيد المراجعة", "Pending"),
  pending_verification: t("بانتظار التفعيل", "Awaiting activation"),
  archived: t("مؤرشف", "Archived"),
  approved: t("معتمد", "Approved"),
  rejected: t("مرفوض", "Rejected"),
  open: t("مفتوح", "Open"),
  in_progress: t("قيد المتابعة", "In progress"),
  waiting_user: t("بانتظار العميل", "Waiting for customer"),
  resolved: t("تم الحل", "Resolved"),
});
const badge = (value) =>
  `<span class="hq-badge hq-${["active", "approved", "resolved"].includes(value) ? "green" : ["trial", "pending", "in_progress"].includes(value) ? "amber" : "gray"}">${e(statuses()[value] || value || "—")}</span>`;
export const ADMIN_PATHS = {
  "admin-dashboard": "/admin",
  "whatsapp-inbox": "/admin/inbox",
  "admin-tenants": "/admin/customers",
  "admin-proofs": "/admin/payments",
  "admin-outreach": "/admin/marketing",
  coupons: "/admin/offers",
  "admin-support": "/admin/support",
  "announcement-admin": "/admin/templates",
  "activity-logs": "/admin/delivery",
};
export const ADMIN_ROUTES = Object.keys(ADMIN_PATHS);
export function adminRoutePath(route) {
  return ADMIN_PATHS[route] || `/?route=${encodeURIComponent(route)}`;
}
export function adminPathRoute(path) {
  const p = path.replace(/\/$/, "");
  return (
    Object.entries(ADMIN_PATHS).find(([, v]) => v === p)?.[0] ||
    {
      "/admin/overview": "admin-dashboard",
      "/admin/tenants": "admin-tenants",
      "/admin/payment-proofs": "admin-proofs",
      "/admin/proofs": "admin-proofs",
      "/admin/outreach": "admin-outreach",
      "/admin/coupons": "coupons",
    }[p] ||
    null
  );
}
const sections = () => [
  [
    t("مساحة العمل", "Workspace"),
    [
      ["admin-dashboard", t("نظرة عامة", "Overview"), "dashboard"],
      ["whatsapp-inbox", t("صندوق المحادثات", "Inbox"), "whatsapp"],
      ["admin-tenants", t("العملاء والاشتراكات", "Customers"), "teachers"],
      ["admin-proofs", t("المدفوعات والتحصيل", "Payments"), "billing"],
    ],
  ],
  [
    t("النمو والتسويق", "Growth"),
    [
      ["admin-outreach", t("التسويق والمتابعات", "Marketing & CRM"), "reports"],
      ["coupons", t("العروض وأكواد الخصم", "Offers & coupons"), "gift"],
    ],
  ],
  [
    t("التشغيل", "Operations"),
    [
      ["admin-support", t("دعم المشتركين", "Customer support"), "support"],
      [
        "announcement-admin",
        t("قوالب الرسائل", "Message templates"),
        "materials",
      ],
      ["activity-logs", t("سجل التسليم", "Delivery log"), "activity"],
    ],
  ],
];
export function renderAdminShell(app, content) {
  const current = sections()
      .flatMap(([, rows]) => rows)
      .find((r) => r[0] === app.currentRoute),
    name =
      app.user?.full_name || app.user?.name || t("الإدارة", "Administrator");
  return `<div class="hq app-container" dir="${en() ? "ltr" : "rtl"}"><aside class="hq-sidebar app-sidebar" id="appSidebar" aria-label="${t("تنقل الإدارة", "Administration navigation")}"><a href="/admin" class="hq-brand" onclick="event.preventDefault();window.centrlyApp.navigate('admin-dashboard')"><span class="hq-brand-icon">C<span></span></span><span>centerly<span class="hq-brand-label">${t("مساحة الإدارة", "ADMIN WORKSPACE")}</span></span></a><button type="button" class="hq-icon-button mobile-close-btn" aria-label="${t("إغلاق القائمة", "Close menu")}" onclick="window.centrlyApp.toggleSidebar(true)">${icon("close")}</button><nav class="sidebar-nav">${sections()
    .map(
      ([title, rows]) =>
        `<div class="hq-nav-label">${title}</div>${rows.map(([route, label, i]) => `<a href="${adminRoutePath(route)}" class="hq-nav-link nav-link ${route === app.currentRoute ? "active" : ""}" ${route === app.currentRoute ? 'aria-current="page"' : ""} onclick="event.preventDefault();window.centrlyApp.navigate('${route}')">${icon(i)}<span>${label}</span>${route === "admin-proofs" && (app.adminProofsData?.payment_proofs || []).some((p) => p.status === "pending") ? '<span class="hq-nav-dot"></span>' : ""}</a>`).join("")}`,
    )
    .join(
      "",
    )}</nav><div class="hq-sidebar-bottom"><span class="hq-avatar">${e(name.slice(0, 1))}</span><div><strong>${e(name)}</strong><small>${t("مسؤول المنصة", "Platform administrator")}</small></div><button type="button" class="hq-icon-button" aria-label="${t("تسجيل الخروج", "Sign out")}" onclick="window.centrlyApp.logout()">${icon("logout")}</button></div></aside><div class="hq-main app-main"><header class="hq-topbar app-topbar"><div class="hq-row"><button id="sidebarToggle" class="hq-icon-button" aria-label="${t("فتح القائمة", "Open menu")}" onclick="window.centrlyApp.toggleSidebar()">${icon("menu")}</button><span class="hq-breadcrumb">${t("إدارة سنترلي", "Centerly admin")} <span>/</span> <b>${current?.[1] || ""}</b></span></div><div class="hq-row"><button class="hq-icon-button" aria-label="${t("تغيير اللغة", "Change language")}" onclick="window.centrlyApp.hqLocale()">${en() ? "ع" : "EN"}</button><span class="hq-topbar-date">${new Date().toLocaleDateString(en() ? "en-GB" : "ar-EG", { timeZone: "Africa/Cairo", weekday: "long", day: "numeric", month: "long" })}</span><span class="hq-avatar hq-avatar-small">${e(name.slice(0, 1))}</span></div></header><main id="mainContent" class="hq-content content-body" tabindex="-1">${content}</main></div></div>`;
}
function header(title, description, actions = "") {
  return `<div class="hq-page-header"><div><span class="hq-eyebrow">${t("سنترلي / الإدارة", "CENTERLY / ADMINISTRATION")}</span><h1>${title}</h1><p>${description}</p></div><div class="hq-actions">${actions}</div></div>`;
}
const panel = (title, body, action = "") =>
  `<section class="hq-panel"><div class="hq-panel-heading"><h2>${title}</h2>${action}</div>${body}</section>`;
const tenants = (app) => app.adminTenantsData?.tenants || [];
const liveTenants = (app) =>
  tenants(app).filter(
    (x) => !x.deleted_at && x.subscription_status !== "archived",
  );
const proofs = (app) => app.adminProofsData?.payment_proofs || [];
const leadStages = [
  ["جاهز للإرسال", "جاهز للتواصل", "Ready"],
  ["تم الإرسال", "تم التواصل", "Contacted"],
  ["تم الرد", "ردّ على الرسالة", "Replied"],
  ["عميل محتمل (مهتم)", "مهتم", "Interested"],
  ["أصبح عميل (مشترك)", "مشترك", "Converted"],
  ["غير مهتم", "غير مهتم", "Not interested"],
];
const leadStatus = (row) => row["حالة التواصل"] || leadStages[0][0],
  leadName = (row) => row["الاسم"] || t("جهة اتصال", "Contact"),
  leadPhone = (row) => phone(row["الرقم الدولي (واتساب)"] || row["رقم الهاتف"]);
const month = (value) =>
  new Date(value).toLocaleDateString("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
  });
function metric(label, value, detail, i, call) {
  return `<${call ? 'button type="button"' : "div"} class="hq-metric" ${call ? `onclick="window.centrlyApp.${call}"` : ""}><div class="hq-metric-top"><span>${label}</span>${icon(i)}</div><strong>${value}</strong><small>${detail}</small></${call ? "button" : "div"}>`;
}
function overview(app) {
  const rows = liveTenants(app),
    ps = proofs(app),
    pending = ps.filter((p) => p.status === "pending"),
    active = rows.filter((r) => r.subscription_status === "active"),
    trials = rows.filter((r) => r.subscription_status === "trial"),
    monthly = ps
      .filter(
        (p) =>
          p.status === "approved" &&
          month(p.reviewed_at || p.created_at) === month(Date.now()),
      )
      .reduce((s, p) => s + Number(p.amount || 0), 0),
    atRisk = rows.filter((r) => {
      const days =
        (Date.parse(r.subscription_ends_at || r.trial_ends_at) - Date.now()) /
        86400000;
      return days >= 0 && days <= 7;
    });
  return (
    header(
      t("كل اللي محتاج تتابعه، في مكان واحد.", "Your business, at a glance."),
      t(
        "تابع العملاء والتحصيل، وابدأ اليوم بالأمور التي تحتاج تدخلك.",
        "Track customers, payments, and the work that needs your attention.",
      ),
      button(
        icon("refresh") + t("تحديث البيانات", "Refresh"),
        "loadRouteData('admin-dashboard')",
      ) +
        nav(
          "whatsapp-inbox",
          icon("whatsapp") + t("افتح المحادثات", "Open inbox"),
        ),
    ) +
    `<div class="hq-stats">${metric(t("تحصيل هذا الشهر", "Collected this month"), money(monthly), t("مدفوعات معتمدة فقط", "Approved payments only"), "billing", "hqRevenue('month')")}${metric(t("اشتراكات نشطة", "Active subscriptions"), n(active.length), t("حسابات غير مؤرشفة", "Excludes archived accounts"), "teachers", "hqCustomers('active')")}${metric(t("مدفوعات تنتظر المراجعة", "Awaiting payment review"), n(pending.length), t("راجع الإيصال قبل الاعتماد", "Review receipts before approval"), "reports", "navigate('admin-proofs')")}${metric(t("في الفترة التجريبية", "On trial"), n(trials.length), t("فرص تفعيل جديدة", "New activation opportunities"), "calendar", "hqCustomers('trial')")}</div><div class="hq-overview-grid">${panel(
      t("قائمة العمل", "Your work queue"),
      `<div class="hq-task-list">${[
        [
          pending.length,
          t("إيصالات تحتاج مراجعة", "Receipts to review"),
          "navigate('admin-proofs')",
          "billing",
        ],
        [
          atRisk.length,
          t("اشتراكات تنتهي خلال ٧ أيام", "Subscriptions ending within 7 days"),
          "hqCustomers('ending')",
          "calendar",
        ],
        [
          rows.filter((r) => !Number(r.students_count)).length,
          t("عملاء لم يضيفوا طلابًا", "Customers with no students"),
          "hqCustomers('setup')",
          "students",
        ],
      ]
        .map(
          ([count, label, call, i]) =>
            `<button class="hq-task" onclick="window.centrlyApp.${call}"><span class="hq-task-icon">${icon(i)}</span><span><b>${label}</b><small>${t("افتح القائمة وراجع التفاصيل", "Open the list to review details")}</small></span><strong>${n(count)}</strong></button>`,
        )
        .join("")}</div>`,
    )}${panel(
      t("حالة العملاء", "Customer health"),
      `<div class="hq-health-total"><strong>${n(rows.length)}</strong><span>${t("عميل على المنصة", "customers on the platform")}</span></div><div class="hq-segmented-bar" aria-hidden="true">${[
        ["active", "#378676"],
        ["trial", "#d8a34b"],
        ["other", "#b3bdcc"],
      ]
        .map(
          ([s, c]) =>
            `<span style="flex:${rows.filter((r) => (s === "other" ? !["active", "trial"].includes(r.subscription_status) : r.subscription_status === s)).length};background:${c}"></span>`,
        )
        .join("")}</div><div class="hq-health-legend">${[
        ["active", active.length],
        ["trial", trials.length],
        [
          "other",
          rows.filter(
            (r) => !["active", "trial"].includes(r.subscription_status),
          ).length,
        ],
      ]
        .map(([s, count]) => `<div>${badge(s)}<b>${n(count)}</b></div>`)
        .join("")}</div>`,
    )}${panel(
      t("آخر العملاء", "Recent customers"),
      customerTable(
        rows
          .slice()
          .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
          .slice(0, 5),
        false,
      ),
      nav("admin-tenants", t("كل العملاء", "All customers")),
    )}${panel(
      t("التجديدات القريبة", "Upcoming renewals"),
      atRisk.length
        ? atRisk
            .slice(0, 5)
            .map(
              (r) =>
                `<div class="hq-list-row"><span class="hq-avatar">${e((r.name || "C").slice(0, 1))}</span><div><b>${e(r.name)}</b><small>${date(r.subscription_ends_at || r.trial_ends_at)}</small></div>${button(t("مراجعة", "Review"), `hqCustomer(${arg(r.id)})`)}</div>`,
            )
            .join("")
        : empty(
            t("لا توجد تجديدات خلال أسبوع", "No renewals in the next week"),
          ),
      nav("admin-tenants", t("إدارة الاشتراكات", "Manage subscriptions")),
    )}</div><div class="hq-note">${t("التحصيل الفعلي منفصل عن صافي الربح والمبالغ المتوقعة من الاشتراكات.", "Collected revenue is separate from net profit and projected subscriptions.")}</div>`
  );
}
function customerTable(rows, actions = true) {
  return rows.length
    ? `<div class="hq-table-scroll"><table class="hq-table"><thead><tr><th>${t("العميل", "Customer")}</th><th>${t("الاشتراك", "Subscription")}</th><th>${t("الطلاب", "Students")}</th><th>${t("التجديد", "Renewal")}</th>${actions ? "<th></th>" : ""}</tr></thead><tbody>${rows.map((r) => `<tr><td><button class="hq-text-button" onclick="window.centrlyApp.hqCustomer(${arg(r.id)})">${e(r.name)}</button><small>${e(r.full_name || r.email || "")}</small></td><td>${badge(r.deleted_at ? "archived" : r.subscription_status)}<small>${e(r.commercial?.name || r.plan_name || r.subscription_tier || "—")}</small></td><td>${n(r.students_count)}<small>${t("من", "of")} ${r.commercial?.students || r.students_limit ? n(r.commercial?.students || r.students_limit) : "—"}</small></td><td>${date(r.subscription_ends_at || r.trial_ends_at)}</td>${actions ? `<td>${button(t("إدارة", "Manage"), `hqCustomer(${arg(r.id)})`)}</td>` : ""}</tr>`).join("")}</tbody></table></div>`
    : empty(
        t("لا توجد نتائج", "No results"),
        t(
          "غيّر البحث أو الفلتر لعرض عملاء آخرين.",
          "Try a different search or filter.",
        ),
      );
}
export function filteredCustomers(app) {
  const q = (app.hqCustomerQuery || "").toLowerCase(),
    filter = app.hqCustomerFilter || "all";
  return tenants(app).filter((r) => {
    const archived = !!r.deleted_at || r.subscription_status === "archived",
      days =
        (Date.parse(r.subscription_ends_at || r.trial_ends_at) - Date.now()) /
        86400000;
    return (
      (filter === "archived" ? archived : !archived) &&
      (filter === "all" ||
        filter === "archived" ||
        (filter === "ending" && days >= 0 && days <= 7) ||
        (filter === "setup" && !Number(r.students_count)) ||
        r.subscription_status === filter) &&
      [r.name, r.full_name, r.email, r.phone, r.plan_name].some((v) =>
        String(v || "")
          .toLowerCase()
          .includes(q),
      )
    );
  });
}
function customers(app) {
  return (
    header(
      t("العملاء والاشتراكات", "Customers & subscriptions"),
      t(
        "كل مدرس وسنتر، حالة اشتراكه، وخطوته القادمة.",
        "Every teacher and center, subscription, and next step.",
      ),
      button(
        icon("download") + t("تصدير CSV", "Export CSV"),
        "hqExport('customers')",
      ) +
        button(
          icon("refresh") + t("تحديث", "Refresh"),
          "loadRouteData('admin-tenants')",
        ),
    ) +
    `<section class="hq-panel"><div class="hq-toolbar"><label class="hq-search">${icon("search")}<input aria-label="${t("البحث في العملاء", "Search customers")}" placeholder="${t("ابحث بالاسم، الهاتف، أو البريد…", "Search name, phone, or email…")}" value="${e(app.hqCustomerQuery || "")}" oninput="window.centrlyApp.hqSearchCustomers(this.value)"></label><label class="hq-filter-label">${t("عرض", "Show")}<select class="form-select" aria-label="${t("حالة العميل", "Customer status")}" onchange="window.centrlyApp.hqCustomerFilter=this.value;window.centrlyApp.renderMainContent()">${[
      ["all", t("كل العملاء", "All customers")],
      ["active", t("نشط", "Active")],
      ["trial", t("تجريبي", "Trial")],
      ["ending", t("تجديد خلال أسبوع", "Renewal within a week")],
      ["setup", t("لم يبدأ الإعداد", "No students yet")],
      ["expired", t("منتهي", "Expired")],
      ["archived", t("الأرشيف", "Archived")],
    ]
      .map(
        ([v, label]) =>
          `<option value="${v}" ${app.hqCustomerFilter === v ? "selected" : ""}>${label}</option>`,
      )
      .join(
        "",
      )}</select></label><span id="hqCustomerCount" class="hq-muted">${n(filteredCustomers(app).length)} ${t("عميل", "customers")}</span></div><div id="hqCustomerResults">${customerTable(filteredCustomers(app))}</div></section>`
  );
}
function payments(app) {
  const rows = proofs(app).filter(
      (p) => !app.hqProofTenant || p.tenant_id === app.hqProofTenant,
    ),
    filter = app.hqProofFilter || "pending",
    selected = rows.filter((p) => filter === "all" || p.status === filter);
  return (
    header(
      t("المدفوعات والتحصيل", "Payments & collections"),
      t(
        "راجع الإيصالات، وتابع المبالغ المعتمدة وتفاصيل كل عملية.",
        "Review receipts and track approved collections.",
      ),
      button(t("تفاصيل التحصيل", "Revenue breakdown"), "hqRevenue('all')") +
        button(t("تحديث", "Refresh"), "loadRouteData('admin-proofs')"),
    ) +
    `<div class="hq-stats hq-stats-three">${metric(t("تحصيل معتمد", "Approved collections"), money(rows.filter((p) => p.status === "approved").reduce((s, p) => s + Number(p.amount || 0), 0)), t("إجمالي السجلات المعتمدة", "Total approved records"), "billing", "hqRevenue('all')")}${metric(t("بانتظار المراجعة", "Pending review"), n(rows.filter((p) => p.status === "pending").length), t("لم تُعتمد بعد", "Not approved yet"), "reports")}${metric(t("طلبات مرفوضة", "Rejected requests"), n(rows.filter((p) => p.status === "rejected").length), t("راجع السبب مع العميل", "Review the reason with the customer"), "info")}</div><section class="hq-panel">${app.hqProofTenant ? `<p class="hq-note">${t("مدفوعات العميل المحدد", "Selected customer payments")} ${button(t("عرض كل العملاء", "Show all customers"), "hqProofTenant=null;window.centrlyApp.renderMainContent()")}</p>` : ""}<div class="hq-tabs">${["pending", "approved", "rejected", "all"].map((f) => button(f === "all" ? t("الكل", "All") : statuses()[f], `hqProofFilter='${f}';window.centrlyApp.renderMainContent()`, filter === f)).join("")}</div>${selected.length ? `<div class="hq-receipt-grid">${selected.map((p) => `<article class="hq-receipt"><div class="hq-between"><h3>${e(p.tenants?.name || p.tenant_name || t("عميل", "Customer"))}</h3>${badge(p.status)}</div><strong class="hq-receipt-amount">${money(p.amount)}</strong><dl><div><dt>${t("التاريخ", "Date")}</dt><dd>${date(p.created_at)}</dd></div><div><dt>${t("الوسيلة", "Method")}</dt><dd>${e(p.payment_method || "—")}</dd></div><div><dt>${t("المرجع", "Reference")}</dt><dd><bdi>${e(p.reference_number || p.reference || "—")}</bdi></dd></div></dl>${p.admin_notes ? `<p class="hq-note">${e(p.admin_notes)}</p>` : ""}<div class="hq-actions">${p.proof_image_url ? button(t("عرض الإيصال", "View receipt"), `openProofFullscreenModal(${arg(p.id)})`) : ""}${p.status === "pending" ? button(t("مراجعة واعتماد", "Review & approve"), `handleApproveProof(${arg(p.id)})`, true) + button(t("رفض", "Reject"), `handleRejectProofPrompt(${arg(p.id)})`) : ""}</div></article>`).join("")}</div>` : empty(t("لا توجد طلبات في هذه القائمة", "No requests in this list"))}</section>`
  );
}
export function filteredLeads(app) {
  const q = (app.hqLeadQuery || "").toLowerCase(),
    s = app.hqLeadFilter || "all";
  return (app.adminOutreachData?.leads || []).filter(
    (r) =>
      (s === "all" ||
        (s === "due" &&
          r.follow_up_at &&
          Date.parse(r.follow_up_at) <= Date.now() &&
          !["أصبح عميل (مشترك)", "غير مهتم"].includes(leadStatus(r))) ||
        leadStatus(r) === s) &&
      `${leadName(r)} ${leadPhone(r)} ${r["ملاحظات المحادثة"] || ""}`
        .toLowerCase()
        .includes(q),
  );
}
function leadRows(rows) {
  return rows.length
    ? `<div class="hq-table-scroll"><table class="hq-table"><thead><tr><th>${t("العميل المحتمل", "Lead")}</th><th>${t("المرحلة", "Stage")}</th><th>${t("الملاحظات", "Notes")}</th><th></th></tr></thead><tbody>${rows.map((r) => `<tr><td><b>${e(leadName(r))}</b><small><bdi>${e(leadPhone(r))}</bdi></small></td><td><span class="hq-badge hq-gray">${e(leadStages.find((s) => s[0] === leadStatus(r))?.[en() ? 2 : 1] || leadStatus(r))}</span></td><td class="hq-cell-note">${e(r["ملاحظات المحادثة"] || "—")}${r.follow_up_at ? `<small>${t("متابعة", "Follow-up")}: ${date(r.follow_up_at)}</small>` : ""}</td><td>${button(t("متابعة", "Follow up"), `hqLead(${arg(r.id)})`)}</td></tr>`).join("")}</tbody></table></div>`
    : empty(t("لا توجد جهات اتصال مطابقة", "No matching leads"));
}
function crmSources(app) {
  return `<div class="hq-tabs">${button(t("سجل سنترلي", "Centerly CRM"), "hqChangeLeadSource('centerly')", app.hqLeadSource !== "legacy")}${button(t("المصدر القديم · Airtable", "Legacy source · Airtable"), "hqChangeLeadSource('legacy')", app.hqLeadSource === "legacy")}${button(t("متابعات مستحقة", "Follow-ups due"), "hqLeadFilter='due';window.centrlyApp.renderMainContent()")}</div>`;
}
function marketing(app) {
  if (app.routeErrors?.["admin-outreach"])
    return (
      header(
        t("التسويق والمتابعات", "Marketing & follow-up"),
        t("بدّل المصدر أو أعد المحاولة.", "Switch source or retry."),
        button(t("إضافة عميل محتمل", "Add a lead"), "hqNewLead()", true),
      ) +
      crmSources(app) +
      panel(
        t("تعذر تحميل المصدر", "Could not load source"),
        `<p role="alert">${e(app.routeErrors["admin-outreach"])}</p>${button(t("إعادة المحاولة", "Retry"), "retryRoute('admin-outreach')")}`,
      )
    );

  const data = app.adminOutreachData || {},
    rows = data.leads || [];
  return (
    header(
      t("التسويق والمتابعات", "Marketing & follow-up"),
      t(
        "من أول تواصل لحد الاشتراك: اعرف كل عميل وصل لفين.",
        "From first contact to subscription: see where each lead stands.",
      ),
      button(
        icon("download") + t("تصدير العملاء المحتملين", "Export leads"),
        "hqExport('leads')",
      ) +
        button(
          t("رابط حملة جديد", "Build campaign link"),
          "hqCampaignLink()",
          false,
        ) +
        button(t("إضافة عميل محتمل", "Add a lead"), "hqNewLead()", true),
    ) +
    crmSources(app) +
    `<div class="hq-funnel">${leadStages
      .slice(0, 5)
      .map(
        ([value, ar, eng], i) =>
          `<button class="hq-funnel-stage" onclick="window.centrlyApp.hqLeadFilter=${arg(value)};window.centrlyApp.renderMainContent()"><span>0${i + 1}</span><strong>${n(rows.filter((r) => leadStatus(r) === value).length)}</strong><small>${en() ? eng : ar}</small></button>`,
      )
      .join(
        "",
      )}</div><div class="hq-marketing-links">${nav("coupons", icon("gift") + t("العروض وأكواد الخصم", "Offers & coupons"))}${nav("whatsapp-inbox", icon("whatsapp") + t("متابعة المحادثات", "Conversation follow-up"))}${nav("announcement-admin", icon("materials") + t("قوالب الرسائل", "Message templates"))}</div><section class="hq-panel"><div class="hq-toolbar"><label class="hq-search">${icon("search")}<input aria-label="${t("ابحث عن عميل محتمل", "Search leads")}" placeholder="${t("اسم، رقم، أو ملاحظة…", "Name, phone, or note…")}" value="${e(app.hqLeadQuery || "")}" oninput="window.centrlyApp.hqLeadSearch(this.value)"></label><label class="hq-filter-label">${t("المرحلة", "Stage")}<select class="form-select" aria-label="${t("مرحلة المتابعة", "Follow-up stage")}" onchange="window.centrlyApp.hqLeadFilter=this.value;window.centrlyApp.renderMainContent()"><option value="all">${t("كل المراحل", "All stages")}</option>${leadStages.map(([v, ar, eng]) => `<option value="${v}" ${app.hqLeadFilter === v ? "selected" : ""}>${en() ? eng : ar}</option>`).join("")}</select></label>${button(t("تحديث", "Refresh"), "loadRouteData('admin-outreach')")}</div>${data.warning ? `<p role="alert" class="hq-note">${e(data.warning)}</p>` : ""}<div id="hqLeadResults">${leadRows(filteredLeads(app))}</div></section><div class="hq-note">${t("المراحل من سجل المتابعة. إنشاء رابط حملة لا يثبت التحويل أو ينشئ إعلانًا مدفوعًا.", "Stages reflect follow-up records. Building a campaign link does not measure conversions or create a paid ad.")}</div>`
  );
}
function support(app) {
  const data = app.supportData || {},
    rows = data.tickets || [];
  if (data.error)
    return (
      empty(
        t("تعذر تحميل طلبات الدعم", "Could not load support requests"),
        e(data.error),
      ) + button(t("إعادة المحاولة", "Retry"), "loadRouteData('admin-support')")
    );
  return (
    header(
      t("دعم المشتركين", "Customer support"),
      t(
        "طلبات العملاء والردود، بدون ما تضيع أي متابعة.",
        "Customer requests and replies, with a clear follow-up trail.",
      ),
      button(t("تحديث", "Refresh"), "loadRouteData('admin-support')"),
    ) +
    panel(
      t("طلبات الدعم", "Support requests"),
      rows.length
        ? rows
            .map(
              (r) =>
                `<div class="hq-list-row"><span class="hq-task-icon">${icon("support")}</span><div><b>${e(r.title)}</b><small>${e(r.teacher_name || "")} · ${date(r.updated_at)}</small></div>${badge(r.status)}${button(t("فتح الطلب والرد", "Open & reply"), `openSupportTicket(${arg(r.id)})`)}</div>`,
            )
            .join("")
        : empty(t("لا توجد طلبات دعم", "No support requests")),
    )
  );
}
function templates(app) {
  const data = app.announcementAdminData || {},
    states = {
      submitted: t("طلب جديد", "New request"),
      reviewing: t("قيد المراجعة", "In review"),
      meta_pending: t("بانتظار Meta", "Pending Meta"),
      available: t("متاح", "Available"),
      rejected: t("يحتاج تعديلًا", "Needs changes"),
    };
  return (
    header(
      t("قوالب الرسائل", "Message templates"),
      t(
        "طلبات المدرسين، مراجعة القوالب، وحالة اعتمادها.",
        "Teacher requests, template reviews, and approval states.",
      ),
      button(
        t("تقديم قالب جديد", "Submit a template"),
        "openUtilityTemplate()",
        true,
      ) + button(t("تحديث", "Refresh"), "loadRouteData('announcement-admin')"),
    ) +
    `<div class="hq-overview-grid">${panel(t("طلبات المدرسين", "Teacher requests"), (data.requests || []).length ? data.requests.map((r) => `<div class="hq-list-row"><div><b>${e(r.title)}</b><small>${e(r.teacher_name || "")} · ${e(states[r.status] || r.status)}</small></div>${button(t("مراجعة", "Review"), `reviewAnnouncementRequest(${arg(r.id)})`)}</div>`).join("") : empty(t("لا توجد طلبات جديدة", "No new requests")))}${panel(t("كتالوج القوالب", "Template catalog"), (data.catalog || []).length ? data.catalog.map((r) => `<div class="hq-list-row"><div><b>${e(r.title)}</b><small><bdi>${e(r.meta_name || r.key)}</bdi> · ${e(r.provider_status || t("الحالة غير متاحة", "Status unavailable"))}</small><small>${r.official_enabled ? t("مفعّل", "Enabled") : t("غير مفعّل", "Disabled")}</small></div>${button(t("مراجعة الحالة", "Review state"), `announcementTemplateAction(${arg(r.key)},'refresh')`)}${r.official_enabled ? button(t("إيقاف", "Disable"), `announcementTemplateAction(${arg(r.key)},'disable')`) : r.provider_status === "APPROVED" && r.provider_category === "UTILITY" ? button(t("مطابقة وتفعيل", "Match & enable"), `announcementTemplateAction(${arg(r.key)},'enable')`) : ""}${button(t("عرض النص", "View body"), `hqTemplateBody(${arg(r.key)})`)}</div>`).join("") : empty(t("الكتالوج فارغ", "The catalog is empty")))}</div>`
  );
}
function offers(app) {
  const rows = app.giftCodes || [];
  return (
    header(
      t("العروض وأكواد الخصم", "Offers & discount codes"),
      t(
        "أنشئ عرضك وتابع استخدام الأكواد من نفس المكان.",
        "Create offers and track code usage in one place.",
      ),
      button(
        t("كود خصم جديد", "New discount code"),
        "openCreateCouponModal()",
        true,
      ),
    ) +
    panel(
      t("أكواد الخصم", "Discount codes"),
      rows.length
        ? `<div class="hq-table-scroll"><table class="hq-table"><thead><tr><th>${t("الكود", "Code")}</th><th>${t("الخصم", "Discount")}</th><th>${t("مرات الاستخدام", "Uses")}</th><th>${t("الحالة", "State")}</th><th></th></tr></thead><tbody>${rows.map((r) => `<tr><td><bdi>${e(r.code)}</bdi></td><td>${e(r.discount_type === "percentage" ? `${r.discount_value}%` : r.discount_percent ? `${r.discount_percent}%` : money(r.discount_amount || 0))}</td><td>${n(r.times_used)}</td><td>${badge(r.is_active === false ? "expired" : "active")}</td><td>${button(t("إدارة الكود", "Manage code"), `hqCoupon(${arg(r.id)})`)}</td></tr>`).join("")}</tbody></table></div>`
        : empty(t("لا توجد أكواد خصم", "No discount codes")),
    )
  );
}
function delivery(app) {
  const rows = app.messageLogs || [];
  return (
    header(
      t("سجل التسليم", "Delivery log"),
      t(
        "حالة الرسائل المسجلة وأسباب تعذر التسليم.",
        "Recorded message delivery states and failure reasons.",
      ),
      button(t("تحديث", "Refresh"), "loadRouteData('activity-logs')"),
    ) +
    panel(
      t("آخر الرسائل", "Recent messages"),
      rows.length
        ? `<div class="hq-table-scroll"><table class="hq-table"><thead><tr><th>${t("المستلم", "Recipient")}</th><th>${t("النوع", "Type")}</th><th>${t("الحالة", "State")}</th><th>${t("التاريخ", "Date")}</th><th>${t("التفاصيل", "Details")}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${e(r.student_name || r.students?.name || r.phone || r.recipient_phone || "—")}</td><td>${e(r.message_type || r.type || "—")}</td><td>${e(r.status || "—")}</td><td>${date(r.created_at || r.sent_at)}</td><td class="hq-cell-note">${e(r.error_message || r.error || r.message_body || "—")}</td></tr>`).join("")}</tbody></table></div>`
        : empty(t("لا توجد رسائل مسجلة", "No recorded messages")),
    )
  );
}
export function renderAdminPage(app) {
  if (app.user?.role !== "admin" || !ADMIN_ROUTES.includes(app.currentRoute))
    return null;
  if (
    app.currentRoute === "admin-outreach" &&
    app.routeErrors?.[app.currentRoute]
  )
    return marketing(app);
  if (
    app.routeErrors?.[app.currentRoute] ||
    (app.routeLoadingState?.[app.currentRoute] &&
      !app.hasRouteData(app.currentRoute))
  )
    return null;
  const field = {
    "admin-dashboard": "adminOverviewData",
    "admin-tenants": "adminTenantsData",
    "admin-proofs": "adminProofsData",
    "admin-outreach": "adminOutreachData",
    "whatsapp-inbox": "whatsappInboxData",
    "admin-support": "supportData",
    "announcement-admin": "announcementAdminData",
  }[app.currentRoute];
  if (field && app[field] == null)
    return app.renderRouteLoading(app.currentRoute);
  return {
    "admin-dashboard": overview,
    "admin-tenants": customers,
    "admin-proofs": payments,
    "admin-outreach": marketing,
    "whatsapp-inbox": chat,
    "admin-support": support,
    "announcement-admin": templates,
    coupons: offers,
    "activity-logs": delivery,
  }[app.currentRoute](app);
}
export function inboxThreads(data = {}) {
  if (!Array.isArray(data.raw_messages) || !data.raw_messages.length)
    return (data.conversations || []).map((c) => ({
      ...c,
      key: String(c.id),
      name: c.student_name || c.phone || t("جهة اتصال", "Contact"),
      messages: [
        ...(c.outbound_messages || []).map((m) => ({
          ...m,
          direction: "outbound",
        })),
        ...(c.inbound_messages || []).map((m) => ({
          ...m,
          direction: "inbound",
        })),
      ].sort((a, b) => Date.parse(a.time) - Date.parse(b.time)),
    }));
  const map = new Map();
  for (const m of data.raw_messages) {
    const p = phone(m.phone);
    if (!p) continue;
    const key = `${m.tenant_id || "platform"}:${p}`;
    let c = map.get(key);
    if (!c) {
      c = {
        key,
        phone: p,
        tenant_id: m.tenant_id,
        name: m.student_id
          ? m.recipient_label || m.student_name || p
          : m.contact_name ||
            (m.student_name &&
            !["طالب", "طالب / ولي أمر"].includes(m.student_name)
              ? m.student_name
              : p),
        messages: [],
      };
      map.set(key, c);
    }
    c.messages.push({
      id: m.id,
      body: m.message_body,
      time: m.created_at,
      direction: m.direction,
      status: m.status,
    });
  }
  return [...map.values()]
    .map((c) => {
      c.messages.sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
      c.last_message = c.messages.at(-1);
      return c;
    })
    .sort(
      (a, b) =>
        Date.parse(b.last_message.time) - Date.parse(a.last_message.time),
    );
}
function chatList(rows, key) {
  return (
    rows
      .map((c) => {
        const last = c.messages.at(-1) || c.last_message || {};
        return `<button type="button" class="hq-thread-row ${key === c.key ? "selected" : ""}" onclick="window.centrlyApp.hqSelectChat(${arg(c.key)})"><span class="hq-avatar">${e(String(c.name || "C").slice(0, 1))}</span><span class="hq-thread-preview"><span><b>${e(c.name)}</b><time>${date(last.time)}</time></span><small>${e(last.body || t("لا يوجد نص مسجل", "No recorded text"))}</small><span class="hq-thread-status">${last.direction === "inbound" ? t("رسالة واردة", "Incoming message") : t("رسالة صادرة", "Outgoing message")}</span></span></button>`;
      })
      .join("") ||
    empty(t("لا توجد محادثات مطابقة", "No matching conversations"))
  );
}
export function registerAdminWorkspaceActions(app) {
  if (!document.getElementById("hqStyles")) {
    const link = document.createElement("link");
    link.id = "hqStyles";
    link.rel = "stylesheet";
    link.href = "/src/styles/admin-workspace.css?v=9.99.15";
    document.head.appendChild(link);
  }
  const guard = () => app.user?.role === "admin";
  app.loadWhatsAppInboxData = async function (render = true, tenantId = null) {
    if (!guard()) return;
    const actor = this.user.id,
      seq = (this._hqInboxRequest = (this._hqInboxRequest || 0) + 1),
      selected = tenantId ?? this.whatsappSelectedTenant ?? "all";
    const data = await request(
      "/whatsapp/inbox?tenant_id=" + encodeURIComponent(selected),
    );
    if (this.user?.id !== actor || this._hqInboxRequest !== seq) return;
    this.whatsappInboxData = data;
    this.whatsappSelectedTenant = selected;
    if (render && this.currentRoute === "whatsapp-inbox")
      this.renderMainContent();
  };
  app.onWhatsAppTenantFilterChange = async function (id) {
    this.whatsappSelectedTenant = id;
    this.whatsappInboxData = null;
    this.routeLoadingState["whatsapp-inbox"] = true;
    this.routeErrors["whatsapp-inbox"] = null;
    this.renderMainContent();
    await this.loadRouteData("whatsapp-inbox");
    this.routeLoadingState["whatsapp-inbox"] = false;
    if (this.currentRoute === "whatsapp-inbox") this.renderMainContent();
  };
  app.hqTemplateBody = function (key) {
    const r = this.announcementAdminData?.catalog?.find((r) => r.key === key);
    if (r)
      this.showModal(
        e(r.title),
        `<div class="hq-modal"><p style="white-space:pre-wrap;overflow-wrap:anywhere">${e(r.body || "")}</p></div>`,
      );
  };
  app.hqLocale = function () {
    setLocale(en() ? "ar" : "en");
    this.renderApp(true);
  };
  app.hqCustomers = function (filter = "all") {
    this.hqCustomerFilter = filter;
    this.navigate("admin-tenants");
  };
  app.hqSearchCustomers = function (value) {
    this.hqCustomerQuery = value;
    document.getElementById("hqCustomerResults").innerHTML = customerTable(
      filteredCustomers(this),
    );
    document.getElementById("hqCustomerCount").textContent =
      `${n(filteredCustomers(this).length)} ${t("عميل", "customers")}`;
  };
  app.hqCustomer = function (id) {
    if (!guard()) return;
    const r = tenants(this).find((x) => x.id === id);
    if (!r) return;
    this._hqCustomerId = id;
    this.showModal(
      t("ملف العميل", "Customer profile"),
      `<div class="hq-modal"><span class="hq-avatar">${e((r.name || "C").slice(0, 1))}</span><h2>${e(r.name)}</h2><p>${e(r.full_name || "")}</p><p><bdi>${e(r.phone || "")}</bdi> · <bdi>${e(r.email || "")}</bdi></p>${badge(r.subscription_status)}<dl><div><dt>${t("الباقة", "Plan")}</dt><dd>${e(r.commercial?.name || r.plan_name || r.subscription_tier || "—")}</dd></div><div><dt>${t("الطلاب", "Students")}</dt><dd>${n(r.students_count)}</dd></div><div><dt>${t("تاريخ التجديد", "Renewal")}</dt><dd>${date(r.subscription_ends_at || r.trial_ends_at)}</dd></div><div><dt>${t("القيمة الشهرية المسجلة", "Recorded monthly charge")}</dt><dd>${r.commercial?.recurring_piasters != null ? money(r.commercial.recurring_piasters / 100) : t("غير متاحة", "Unavailable")}</dd></div></dl><div class="hq-actions">${button(t("إدارة الاشتراك", "Manage subscription"), "hqEditCustomer()", true)}${r.phone ? `<a class="hq-button" target="_blank" rel="noopener noreferrer" href="https://wa.me/${phone(r.phone)}">${icon("whatsapp")}${t("تواصل", "Contact")}</a>` : ""}${button(r.deleted_at || r.subscription_status === "archived" ? t("استعادة", "Restore") : t("أرشفة", "Archive"), r.deleted_at || r.subscription_status === "archived" ? `handleRestoreTenant(${arg(id)},${arg(r.name)})` : `handleArchiveTenant(${arg(id)},${arg(r.name)})`)}</div></div>`,
      "",
      "640px",
    );
  };
  app.hqEditCustomer = function () {
    const r = tenants(this).find((x) => x.id === this._hqCustomerId);
    if (!r) return;
    if (r.commercial) {
      this.closeModal();
      this.hqProofTenant = r.id;
      this.hqProofFilter = "all";
      this.navigate("admin-proofs");
    } else {
      // Legacy accounts use the existing override API. Commercial accounts above
      // always go through reviewed orders, preserving the stored billing terms.
      this.showModal(
        t("إدارة اشتراك قديم", "Manage legacy subscription"),
        `<form id="tenantOverrideForm" class="hq-modal" onsubmit="window.centrlyApp.handleSaveTenantOverride(event,${arg(r.id)})"><h2>${e(r.name)}</h2><label>${t("الباقة القديمة", "Legacy plan")}<select id="overrideTier" class="form-select">${[
          ["starter", "Starter · 300"],
          ["growth", "Growth · 750"],
          ["pro", "Pro · 1500"],
        ]
          .map(
            ([value, label]) =>
              `<option value="${value}" ${r.subscription_tier === value ? "selected" : ""}>${label}</option>`,
          )
          .join(
            "",
          )}</select></label><label>${t("حالة الاشتراك", "Subscription state")}<select id="overrideStatus" class="form-select">${["active", "trial", "past_due", "deactivated"].map((value) => `<option value="${value}" ${r.subscription_status === value ? "selected" : ""}>${e(statuses()[value] || value)}</option>`).join("")}</select></label><label>${t("أيام إضافية", "Additional days")}<input id="overrideExtendDays" class="form-input" type="number" min="0" max="730" value="0"></label><p>${t("إضافة أيام تمدد الاشتراك وتجعله نشطًا. باقات Basic وPro وMax الحديثة تُدار من طلبات الدفع المعتمدة.", "Adding days extends and activates the subscription. Current Basic, Pro, and Max plans are managed through reviewed payment orders.")}</p></form>`,
        `<button type="submit" form="tenantOverrideForm" id="btnSubmitOverride" class="hq-button hq-primary">${t("حفظ التعديل", "Save changes")}</button>`,
      );
    }
  };
  app.hqRevenue = function (mode = "all") {
    if (!guard()) return;
    const rows = proofs(this)
      .filter((p) => p.status === "approved")
      .filter(
        (p) =>
          mode !== "month" ||
          month(p.reviewed_at || p.created_at) === month(Date.now()),
      );
    this.showModal(
      t("تفاصيل التحصيل المعتمد", "Approved revenue breakdown"),
      `<div class="hq-modal"><p>${t("المجموع يشمل الإيصالات المعتمدة فقط؛ لا يمثل صافي الربح بعد المصروفات.", "Includes approved receipts only; this is not net profit after expenses.")}</p><h2>${money(rows.reduce((s, p) => s + Number(p.amount || 0), 0))}</h2>${rows.map((p) => `<div class="hq-list-row"><div><b>${e(p.tenants?.name || p.tenant_name || "—")}</b><small>${date(p.reviewed_at || p.created_at)}</small></div><strong>${money(p.amount)}</strong></div>`).join("") || empty(t("لا توجد عمليات", "No transactions"))}</div>`,
      "",
      "680px",
    );
  };
  app.hqSelectChat = function (key) {
    this.hqChatKey = key;
    this.renderMainContent();
    const list = document.getElementById("hqMessages");
    if (list) list.scrollTop = list.scrollHeight;
    document
      .querySelector(".hq-chat-thread-head h2")
      ?.setAttribute("tabindex", "-1");
    document
      .querySelector(".hq-chat-thread-head h2")
      ?.focus({ preventScroll: true });
  };
  app.hqChatDraft = function (value) {
    this.hqChatDrafts ||= {};
    this.hqChatDrafts[this.hqChatKey] = value;
  };
  app.hqChatSearch = function (value) {
    this.hqChatQuery = value;
    const filter = this.hqChatFilter || "all";
    document.getElementById("hqThreadList").innerHTML = chatList(
      inboxThreads(this.whatsappInboxData).filter(
        (c) =>
          `${c.name} ${c.phone}`.toLowerCase().includes(value.toLowerCase()) &&
          (filter === "all" ||
            (c.messages.at(-1)?.direction === "inbound") ===
              (filter === "needs_reply")),
      ),
      this.hqChatKey,
    );
  };
  app.hqOpenReply = function (event) {
    event.preventDefault();
    if (!guard()) return;
    const c = inboxThreads(this.whatsappInboxData).find(
        (c) => c.key === this.hqChatKey,
      ),
      text = document.getElementById("hqReply")?.value.trim();
    if (!c || !text || !/^\d{10,15}$/.test(phone(c.phone))) return;
    window.open(
      `https://wa.me/${phone(c.phone)}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };
  app.hqLeadSearch = function (value) {
    this.hqLeadQuery = value;
    document.getElementById("hqLeadResults").innerHTML = leadRows(
      filteredLeads(this),
    );
  };
  app.hqChangeLeadSource = async function (source) {
    this.hqLeadSource = source;
    this.adminOutreachData = null;
    this.hqLeadFilter = "all";
    await this.navigate("admin-outreach");
  };
  app.hqNewLead = function () {
    this._hqNewLeadId = crypto.randomUUID();
    this.showModal(
      t("إضافة عميل محتمل", "Add a lead"),
      html`<form id="hqNewLeadForm" class="hq-modal" onsubmit="window.centrlyApp.hqCreateLead(event)"><label>${t("اسم العميل", "Lead name")}<input id="hqNewLeadName" class="form-input" maxlength="160" required></label><label>${t("رقم الهاتف", "Phone")}<input id="hqNewLeadPhone" class="form-input" type="tel" dir="ltr" pattern="[+0-9٠-٩۰-۹ ()-]{10,25}" required></label><label>${t("مصدر التعارف", "Lead source")}<input id="hqNewLeadSource" class="form-input" maxlength="100" placeholder="${t("فيسبوك، ترشيح، تواصل مباشر…", "Facebook, referral, direct contact…")}"></label><label>${t("ملاحظات", "Notes")}<textarea id="hqNewLeadNotes" class="form-input" rows="4" maxlength="4000"></textarea></label><label>${t("موعد المتابعة", "Follow-up time")}<input id="hqNewLeadFollowup" class="form-input" type="datetime-local"></label><p id="hqNewLeadError" role="alert"></p></form>`,
      `<button type="submit" form="hqNewLeadForm" class="hq-button hq-primary">${t("إضافة للسجل", "Add to CRM")}</button>`,
    );
  };
  app.hqCreateLead = async function (event) {
    event.preventDefault();
    if (!guard()) return;
    const control = event.submitter;
    if (control.disabled) return;
    const actor = this.user.id,
      id = this._hqNewLeadId,
      follow = document.getElementById("hqNewLeadFollowup").value;
    control.disabled = true;
    control.setAttribute("aria-busy", "true");
    try {
      await request("/admin/outreach", {
        method: "POST",
        body: {
          id,
          name: document.getElementById("hqNewLeadName").value.trim(),
          phone: document.getElementById("hqNewLeadPhone").value,
          status: leadStages[0][0],
          notes: document.getElementById("hqNewLeadNotes").value,
          source:
            document.getElementById("hqNewLeadSource").value.trim() || "manual",
          follow_up_at: follow ? new Date(follow).toISOString() : null,
        },
      });
      if (this.user?.id !== actor) return;
      if (this._hqNewLeadId === id) this.closeModal();
      this.hqLeadSource = "centerly";
      this.hqLeadFilter = "all";
      await this.loadRouteData("admin-outreach");
      this.showToast(t("تمت إضافة العميل", "Lead added"), "success");
    } catch (error) {
      const el = document.getElementById("hqNewLeadError");
      if (this.user?.id === actor && el) el.textContent = error.message;
    } finally {
      if (control.isConnected) {
        control.disabled = false;
        control.removeAttribute("aria-busy");
      }
    }
  };
  app.hqLead = function (id) {
    if (!guard()) return;
    const r = (this.adminOutreachData?.leads || []).find((r) => r.id === id);
    if (!r) return;
    this._hqLeadId = id;
    this.showModal(
      t("متابعة عميل محتمل", "Lead follow-up"),
      `<form id="hqLeadForm" class="hq-modal" onsubmit="window.centrlyApp.hqSaveLead(event)"><h2>${e(leadName(r))}</h2><p><bdi>${e(leadPhone(r))}</bdi></p><label>${t("مرحلة المتابعة", "Follow-up stage")}<select id="hqLeadStage" class="form-select">${leadStages.map(([v, ar, english]) => `<option value="${v}" ${leadStatus(r) === v ? "selected" : ""}>${en() ? english : ar}</option>`).join("")}</select></label><label>${t("ملاحظات المتابعة", "Follow-up notes")}<textarea id="hqLeadNotes" class="form-input" rows="5" maxlength="4000">${e(r["ملاحظات المحادثة"] || "")}</textarea></label>${!id.startsWith("rec") ? `<label>${t("موعد المتابعة", "Follow-up time")}<input id="hqLeadFollowup" class="form-input" type="datetime-local" value="${r.follow_up_at ? e(new Date(Date.parse(r.follow_up_at) - new Date(r.follow_up_at).getTimezoneOffset() * 60000).toISOString().slice(0, 16)) : ""}"></label>` : ""}<p id="hqLeadError" role="alert"></p>${leadPhone(r) ? `<a class="hq-button" target="_blank" rel="noopener noreferrer" href="https://wa.me/${leadPhone(r)}">${icon("whatsapp")}${t("افتح واتساب", "Open WhatsApp")}</a>` : ""}</form>`,
      `<button type="submit" form="hqLeadForm" class="hq-button hq-primary">${t("حفظ المتابعة", "Save follow-up")}</button>`,
    );
  };
  app.hqSaveLead = async function (event) {
    event.preventDefault();
    if (!guard()) return;
    const control = event.submitter;
    if (control.disabled) return;
    const actor = this.user.id,
      id = this._hqLeadId,
      stage = document.getElementById("hqLeadStage").value,
      notes = document.getElementById("hqLeadNotes").value;
    control.disabled = true;
    control.setAttribute("aria-busy", "true");
    try {
      await request("/admin/outreach/" + encodeURIComponent(id), {
        method: "PATCH",
        body: {
          status: stage,
          notes,
          ...(!id.startsWith("rec")
            ? {
                follow_up_at: document.getElementById("hqLeadFollowup")?.value
                  ? new Date(
                      document.getElementById("hqLeadFollowup").value,
                    ).toISOString()
                  : null,
              }
            : {}),
        },
      });
      if (this.user?.id !== actor) return;
      const r = this.adminOutreachData?.leads?.find((r) => r.id === id);
      if (r) {
        r["حالة التواصل"] = stage;
        r["ملاحظات المحادثة"] = notes;
        const follow = document.getElementById("hqLeadFollowup");
        if (follow)
          r.follow_up_at = follow.value
            ? new Date(follow.value).toISOString()
            : null;
      }
      if (this._hqLeadId === id) this.closeModal();
      if (this.currentRoute === "admin-outreach") this.renderMainContent();
      this.showToast(t("تم حفظ المتابعة", "Follow-up saved"), "success");
    } catch (error) {
      if (this.user?.id === actor && this._hqLeadId === id) {
        const el = document.getElementById("hqLeadError");
        if (el) el.textContent = error.message;
      }
    } finally {
      if (control.isConnected) {
        control.disabled = false;
        control.removeAttribute("aria-busy");
      }
    }
  };
  app.hqCampaignLink = function () {
    this.showModal(
      t("إنشاء رابط حملة", "Build a campaign link"),
      `<form class="hq-modal" id="hqCampaignForm" oninput="window.centrlyApp.hqBuildCampaignLink()"><p>${t("أضف علامات UTM للرابط لتستخدمه في إعلاناتك ومتابعتك التحليلية.", "Add UTM tags for use in ads and your analytics.")}</p><label>${t("رابط الوجهة", "Destination URL")}<input id="hqCampaignUrl" class="form-input" type="url" value="https://centerly-eg.com/?view=signup" dir="ltr" required></label><label>${t("المصدر", "Source")}<input id="hqCampaignSource" class="form-input" placeholder="facebook" dir="ltr" maxlength="100"></label><label>${t("الوسيلة", "Medium")}<input id="hqCampaignMedium" class="form-input" placeholder="paid_social" dir="ltr" maxlength="100"></label><label>${t("اسم الحملة", "Campaign name")}<input id="hqCampaignName" class="form-input" placeholder="winter_teachers" dir="ltr" maxlength="100"></label><label>${t("الرابط الجاهز", "Generated URL")}<textarea id="hqCampaignOutput" class="form-input" rows="3" dir="ltr" readonly></textarea></label><p id="hqCampaignError" role="alert"></p></form>`,
      button(t("نسخ الرابط", "Copy link"), "hqCopyCampaign()", true),
    );
    this.hqBuildCampaignLink();
  };
  app.hqBuildCampaignLink = function () {
    try {
      const url = new URL(document.getElementById("hqCampaignUrl").value);
      if (!["https:", "http:"].includes(url.protocol)) throw Error();
      for (const [key, id] of [
        ["utm_source", "Source"],
        ["utm_medium", "Medium"],
        ["utm_campaign", "Name"],
      ]) {
        const v = document.getElementById("hqCampaign" + id).value.trim();
        if (v) url.searchParams.set(key, v);
        else url.searchParams.delete(key);
      }
      document.getElementById("hqCampaignOutput").value = url.href;
      document.getElementById("hqCampaignError").textContent = "";
    } catch {
      document.getElementById("hqCampaignOutput").value = "";
      document.getElementById("hqCampaignError").textContent = t(
        "اكتب رابط HTTP أو HTTPS صالحًا",
        "Enter a valid HTTP or HTTPS URL",
      );
    }
  };
  app.hqCopyCampaign = async function () {
    const value = document.getElementById("hqCampaignOutput")?.value;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      this.showToast(t("تم نسخ الرابط", "Link copied"), "success");
    } catch {
      document.getElementById("hqCampaignOutput").select();
      this.showToast(
        t("حدد الرابط وانسخه يدويًا", "Select and copy the link manually"),
        "info",
      );
    }
  };
  app.hqExport = function (kind) {
    if (!guard()) return;
    const rows =
      kind === "leads"
        ? [
            [
              t("الاسم", "Name"),
              t("الهاتف", "Phone"),
              t("المرحلة", "Stage"),
              t("الملاحظات", "Notes"),
            ],
            ...filteredLeads(this).map((r) => [
              leadName(r),
              leadPhone(r),
              leadStatus(r),
              r["ملاحظات المحادثة"] || "",
            ]),
          ]
        : [
            [
              t("الاسم", "Name"),
              t("البريد", "Email"),
              t("الهاتف", "Phone"),
              t("الحالة", "State"),
              t("الباقة", "Plan"),
            ],
            ...filteredCustomers(this).map((r) => [
              r.name,
              r.email,
              r.phone,
              r.subscription_status,
              r.commercial?.name || r.plan_name,
            ]),
          ];
    const csv = rows
      .map((row) =>
        row
          .map((v) => {
            let cell = String(v ?? "");
            if (/^[\s]*[=+\-@\t\r]/.test(cell)) cell = "'" + cell;
            return '"' + cell.replace(/"/g, '""') + '"';
          })
          .join(","),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
        new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = `centerly-${kind}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  app.hqCoupon = function (id) {
    const r = (this.giftCodes || []).find((r) => r.id === id);
    if (!r) return;
    this.showModal(
      t("إدارة كود الخصم", "Manage discount code"),
      `<div class="hq-modal"><h2><bdi>${e(r.code)}</bdi></h2><p>${t("مرات الاستخدام", "Uses")}: ${n(r.times_used)}</p>${badge(r.is_active === false ? "expired" : "active")}<div class="hq-actions">${button(t("نسخ الكود", "Copy code"), `copyCouponCode(${arg(r.code)})`)}${button(r.is_active === false ? t("تفعيل", "Enable") : t("إيقاف", "Disable"), `toggleCouponStatus(${arg(id)},${r.is_active === false ? "true" : "false"})`)}</div></div>`,
    );
  };
}
function chat(app) {
  const data = app.whatsappInboxData || {},
    all = inboxThreads(data),
    q = (app.hqChatQuery || "").toLowerCase(),
    filter = app.hqChatFilter || "all",
    rows = all.filter(
      (c) =>
        `${c.name} ${c.phone}`.toLowerCase().includes(q) &&
        (filter === "all" ||
          (c.messages.at(-1)?.direction === "inbound") ===
            (filter === "needs_reply")),
    ),
    current = all.find((c) => c.key === app.hqChatKey),
    draft = app.hqChatDrafts?.[current?.key] || "",
    tenantNames = new Map(
      (data.available_tenants || []).map((r) => [r.id, r.name]),
    );
  return (
    header(
      t("صندوق المحادثات", "Conversation inbox"),
      t(
        "الرسائل والردود المسجلة، مرتبة حسب أحدث محادثة.",
        "Recorded messages and replies, ordered by latest activity.",
      ),
      button(
        icon("refresh") + t("تحديث", "Refresh"),
        "loadRouteData('whatsapp-inbox')",
      ),
    ) +
    `<section class="hq-chat ${current ? "has-thread" : ""}"><aside class="hq-chat-list"><div class="hq-chat-list-header"><h2>${t("المحادثات", "Messages")} <span>${n(all.length)}</span></h2><label class="hq-search">${icon("search")}<input aria-label="${t("ابحث في المحادثات", "Search conversations")}" placeholder="${t("ابحث باسم أو رقم…", "Search name or phone…")}" value="${e(q)}" oninput="window.centrlyApp.hqChatSearch(this.value)"></label><div class="hq-tabs">${[
      ["all", t("الكل", "All")],
      ["needs_reply", t("تحتاج ردك", "Needs your reply")],
      ["outbound", t("آخرها صادرة", "Last message sent")],
    ]
      .map(([v, label]) =>
        button(
          label,
          `hqChatFilter='${v}';window.centrlyApp.renderMainContent()`,
          filter === v,
        ),
      )
      .join(
        "",
      )}</div><label class="hq-filter-label">${t("المنظومة", "Workspace")}<select class="form-select" aria-label="${t("تصفية حسب المدرس", "Filter by teacher")}" onchange="window.centrlyApp.hqChatKey=null;window.centrlyApp.onWhatsAppTenantFilterChange(this.value)">${(data.available_tenants || [{ id: "all", name: t("كل المنظومات", "All workspaces") }]).map((r) => `<option value="${e(r.id)}" ${r.id === (data.active_tenant_id || "all") ? "selected" : ""}>${e(r.name.replace("🏫 ", ""))}</option>`).join("")}</select></label></div><div id="hqThreadList" class="hq-thread-list">${chatList(rows, current?.key)}</div></aside><div class="hq-chat-thread">${current ? `<div class="hq-chat-thread-head"><button class="hq-icon-button hq-chat-back" aria-label="${t("الرجوع للمحادثات", "Back to conversations")}" onclick="window.centrlyApp.hqChatKey=null;window.centrlyApp.renderMainContent()">${icon("arrowRight")}</button><span class="hq-avatar">${e(String(current.name || "C").slice(0, 1))}</span><div><h2>${e(current.name)}</h2><small><bdi>${e(current.phone)}</bdi>${current.tenant_id ? " · " + e(tenantNames.get(current.tenant_id) || t("منظومة مدرس", "Teacher workspace")) : ""}</small></div></div><div class="hq-messages" id="hqMessages">${current.messages.length ? current.messages.map((m) => `<article class="hq-bubble ${m.direction === "outbound" ? "sent" : "received"}"><p>${e(m.body || t("رسالة بدون محتوى نصي", "Message without text content"))}</p><footer><time>${date(m.time)} ${m.time ? new Date(m.time).toLocaleTimeString(en() ? "en-GB" : "ar-EG", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit" }) : ""}</time><span>${m.direction === "outbound" ? e({ read: t("مقروءة", "Read"), delivered: t("تم التسليم", "Delivered"), sent: t("مرسلة", "Sent"), failed: t("فشل", "Failed") }[m.status] || m.status || t("صادرة", "Outgoing")) : t("واردة", "Incoming")}</span></footer></article>`).join("") : empty(t("لا يوجد نص مسجل", "No recorded text"))}</div><form class="hq-compose" onsubmit="window.centrlyApp.hqOpenReply(event)"><label class="sr-only" for="hqReply">${t("نص الرد", "Reply text")}</label><textarea id="hqReply" placeholder="${t("اكتب ردك…", "Write a reply…")}" maxlength="4000" rows="2" oninput="window.centrlyApp.hqChatDraft(this.value)">${e(draft)}</textarea><button type="submit" class="hq-button hq-primary">${icon("whatsapp")}${t("فتح الرد في واتساب", "Reply in WhatsApp")}</button><small>${t("يفتح واتساب على جهازك لمراجعة الرد وإرساله؛ لا يُرسل تلقائيًا من رقم المنصة.", "Opens WhatsApp on your device to review and send; it does not send from the platform number.")}</small></form>` : empty(t("اختار محادثة وابدأ المتابعة", "Choose a conversation"), t("الرسائل الواردة والصادرة وحالات التسليم تظهر هنا.", "Incoming messages, outgoing messages, and delivery states appear here."))}</div></section>`
  );
}
