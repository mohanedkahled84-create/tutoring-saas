import type {SupabaseClient} from '@supabase/supabase-js';
import type {IMetaCloudGateway} from '../../features/whatsapp-notifications/meta-cloud.gateway.js';
import {currentPortalDestination,portalAccessLinks} from './portalDestination.js';
import {currentPortalSubject} from './portalSubject.js';
import {familyPhone} from './parentFamily.js';

// Durable publication events are separate from the one-time welcome allowance.
// No parent messages and no automatic retry after an uncertain provider outcome.
export async function processPlatformLinkUpdates(db:SupabaseClient,gateway:IMetaCloudGateway){
 const refreshed=await db.rpc('refresh_platform_link_updates');if(refreshed.error)throw refreshed.error;
 const statuses=await gateway.getTemplateStatuses();if(statuses.centerly_student_access_v2!=='APPROVED')return;
 const pending=await db.from('portal_platform_link_updates').select('id,tenant_id,student_id,generation').eq('status','pending').order('created_at').limit(20);
 if(pending.error)throw pending.error;
 for(const row of pending.data || []){
  const [student,observation,destination,subject]=await Promise.all([
   db.from('students').select('name,student_phone').eq('id',row.student_id).eq('tenant_id',row.tenant_id).maybeSingle(),
   db.from('portal_platform_observations').select('generation,subdomain').eq('tenant_id',row.tenant_id).maybeSingle(),
   currentPortalDestination(db,row.tenant_id),currentPortalSubject(db,row.tenant_id),
  ]);
  if(student.error || observation.error)throw student.error || observation.error;
  const phone=familyPhone(student.data?.student_phone);
  if(!destination.presentation || observation.data?.generation!==row.generation || observation.data?.subdomain!==destination.presentation.subdomain || !phone){
   const skipped=await db.from('portal_platform_link_updates').update({status:'superseded'}).eq('id',row.id).eq('status','pending');if(skipped.error)throw skipped.error;continue;
  }
  if(!subject?.trim())continue;
  const claimed=await db.from('portal_platform_link_updates').update({status:'sending'}).eq('id',row.id).eq('status','pending').select('id').maybeSingle();
  if(claimed.error)throw claimed.error;if(!claimed.data)continue;
  let result;
  try{result=await gateway.sendTemplate({to:phone,templateName:'centerly_student_access_v2',languageCode:'ar',bodyParameters:[student.data!.name,subject,destination.presentation.display_title || 'المعلم',portalAccessLinks(destination).student],portalContext:{role:'student',studentId:row.student_id,tenantId:row.tenant_id},budget:{tenantId:row.tenant_id,dispatchId:row.id}});}
  catch{result={success:false,outcome:'unknown' as const};}
  const status=result.success?'sent':result.deferred?'pending':result.outcome==='not_sent'?'failed':'unknown';
  const saved=await db.from('portal_platform_link_updates').update({status,...(result.success?{sent_at:new Date().toISOString(),meta_message_id:result.messageId || null}:{})}).eq('id',row.id).eq('status','sending');
  if(saved.error)throw saved.error;
 }
}
