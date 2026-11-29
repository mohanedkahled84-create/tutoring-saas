import { escapeHtml as e } from "../utils/escapeHtml.js?v=9.99.28";

export function renderTeacherEarningsBreakdown(
  {
    groups,
    assistants,
    revenue,
    centerCut,
    grossProfit,
    assistantSalaries,
    netProfit,
    payrollAvailable,
    hideNumbers,
    month,
    year,
  },
  en = false,
) {
  const n = (value) => Number(value).toLocaleString(en ? "en" : "ar-EG");
  const money = (value) =>
    hideNumbers ? "••••••" : `${n(value)} ${en ? "EGP" : "ج.م"}`;
  const row = (label, value, total = false) =>
    `<div class="earnings-line${total ? " earnings-line-total" : ""}"><span>${e(label)}</span><strong>${value}</strong></div>`;
  const unavailable = en ? "Unavailable" : "غير متاح";
  const groupDetails = groups
    .map((g) => {
      const applied = g.monthlyRev - g.netProfit;
      let deduction, configured;
      if (
        g.billing_model === "no_center" ||
        (g.billing_model === "percentage" &&
          Number(g.center_cut_percentage) === 0)
      ) {
        configured = 0;
        deduction = en ? "No center deduction" : "لا يوجد خصم سنتر";
      } else if (g.billing_model === "fixed_rent") {
        configured = Number(g.fixed_rent_amount || 0) * g.monthlySessions;
        deduction = `${money(g.fixed_rent_amount || 0)} × ${n(g.monthlySessions)} ${en ? "classes" : "حصص"}`;
      } else if (g.billing_model === "fixed_per_student") {
        configured =
          Number(g.fixed_per_student_amount || 0) *
          g.studentCount *
          g.monthlySessions;
        deduction = `${money(g.fixed_per_student_amount || 0)} × ${n(g.studentCount)} ${en ? "students" : "طلاب"} × ${n(g.monthlySessions)} ${en ? "classes" : "حصص"}`;
      } else {
        const percentage = Number(g.center_cut_percentage ?? 20);
        configured = (g.monthlyRev * percentage) / 100;
        deduction = `${money(g.monthlyRev)} × ${hideNumbers ? "••••••" : n(percentage) + "%"}`;
      }
      return `<article class="earnings-group"><h4>${e(g.name || (en ? "Group" : "المجموعة"))}</h4>
   <p class="earnings-note">${n(g.sessionsPerWeek)} ${en ? "classes/week × 4 weeks =" : "حصة أسبوعيًا × ٤ أسابيع ="} ${n(g.monthlySessions)} ${en ? "classes/month" : "حصص شهريًا"}</p>
   ${row(en ? "Estimated revenue" : "الإيراد المتوقع", `${money(g.price)} × ${n(g.studentCount)} ${en ? "students" : "طلاب"} × ${n(g.monthlySessions)} ${en ? "classes" : "حصص"} = <bdi>${money(g.monthlyRev)}</bdi>`)}
   ${row(en ? "Center calculation" : "حساب السنتر", `${deduction} = <bdi>${money(configured)}</bdi>`)}
   ${!hideNumbers && configured > g.monthlyRev ? `<p class="earnings-note">${en ? "The configured charge exceeds revenue. The current estimate caps the group deduction at its revenue and shows zero net; it does not show a loss." : "قيمة السنتر المحددة أكبر من الإيراد. التقدير الحالي يخصم بحد أقصى إيراد المجموعة ويعرض صافي صفر؛ لا يعرض خسارة."}</p>` : ""}
   ${row(en ? "Applied center deduction" : "خصم السنتر المحتسب", money(applied))}
   ${row(en ? "After center, before assistants" : "بعد السنتر وقبل المساعدين", money(g.netProfit), true)}
  </article>`;
    })
    .join("");
  return `<section class="earnings-breakdown" aria-label="${en ? "Estimated earnings calculation" : "تفاصيل حساب الربح التقديري"}">
  <h3>${en ? "Where does this estimate come from?" : "الرقم ده جاي منين؟"}</h3>
  <div class="earnings-totals">
   ${row(en ? "Total estimated group revenue" : "إجمالي إيرادات المجاميع المتوقعة", money(revenue))}
   ${row(en ? "Less: center share / room rent" : "يُخصم: حصة السنتر / إيجار القاعة", money(centerCut))}
   ${row(en ? "Remaining before assistants" : "المتبقي قبل المساعدين", money(grossProfit))}
   ${row(en ? "Less: recorded assistant dues" : "يُخصم: مستحقات المساعدين المسجلة", hideNumbers ? "••••••" : payrollAvailable ? money(assistantSalaries) : unavailable)}
   ${row(en ? "Estimated net earnings" : "صافي الربح التقديري", hideNumbers ? "••••••" : payrollAvailable ? money(netProfit) : unavailable, true)}
  </div>
  <h3>${en ? "Revenue and center costs by group" : "تفاصيل الإيراد والسنتر لكل مجموعة"}</h3>
  ${groupDetails || `<p>${en ? "No groups to calculate yet." : "لا توجد مجاميع لحساب التقدير حتى الآن."}</p>`}
  ${renderAssistantDuesDetails(assistants, month, year, hideNumbers, en)}
  <div class="earnings-assumptions"><h4>${en ? "Calculation assumptions" : "افتراضات وحدود الحسبة"}</h4><ul>
   <li>${en ? "Four weeks per month and 100% attendance, using the current class price. Absences, exemptions and discounts are not reflected here." : "٤ أسابيع في الشهر وحضور ١٠٠٪ بسعر الحصة الحالي. الغياب والإعفاءات والخصومات غير محسوبة في هذا التقدير."}</li>
   <li>${en ? "Group revenue assumes four weeks; assistant dues follow the actual calendar month, so the class counts can differ." : "تقدير إيراد المجاميع يستخدم ٤ أسابيع؛ مستحقات المساعدين تتبع جدول الشهر الفعلي، لذلك قد يختلف عدد الحصص."}</li>
   <li>${en ? "Each group includes its own enrollments, including students enrolled in more than one group." : "كل مجموعة تتحسب بعدد المقيدين فيها، حتى لو الطالب مقيد في أكثر من مجموعة."}</li>
   <li>${en ? "Assistant deductions use recorded dues for the selected month. Per-class pay uses the month’s scheduled classes, excludes cancellations and follows rescheduled dates. It is not based on attendance." : "خصم المساعدين يعتمد على مستحقات الشهر المسجلة. الأجر بالحصة يعتمد حصص الشهر المقررة، بعد استبعاد الملغاة وحساب المنقولة في موعدها الجديد؛ وليس مرتبطًا بتسجيل الحضور."}</li>
   <li>${en ? "This estimate does not deduct Centerly subscriptions, WhatsApp charges or other expenses not listed above. It is not a record of money collected or salaries paid." : "التقدير لا يخصم اشتراك سنترلي أو تكلفة واتساب أو أي مصروفات أخرى غير المعروضة أعلاه. وليس إثباتًا لتحصيل الأموال أو صرف المرتبات."}</li>
  </ul>${!hideNumbers && payrollAvailable && grossProfit < assistantSalaries ? `<p>${en ? "Assistant dues exceed the remaining revenue. The current card displays a minimum net of zero." : "مستحقات المساعدين أكبر من المتبقي؛ البطاقة الحالية تعرض الصافي بحد أدنى صفر."}</p>` : ""}</div>
 </section>`;
}

