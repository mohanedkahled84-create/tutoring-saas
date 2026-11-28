// The CRM uses the existing Airtable source; credentials stay on the server.
const root = "https://api.airtable.com/v0/appOpSvZI6AHA0DxY/tblSX7a2jlDUHOm5H";
export const outreachStages = [
  "جاهز للإرسال",
  "تم الإرسال",
  "تم الرد",
  "عميل محتمل (مهتم)",
  "أصبح عميل (مشترك)",
  "غير مهتم",
] as const;
type Fetcher = typeof fetch;
export class OutreachError extends Error {
  constructor(
    message: string,
    public status = 502
  ) {
    super(message);
  }
}
function headers(key: string) {
  if (!key)
    throw new OutreachError(
      "مصدر العملاء المحتملين غير مربوط حاليًا. راجع إعداد AIRTABLE_API_KEY.",
      503
    );
  return { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
}
export async function readOutreach(key: string, fetcher: Fetcher = fetch) {
  const auth = headers(key),
    records: any[] = [];
  let offset: string | undefined;
  do {
    const url = new URL(root);
    url.searchParams.set("pageSize", "100");
    if (offset) url.searchParams.set("offset", offset);
    const response = await fetcher(url.href, { headers: auth, signal: AbortSignal.timeout(15000) });
    if (response.status === 429)
      throw new OutreachError(
        "المصدر القديم وصل إلى حد الاستخدام. يمكنك مواصلة المتابعة من سجل سنترلي، أو إعادة المحاولة لاحقًا.",
        429
      );
    if (!response.ok)
      throw new OutreachError(
        "تعذر تحميل مصدر العملاء المحتملين. راجع صلاحيات الربط ثم أعد المحاولة."
      );
    const data = (await response.json()) as { records?: any[]; offset?: string };
    if (!Array.isArray(data.records))
      throw new OutreachError("مصدر العملاء أعاد بيانات غير صالحة.");
    records.push(...data.records);
    offset = data.offset;
  } while (offset && records.length < 1000);
  const leads = records.map((r) => {
    const f = r.fields || {};
    return {
      id: r.id,
      الاسم: f["الاسم"] || "",
      "رقم الهاتف": f["رقم الهاتف"] || "",
      "الرقم الدولي (واتساب)": f["الرقم الدولي (واتساب)"] || "",
      "حالة التواصل": f["حالة التواصل"] || outreachStages[0],
      "القالب المرسل (A/B Test)": f["القالب المرسل (A/B Test)"] || "",
      "ملاحظات المحادثة": f["ملاحظات المحادثة"] || "",
    };
  });
  const count = (stage: string) => leads.filter((r) => r["حالة التواصل"] === stage).length;
  return {
    leads,
    metrics: {
      total: leads.length,
      ready: count(outreachStages[0]),
      sent: count(outreachStages[1]),
      replied: count(outreachStages[2]),
      interested: count(outreachStages[3]),
      converted: count(outreachStages[4]),
      not_interested: count(outreachStages[5]),
    },
    warning: offset ? "يتم عرض أول ١٠٠٠ جهة اتصال من المصدر." : null,
  };
}
export async function updateOutreach(
  key: string,
  id: string,
  body: unknown,
  fetcher: Fetcher = fetch
) {
  const data = body as Record<string, unknown>;
  if (
    !/^rec[A-Za-z0-9]{8,30}$/.test(id) ||
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    Object.keys(data).some((k) => !["status", "notes"].includes(k)) ||
    !outreachStages.includes(data.status as any) ||
    typeof data.notes !== "string" ||
    data.notes.length > 4000
  ) {
    throw new OutreachError("راجع مرحلة المتابعة والملاحظات (بحد أقصى ٤٠٠٠ حرف).", 400);
  }
  const response = await fetcher(`${root}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: headers(key),
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      fields: { "حالة التواصل": data.status, "ملاحظات المحادثة": data.notes },
    }),
  });
  if (!response.ok)
    throw new OutreachError(
      response.status === 404
        ? "جهة الاتصال لم تعد موجودة في المصدر."
        : "تعذر حفظ المتابعة. راجع صلاحية الكتابة لمصدر العملاء.",
      response.status === 404 ? 404 : 502
    );
  return { success: true };
}
