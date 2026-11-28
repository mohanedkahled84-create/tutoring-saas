import {plannedMonthSessions,payGroupWeekdays,type PayGroup} from './plannedSessions.js';
import type { SupabaseClient } from "@supabase/supabase-js";

export type PayModel = "monthly" | "per_session" | "per_day";
export interface PayAssistant {
  id?: string;
  status?: string | null;
  salary_model?: string | null;
  salary?: number | string | null;
  salary_amount?: number | string | null;
  group_id?: string | null;
  teacher_id?: string | null;
  work_weekdays?: number[] | null;
  pay_start_date?: string | null;
  access?: { all_groups: boolean; group_ids: string[] } | null;
}
export interface PaySession {
  id: string;
  group_id?: string | null;
  teacher_id?: string | null;
  session_date: string;
  status?: string | null;
  original_session_date?: string | null;
  rescheduled_to_date?: string | null;
  is_extra?: boolean | null;
  group_name?: string;
}
export interface PayPeriod { month: number; year: number; from: string; to: string }

export function cairoDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const value = (type: string) => parts.find(p => p.type === type)?.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}

export function isPayDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function payPeriod(month?: unknown, year?: unknown, now = new Date()): PayPeriod {
  const today = cairoDate(now);
  const m = month === undefined ? Number(today.slice(5, 7)) : Number(month);
  const y = year === undefined ? Number(today.slice(0, 4)) : Number(year);
  if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(y) || y < 2000 || y > 9999) {
    throw new Error("اختر شهرًا وسنة صحيحين لحساب المستحقات");
  }
  const prefix = `${y}-${String(m).padStart(2, "0")}`;
  return { month: m, year: y, from: `${prefix}-01`, to: `${prefix}-${new Date(Date.UTC(y, m, 0)).getUTCDate()}` };
}

/** Sunday = 0, Saturday = 6. Count calendar dates, never 24-hour intervals in Cairo (DST). */
export function scheduledDays(period: PayPeriod, weekdays: number[], start: string): number {
  const wanted = new Set(weekdays);
  let count = 0;
  for (let d = 1; d <= Number(period.to.slice(-2)); d++) {
    const date = `${period.from.slice(0, 8)}${String(d).padStart(2, "0")}`;
    if (date >= start && wanted.has(new Date(`${date}T00:00:00Z`).getUTCDay())) count++;
  }
  return count;
}

export function validatePay(body: Record<string, unknown>, previous?: PayAssistant) {
  const model = body.salary_model ?? previous?.salary_model ?? "monthly";
  if (!["monthly", "per_session", "per_day"].includes(String(model))) throw new Error("نظام المحاسبة غير صحيح");
  const raw = body.salary ?? body.salary_amount ?? previous?.salary ?? 0;
  if ((typeof raw !== "string" && typeof raw !== "number") || String(raw).trim() === "") throw new Error("أدخل قيمة أجر صحيحة");
  const rate = Number(raw);
  if (!Number.isFinite(rate) || rate < 0 || rate > 100000000 || Math.abs(rate * 100 - Math.round(rate * 100)) > 0.00001) {
    throw new Error("أدخل أجرًا من صفر إلى ١٠٠ مليون، بحد أقصى منزلتين عشريتين");
  }
  const weekdays = body.work_weekdays ?? previous?.work_weekdays ?? [];
  if (!Array.isArray(weekdays) || weekdays.length > 7 || weekdays.some(d => !Number.isInteger(d) || d < 0 || d > 6) || new Set(weekdays).size !== weekdays.length) {
    throw new Error("أيام العمل غير صحيحة");
  }
  const start = body.pay_start_date === undefined ? previous?.pay_start_date ?? null : body.pay_start_date;
  if (start !== null && (!isPayDate(start) || start < "2000-01-01")) throw new Error("تاريخ بداية العمل غير صحيح");
  if (model === "per_day" && (weekdays.length === 0 || !start)) throw new Error("اختر أيام العمل وتاريخ بدايته لحساب الأجر اليومي تلقائيًا");
  return { salary_model: model as PayModel, salary: rate, work_weekdays: [...weekdays].sort(), pay_start_date: start as string | null };
}

