import type {SupabaseClient} from '@supabase/supabase-js';

// Call only after the parent session and selected child's tenant have been verified.
export async function loadParentProfile(db:SupabaseClient,studentId:string,tenantId:string) {
  try {
    const [student,contact]=await Promise.all([
      db.from('students').select('student_phone').eq('id',studentId).eq('tenant_id',tenantId).is('archived_at',null).abortSignal(AbortSignal.timeout(5000)).maybeSingle(),
      db.from('student_notification_emails').select('email').eq('student_id',studentId).eq('tenant_id',tenantId).abortSignal(AbortSignal.timeout(5000)).maybeSingle(),
    ]);
    if(student.error || contact.error || !student.data)return {available:false};
    return {available:true,student_phone:student.data.student_phone || null,email:contact.data?.email || null};
  } catch { return {available:false}; }
}
