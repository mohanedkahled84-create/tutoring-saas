import test from "node:test";
import assert from "node:assert/strict";
import { renderTeacherDashboard } from "../../web/src/components/TeacherDashboard.js";
const group = {
  id: "g1",
  name: "مجموعة <اختبار>",
  price: 300,
  studentCount: 2,
  sessions_per_week: 2,
  billing_model: "percentage",
  center_cut_percentage: 20,
};
const assistant = {
  name: "مساعد",
  salary_model: "per_session",
  salary: 250,
  payroll: {
    month: 11,
    year: 2026,
    basis: "scheduled_sessions",
    available: true,
    units: 8,
    amount: 2000,
    sessions: [{ session_date: "2026-11-01", group_name: "مجموعة <اختبار>" }],
  },
};
const fixture = {
  groups: [group],
  assistants: [assistant],
  actualEarnings: { month: 11, year: 2026 },
};
const breakdown = (html) =>
  html.match(/<section class="earnings-breakdown" aria-label=[\s\S]*?<\/section>/)[0];
test("profit card opens an inert calculation template in a dialog with the displayed totals", () => {
  const html = renderTeacherDashboard(fixture),
    detail = breakdown(html);
  assert.match(html, /<section class="card earnings-estimate"/);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /<template class="earnings-breakdown-template">/);
  assert.doesNotMatch(html, /<details class="card earnings-estimate"/);
  for (const amount of [4800, 960, 3840, 2000, 1840])
    assert.ok(detail.includes(amount.toLocaleString("ar-EG")), String(amount));
  assert.ok(detail.includes("2026-11-01"));
  assert.ok(detail.includes("مجموعة &lt;اختبار&gt;"));
  assert.ok(!detail.includes("مجموعة <اختبار>"));
  assert.ok(detail.includes("٤ أسابيع"));
  assert.ok(detail.includes("الملغاة"));
});
test("hidden financial numbers stay hidden inside the expandable calculation and formula", () => {
  const html = breakdown(renderTeacherDashboard(fixture, {}, { hideNumbers: true }));
  for (const amount of [4800, 960, 3840, 2000, 1840, 300, 250])
    assert.ok(!html.includes(amount.toLocaleString("ar-EG")), String(amount));
  assert.ok(html.includes("••••••"));
});
test("missing payroll data never makes the detailed calculation look like a zero deduction", () => {
  const html = breakdown(
    renderTeacherDashboard({ ...fixture, assistants: [{ ...assistant, payroll: undefined }] })
  );
  assert.ok(html.includes("غير متاح"));
  assert.ok(html.includes("لحين تحميلها"));
});
test("center rent above revenue explains the existing zero floor instead of claiming a loss is shown", () => {
  const html = breakdown(
    renderTeacherDashboard({
      groups: [{ ...group, billing_model: "fixed_rent", fixed_rent_amount: 1000 }],
    })
  );
  assert.ok(html.includes("لا يعرض خسارة"));
  assert.ok(html.includes((8000).toLocaleString("ar-EG")));
});

const actualCard = (html) =>
  html.match(/class="actual-month-net"[^>]*>([\s\S]*?)<\/div>/)[1].trim();
const monthlyFixture = (before = 800) => ({
  ...fixture,
  assistants: [{ ...assistant, payroll: { ...assistant.payroll, amount: 500, units: 2 } }],
  actualEarnings: {
    month: 11,
    year: 2026,
    actual_revenue: 1000,
    actual_center_cut: 200,
    actual_teacher_net: before,
    completed_sessions_count: 1,
    total_attended_students: 2,
    sessions: [],
  },
});
test("monthly net deducts scheduled assistant dues once, while the forecast retains its existing deduction", () => {
  const html = renderTeacherDashboard(monthlyFixture());
  assert.equal(actualCard(html), "٣٠٠ ج.م");
  assert.ok(breakdown(html).includes((3340).toLocaleString("ar-EG")));
  assert.match(html, /class="card earnings-estimate assistant-dues-card"/);
  assert.ok(html.includes("عرض حسبة المرتب"));
  assert.ok(html.includes("صافي الشهر بعد مستحقات المساعدين"));
});
test("monthly net shows a deficit when salary dues exceed earnings instead of silently dropping the deduction", () => {
  assert.ok(
    actualCard(renderTeacherDashboard(monthlyFixture(100))).includes((-400).toLocaleString("ar-EG"))
  );
});
test("monthly net stays unavailable without payroll data, and inactive assistants do not reduce it", () => {
  const data = monthlyFixture();
  assert.equal(
    actualCard(
      renderTeacherDashboard({ ...data, assistants: [{ ...assistant, payroll: undefined }] })
    ),
    "غير متاح"
  );
  assert.equal(
    actualCard(
      renderTeacherDashboard({
        ...data,
        assistants: [{ ...data.assistants[0], status: "inactive" }],
      })
    ),
    "٨٠٠ ج.م"
  );
  assert.equal(actualCard(renderTeacherDashboard(data, {}, { hideNumbers: true })), "••••••");
});