/** An estimate for the selected month, not a payment ledger or an attendance claim. */
export function calculatePay(assistant: PayAssistant, period: PayPeriod, sessions: PaySession[] = [], missingGroups:PayGroup[] = []) {
  const model = assistant.salary_model || "monthly";
  const rate = Number(assistant.salary ?? assistant.salary_amount ?? 0);
  const active = !assistant.status || ["active", "invited"].includes(assistant.status);
  const start = assistant.pay_start_date || period.from;
  let units = 0;
  let basis = "monthly_fixed";
  const included:PaySession[]=[];
  if (active && start <= period.to) {
    if (model === "per_day") {
      basis = "scheduled_days";
      units = isPayDate(start) ? scheduledDays(period, assistant.work_weekdays || [], start) : 0;
    } else if (model === "per_session") {
      basis = "scheduled_sessions";
      const unique = new Set<string>();
      for (const s of sessions) {
        const date=s.rescheduled_to_date || s.session_date;
        if (!["scheduled", "in_progress", "ended", "rescheduled"].includes(s.status || "") || date < period.from || date > period.to || date < start) continue;
        if (assistant.access) {
          if (!assistant.access.all_groups && !assistant.access.group_ids.includes(s.group_id || '')) continue;
        } else if (assistant.group_id && s.group_id !== assistant.group_id) continue;
        // Legacy teacher workspaces have tenant-owned sessions with teacher_id = null.
        if (assistant.teacher_id && s.teacher_id && s.teacher_id !== assistant.teacher_id) continue;
        if(!unique.has(s.id))included.push({...s,session_date:date});
        unique.add(s.id);
      }
      units = unique.size;
    } else if (model === "monthly") units = 1;
  }
  if (model === "per_day") basis = "scheduled_days";
  if (model === "per_session") basis = "scheduled_sessions";
  const incomplete=active && start<=period.to && model==='per_session'?missingGroups.filter(g=>{
    if(assistant.access && !assistant.access.all_groups && !assistant.access.group_ids.includes(g.id))return false;
    if(!assistant.access && assistant.group_id && assistant.group_id!==g.id)return false;
    return !assistant.teacher_id || !g.teacher_id || assistant.teacher_id===g.teacher_id;
  }):[];
  return {
    month: period.month, year: period.year, basis, units,
    available:incomplete.length===0,missing_schedule_groups:incomplete.map(g=>({id:g.id,name:g.name})),
    sessions:included.map(s=>({id:s.id,group_id:s.group_id,group_name:s.group_name,session_date:s.session_date,status:s.status})),
    amount: Number.isFinite(rate) && rate >= 0 ? Math.round(rate * 100) * units / 100 : 0,
    from: start > period.from ? start : period.from, to: period.to,
  };
}

export async function attachPayroll(db: SupabaseClient, tenantId: string, assistants: PayAssistant[], period: PayPeriod) {
  const sessions: PaySession[] = [];
  const groups:PayGroup[]=[];
  // Paginate so large tenants do not silently lose sessions to the Data API's row cap.
  if (assistants.some(a => ["active", "invited"].includes(a.status || "active") && a.salary_model === "per_session")) {
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await db.from("sessions")
        .select("id,group_id,teacher_id,session_date,original_session_date,rescheduled_to_date,status,is_extra")
        .eq("tenant_id", tenantId)
        .or(`and(session_date.gte.${period.from},session_date.lte.${period.to}),and(original_session_date.gte.${period.from},original_session_date.lte.${period.to}),and(rescheduled_to_date.gte.${period.from},rescheduled_to_date.lte.${period.to})`)
        .order("id").range(offset, offset + 499);
      if (error) throw error;
      sessions.push(...(data || []));
      if (!data || data.length < 500) break;
    }
    for(let offset=0;;offset+=500){
      const {data,error}=await db.from('groups').select('id,name,teacher_id,day_of_week,schedule,created_at,archived_at').eq('tenant_id',tenantId).order('id').range(offset,offset+499);
      if(error)throw error;
      groups.push(...(data || []));if(!data || data.length<500)break;
    }
  }
  const planned=plannedMonthSessions(groups,sessions,period);
  const missing=groups.filter(g=>!g.archived_at && (g.created_at || '').slice(0,10)<=period.to && !payGroupWeekdays(g).length);
  return assistants.map(a => ({ ...a, payroll: calculatePay(a, period, planned,missing) }));
}
