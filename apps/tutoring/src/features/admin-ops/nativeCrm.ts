import type { SupabaseClient } from "@supabase/supabase-js";
import { OutreachError, outreachStages } from "./outreach.js";
const columns = "id,name,phone,stage,notes,source,follow_up_at,created_at,updated_at";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function normalizedPhone(value: unknown) {
  const p =
    typeof value === "string"
      ? value
          .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
          .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
          .replace(/[\s+()-]/g, "")
      : "";
  return /^01\d{9}$/.test(p) ? "2" + p : p;
}
function fields(body: unknown, creating = false) {
  const d = body as Record<string, unknown>;
  if (
    !d ||
    typeof d !== "object" ||
    Array.isArray(d) ||
    Object.keys(d).some(
      (k) =>
        !(
          creating
            ? ["id", "name", "phone", "status", "notes", "source", "follow_up_at"]
            : ["status", "notes", "follow_up_at"]
        ).includes(k)
    )
  )
    throw new OutreachError("بيانات متابعة غير صالحة.", 400);
  if (
    !outreachStages.includes(d.status as any) ||
    typeof d.notes !== "string" ||
    d.notes.length > 4000
  )
    throw new OutreachError("راجع مرحلة المتابعة والملاحظات.", 400);
  const result: Record<string, unknown> = {
    stage: d.status,
    notes: d.notes,
    updated_at: new Date().toISOString(),
  };
  if (d.follow_up_at !== undefined) {
    if (
      d.follow_up_at !== null &&
      (typeof d.follow_up_at !== "string" || !Number.isFinite(Date.parse(d.follow_up_at)))
    )
      throw new OutreachError("موعد المتابعة غير صالح.", 400);
    result.follow_up_at = d.follow_up_at;
  }
  if (creating) {
    const p = normalizedPhone(d.phone);
    if (
      typeof d.name !== "string" ||
      !d.name.trim() ||
      d.name.length > 160 ||
      !/^\d{10,15}$/.test(p) ||
      typeof d.id !== "string" ||
      !uuid.test(d.id) ||
      typeof d.source !== "string" ||
      d.source.length > 100
    )
      throw new OutreachError("اكتب اسم العميل ورقم هاتف صالحًا ومصدره.", 400);
    Object.assign(result, { id: d.id, name: d.name.trim(), phone: p, source: d.source });
  }
  return result;
}
function mapped(row: any) {
  return {
    id: row.id,
    الاسم: row.name,
    "رقم الهاتف": row.phone,
    "الرقم الدولي (واتساب)": row.phone,
    "حالة التواصل": row.stage,
    "ملاحظات المحادثة": row.notes,
    source: row.source,
    follow_up_at: row.follow_up_at,
    created_at: row.created_at,
    updated_at: row.updated_at,
    crm_source: "centerly",
  };
}
export async function readNativeCrm(db: SupabaseClient) {
  const { data, error, count } = await db
    .from("admin_crm_leads")
    .select(columns, { count: "exact" })
    .order("updated_at", { ascending: false })
    .limit(1000);
  if (error) throw new OutreachError("تعذر تحميل سجل العملاء المحتملين. أعد المحاولة.");
  const leads = (data || []).map(mapped),
    tally = (s: string) => leads.filter((r) => r["حالة التواصل"] === s).length;
  return {
    source: "centerly",
    leads,
    metrics: {
      total: leads.length,
      ready: tally(outreachStages[0]),
      sent: tally(outreachStages[1]),
      replied: tally(outreachStages[2]),
      interested: tally(outreachStages[3]),
      converted: tally(outreachStages[4]),
      not_interested: tally(outreachStages[5]),
    },
    warning: (count || 0) > 1000 ? "يتم عرض آخر ١٠٠٠ جهة اتصال." : null,
  };
}
export async function createNativeLead(db: SupabaseClient, actor: string, body: unknown) {
  const value: Record<string, unknown> = { ...fields(body, true), created_by: actor };
  const { data, error } = await db.from("admin_crm_leads").insert(value).select(columns).single();
  if (error?.code === "23505") return { success: true, id: value.id };
  if (error) throw new OutreachError("تعذر إضافة العميل. بياناتك محفوظة في النموذج؛ أعد المحاولة.");
  return { success: true, lead: mapped(data) };
}
export async function updateNativeLead(db: SupabaseClient, id: string, body: unknown) {
  if (!uuid.test(id)) throw new OutreachError("معرف العميل غير صالح.", 400);
  const value = fields(body);
  const { data, error } = await db
    .from("admin_crm_leads")
    .update(value)
    .eq("id", id)
    .select(columns)
    .maybeSingle();
  if (error) throw new OutreachError("تعذر حفظ المتابعة. أعد المحاولة.");
  if (!data) throw new OutreachError("جهة الاتصال لم تعد موجودة.", 404);
  return { success: true, lead: mapped(data) };
}
