import type {SupabaseClient} from '@supabase/supabase-js';

export function portalSubject(value:unknown):string|null{
 if(typeof value!=='string')return null;
 const subject=value.replace(/\s+/gu,' ').trim();
 if(!subject || subject.length>120 || ['المادة الدراسية','المادة','subject','the subject'].includes(subject.toLowerCase()))return null;
 return subject;
}
export async function currentPortalSubject(db:SupabaseClient,tenantId:string):Promise<string>{
 const platform=await db.from('tenant_platform_settings').select('subject_title').eq('tenant_id',tenantId).maybeSingle();
 if(platform.error)throw Object.assign(new Error('تعذر قراءة اسم المادة؛ لم تُرسل الرسالة'),{status:503});
 const branded=portalSubject(platform.data?.subject_title);if(branded)return branded;
 const tenant=await db.from('tenants').select('settings').eq('id',tenantId).maybeSingle();
 if(tenant.error)throw Object.assign(new Error('تعذر قراءة اسم المادة؛ لم تُرسل الرسالة'),{status:503});
 const settings=tenant.data?.settings || {};
 const subject=portalSubject(settings.subject) || portalSubject(settings.subject_name) || portalSubject(settings.subject_title);
 if(!subject)throw Object.assign(new Error('أضف اسم المادة في إعدادات حسابك قبل إرسال بيانات المتابعة'),{status:400});
 return subject;
}