export function renderAssistantDuesDetails(
  assistants,
  month,
  year,
  hideNumbers = false,
  en = false,
) {
  const n = (value) => Number(value).toLocaleString(en ? "en" : "ar-EG");
  const money = (value) =>
    hideNumbers ? "••••••" : `${n(value)} ${en ? "EGP" : "ج.م"}`;
  const row = (label, value) =>
    `<div class="earnings-line"><span>${e(label)}</span><strong>${value}</strong></div>`;
  const payrollAvailable = assistants.every((a) => a.payrollAvailable),
    unavailable = en ? "Unavailable" : "غير متاح";
  return `<div class="assistant-payroll-breakdown">  <h3>${en ? "Assistant deductions" : "تفاصيل خصم المساعدين"} · ${e(month)} ${e(year)}</h3>
  ${assistants.length ? assistants.map((a) => `<article class="earnings-group"><h4>${e(a.name || (en ? "Assistant" : "مساعد"))}</h4><p class="earnings-note">${e(a.calculationBasis)}</p>${a.isPerSession ? `<p class="earnings-note">${money(a.rate)} × ${n(a.payroll?.units || 0)} ${en ? "classes" : "حصص"}</p>` : ""}${row(en ? "Amount included in this estimate" : "القيمة الداخلة في الحسبة", hideNumbers ? "••••••" : a.payrollAvailable ? money(a.monthlyDeduction) : unavailable)}${a.isPerSession && a.payrollAvailable && a.payroll?.sessions?.length ? `<ul class="earnings-note">${a.payroll.sessions.map((s) => `<li><bdi>${e(s.session_date)}</bdi> · ${e(s.group_name || (en ? "Class" : "حصة"))}</li>`).join("")}</ul>` : ""}</article>`).join("") : `<p>${en ? "No active assistants; no assistant deduction." : "لا يوجد مساعدون نشطون؛ لا يوجد خصم مساعدِين."}</p>`}
  ${!payrollAvailable ? `<p role="status">${en ? "Some payroll data is unavailable. Net earnings remain unavailable until it is loaded." : "بيانات مستحقات بعض المساعدين غير متاحة؛ الصافي غير متاح لحين تحميلها."}</p>` : ""}
<p class="earnings-note">${en ? "Dues are deducted in the calculation; this is not confirmation that salaries were paid." : "المستحقات مخصومة في الحسبة؛ ده مش تأكيد إن المرتبات اتصرفت."}</p></div>`;
}
export function renderMonthlyEarningsBreakdown(
  {
    attendanceRevenue,
    centerCut,
    beforeAssistants,
    assistantSalaries,
    netProfit,
    payrollAvailable,
    hasActualEarnings,
    hideNumbers,
    assistants,
    month,
    year,
  },
  en = false,
) {
  const money = (value, ready = true) =>
    hideNumbers
      ? "••••••"
      : !ready
        ? en
          ? "Unavailable"
          : "غير متاح"
        : `${Number(value).toLocaleString(en ? "en" : "ar-EG")} ${en ? "EGP" : "ج.م"}`;
  const row = (label, value, total = false) =>
    `<div class="earnings-line${total ? " earnings-line-total" : ""}"><span>${e(label)}</span><strong>${value}</strong></div>`;
  return `<section class="earnings-breakdown"><h3>${en ? "Net earnings for" : "صافي أرباح شهر"} ${e(month)} ${e(year)}</h3><div class="earnings-totals">${row(en ? "Recorded attendance value" : "قيمة الحضور المسجل", money(attendanceRevenue, hasActualEarnings))}${row(en ? "Less: center share" : "يُخصم: نصيب السنتر", money(centerCut, hasActualEarnings))}${row(en ? "Teacher share before assistant dues" : "نصيب المدرس قبل المساعدين", money(beforeAssistants, hasActualEarnings))}${row(en ? "Less: assistant dues for this month" : "يُخصم: مستحقات المساعدين للشهر", money(assistantSalaries, payrollAvailable))}${row(en ? "Net for the month after assistant dues" : "صافي الشهر بعد مستحقات المساعدين", money(netProfit, hasActualEarnings && payrollAvailable), true)}</div><p class="earnings-note">${en ? "Attendance value comes from the recorded classes. Assistant dues use the selected month’s schedule, excluding cancelled classes. This is not a cash-payment statement. If dues exceed earnings, the net can be negative." : "قيمة الحضور من الحصص المسجلة، ومستحقات المساعدين من جدول نفس الشهر بعد استبعاد الحصص الملغاة. ده مش كشف بالتحصيل أو صرف المرتبات. لو المستحقات أكبر من الأرباح، الصافي ممكن يظهر بالسالب."}</p>${renderAssistantDuesDetails(assistants, month, year, hideNumbers, en)}</section>`;
}
