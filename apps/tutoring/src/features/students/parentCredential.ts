import type {SupabaseClient} from '@supabase/supabase-js';
import type {Response} from 'express';
import type {AuthenticatedRequest} from '../../shared/types/index.js';
import {familyPhone,openFamilyPassword} from '../../shared/utils/parentFamily.js';

// Explicit reveal only. Never join credentials into a student list or create/reset them here.
export async function readTeacherParentCredential(db:SupabaseClient,tenant:string,id:string,reveal=true){
 const student=await db.from('students').select('parent_phone').eq('id',id).eq('tenant_id',tenant).maybeSingle();
 if(student.error)throw student.error;
 if(!student.data)throw Object.assign(new Error('الطالب غير موجود في حسابك'),{status:404});
 const phone=familyPhone(student.data.parent_phone);if(!phone)return {...(reveal?{password:null}:{exists:false}),message:'رقم ولي الأمر غير مسجّل'};
 const account=await db.from('parent_family_accounts').select(reveal?'password_cipher':'id').eq('tenant_id',tenant).eq('phone',phone).maybeSingle();
 if(account.error)throw account.error;
 if(!account.data)return {...(reveal?{password:null}:{exists:false}),message:'لم تُنشأ بعد؛ يضغط ولي الأمر زر بيانات الدخول في رسالة المدرس لاستلامها'};
 if(!reveal)return {exists:true,message:'كلمة المرور جاهزة · خاصة بهذا المدرس فقط'};
 if(!('password_cipher' in account.data))throw new Error('Credential unavailable');
 return {password:openFamilyPassword(account.data.password_cipher,phone,tenant)};
}
export const parentCredentialHandler=(database:()=>SupabaseClient)=>async(req:AuthenticatedRequest,res:Response):Promise<void>=>{
 res.setHeader('Cache-Control','private, no-store');
 if(!req.user?.tenant_id || req.user.assistant_id || !['owner','teacher','center_owner','admin'].includes(req.user.role)){
  res.status(403).json({error:{message:'كلمة مرور ولي الأمر متاحة لصاحب حساب المدرس فقط'}});return;
 }
 if(!/^[a-f0-9-]{36}$/i.test(req.params.id)){res.status(400).json({error:{message:'الطالب غير صالح'}});return;}
 try{res.json(await readTeacherParentCredential(database(),req.user.tenant_id,req.params.id,req.query.status!=='1'));}
 catch(error:any){res.status(error?.status===404?404:503).json({error:{message:error?.status===404?error.message:'تعذر قراءة كلمة مرور ولي الأمر'}});}
};
