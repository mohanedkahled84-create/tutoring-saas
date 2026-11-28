// Creates template definitions only; never sends a message to any recipient.
import {config} from '../apps/tutoring/dist/shared/config/index.js';
import {portalAccessTemplates} from '../apps/tutoring/dist/shared/utils/portalAccessTemplates.js';
if(!process.argv.includes('--submit')){
  console.log(JSON.stringify({drafts:portalAccessTemplates},null,2));
}else{
  if(!config.meta.accessToken || !config.meta.wabaId)throw Error('Meta connection is not configured');
  const base=`https://graph.facebook.com/v22.0/${config.meta.wabaId}/message_templates`;
  for(const definition of portalAccessTemplates){
    const url=new URL(base);url.searchParams.set('name',definition.name);url.searchParams.set('fields','id,name,status,category,language,components');
    const read=await fetch(url,{headers:{Authorization:`Bearer ${config.meta.accessToken}`},signal:AbortSignal.timeout(10000)});
    const existing=await read.json();if(!read.ok)throw Error(`Template lookup failed (${read.status})`);
    const row=existing.data?.find(t=>t.name===definition.name && t.language===definition.language);
    if(row && !(row.status==='REJECTED' && process.argv.includes('--revise-rejected'))){console.log(JSON.stringify({name:row.name,status:row.status,category:row.category,existing:true}));continue;}
    const editing=!!row;
    const payload=editing?{category:definition.category,components:definition.components}:definition;
    const response=await fetch(editing?`https://graph.facebook.com/v22.0/${row.id}`:base,{method:'POST',headers:{Authorization:`Bearer ${config.meta.accessToken}`,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
    const result=await response.json();
    if(!response.ok)throw Error(`Template creation failed (${response.status}, ${result.error?.code || 'unknown'}): ${result.error?.error_user_msg || result.error?.message || 'provider rejected request'}`);
    console.log(JSON.stringify({name:definition.name,id:result.id,status:result.status || (editing?'RESUBMITTED':undefined),category:result.category}));
  }
}
