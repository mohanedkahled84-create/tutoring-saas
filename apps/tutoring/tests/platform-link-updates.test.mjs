import test from 'node:test';
import assert from 'node:assert/strict';
import {processPlatformLinkUpdates} from '../dist/shared/utils/platformLinkUpdates.js';
function fixture({approved=true,claimed=true,valid=true,outcome='accepted'}={}){
 const sends=[],writes=[];
 const db={rpc:async name=>({data:name==='portal_tenant_context'?{platform:{is_active:true,subdomain:'teacher',display_title:'المدرس'},bound_subdomain:'teacher'}:null,error:null}),from(table){
  if(table==='tenant_platform_settings')return {select(){return this;},eq(){return this;},maybeSingle:async()=>({data:{subject_title:'الرياضيات'},error:null})};
  if(table==='users')return {select(){return this;},eq(){return this;},in(){return this;},order(){return this;},limit:async()=>({data:[],error:null})};
  let update;return {select(){return this;},eq(){return this;},order(){return this;},limit:async()=>({data:[{id:'event',tenant_id:'tenant',student_id:'child',generation:1}],error:null}),update(value){update=value;writes.push({table,...value});return this;},async maybeSingle(){return {data:table==='students'?{name:'ابن',student_phone:'01012345678'}:table==='portal_platform_observations'?{generation:valid?1:2,subdomain:'teacher'}:claimed?{id:'event'}:null,error:null};},then(resolve){return Promise.resolve({error:null}).then(resolve);}};
 }};
 const gateway={getTemplateStatuses:async()=>({centerly_student_access_v2:approved?'APPROVED':'PENDING'}),sendTemplate:async args=>{sends.push(args);return {success:outcome==='accepted',outcome,messageId:'provider-id'};}};
 return {db,gateway,sends,writes};
}
test('publication update sends direct student URL with exact teacher/child context',async()=>{
 const f=fixture();await processPlatformLinkUpdates(f.db,f.gateway);
 assert.equal(f.sends.length,1);const msg=f.sends[0];assert.equal(msg.bodyParameters[3],'https://teacher.centerly-eg.com/login');assert.equal(msg.to,'201012345678');assert.deepEqual(msg.portalContext,{role:'student',tenantId:'tenant',studentId:'child'});assert.ok(f.writes.some(w=>w.status==='sent'));
});
test('pending templates, claimed events and superseded publications cannot send again',async()=>{
 for(const options of [{approved:false},{claimed:false},{valid:false}]){const f=fixture(options);await processPlatformLinkUpdates(f.db,f.gateway);assert.equal(f.sends.length,0);}
});
test('unknown provider result remains unknown instead of automatically repeating a paid send',async()=>{
 const f=fixture({outcome:'unknown'});await processPlatformLinkUpdates(f.db,f.gateway);assert.ok(f.writes.some(w=>w.status==='unknown'));assert.ok(!f.writes.some(w=>w.status==='pending'));
});
