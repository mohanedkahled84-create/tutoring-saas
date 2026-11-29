import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {once} from 'node:events';
import {config} from '../dist/shared/config/index.js';
import {verifyMetaSignature,configuredMetaFamilyGateway,notifyMetaFamily,processMetaPortalMessage} from '../dist/shared/utils/metaFamily.js';
import {familyAccessDetails} from '../dist/shared/utils/parentFamily.js';

const secret='isolated-meta-signature-test-not-real',phone='201012345678';
const signature=raw=>'sha256='+createHmac('sha256',secret).update(raw).digest('hex');
const message=(extra={})=>({id:'wamid.fixture',from:phone,timestamp:String(Math.floor(Date.now()/1000)),type:'button',button:{text:'الحصول على اسم المستخدم وكلمه السر',payload:'CENTRLY_FAMILY:own:tenant'},...extra});
function fixture(records=[{id:'own',tenant_id:'tenant',name:'ابن',parent_match:true}]){
 const buckets=new Map(),welcomes=new Set(),calls=[],inbox=[];let saved;
 const db={rpc:async(name,args)=>{
  calls.push({name,args});
  if(name==='parent_family_limit'){const n=(buckets.get(args.p_key)||0)+1;buckets.set(args.p_key,n);return {data:n<=args.p_max,error:null};}
  if(name==='portal_onboarding_claim_parent'){const key=args.p_tenant_id+':'+args.p_phone,first=!welcomes.has(key);welcomes.add(key);return {data:first,error:null};}
  if(name==='meta_portal_phone_records')return {data:records,error:null};
  if(name==='portal_tenant_context')return {data:{platform:{subdomain:'teacher',is_active:true},bound_subdomain:'teacher'},error:null};
  if(name==='parent_family_delivery'){saved ||= {phone:args.p_phone,password_cipher:args.p_cipher};return {data:saved,error:null};}
  throw Error('Unexpected RPC '+name);
 },from:table=>({select:()=>({eq:()=>({eq:()=>({maybeSingle:async()=>({data:{id:'own',name:'ابن',parent_phone:phone,student_phone:phone,portal_password:'123456'},error:null})}),maybeSingle:async()=>({data:{subject_title:'الفيزياء'},error:null})})}),insert:async row=>{inbox.push(row);return {error:null};},delete:()=>({eq:async(_key,value)=>{buckets.delete(value);return {error:null};}})})};
 const replies=[],notices=[],gateway={notify:async(...args)=>{notices.push(args);return true;},reply:async(...args)=>{replies.push(args);return true;}};
 return {db,calls,inbox,gateway,replies,notices};
}
test('Meta signature verifies exact raw bytes and rejects forgery, mutation and missing secret',()=>{
 const raw=Buffer.from('{"object":"whatsapp_business_account"}');assert.equal(verifyMetaSignature(raw,signature(raw),secret),true);
 for(const [body,header,key] of [[Buffer.from('{}'),signature(raw),secret],[raw,'sha256='+'0'.repeat(64),secret],[raw,signature(raw),''],[raw,signature(raw),'short'],[undefined,signature(raw),secret],[raw,'invalid',secret]])assert.equal(verifyMetaSignature(body,header,key),false);
});
test('family notification uses the approved parent template and never provisions or exposes a password',async()=>{
 const f=fixture();const result=await notifyMetaFamily(f.db,'tenant','own','معلم',f.gateway,true);
 assert.equal(result.success,true);assert.equal(f.notices.length,1);assert.equal(f.notices[0][0],phone);assert.deepEqual(f.notices[0][1],['ابن','الفيزياء','معلم']);assert.equal(f.notices[0][2],'CENTRLY_FAMILY:own:tenant');
 assert.ok(!f.calls.some(c=>c.name==='parent_family_delivery'));assert.equal(f.replies.length,0);assert.ok(!JSON.stringify(result).includes('password'));
 await assert.rejects(()=>notifyMetaFamily(f.db,'tenant','own','معلم',f.gateway,false),e=>e.status===503);
});
test('verified parent reply receives a separate family secret only on the same phone, without inbox secrets',async()=>{
 const f=fixture();await processMetaPortalMessage(f.db,message(),f.gateway);
 assert.equal(f.replies.length,1);assert.equal(f.replies[0][0],phone);assert.match(f.replies[0][1],/كلمة المرور: \d{6}[A-Z]/);assert.ok(!f.replies[0][1].includes('123456\n'));
 assert.match(f.replies[0][1],/https:\/\/centerly-eg.com\/parent/);assert.ok(!JSON.stringify(f.inbox).includes('كلمة مرور الأسرة:'));
 await processMetaPortalMessage(f.db,message(),f.gateway);assert.equal(f.replies.length,1,'A duplicate webhook must not resend');
});
test('family notices list siblings only at the sending teacher and resolve current publication on each send',async()=>{
 const f=fixture([{id:'own',tenant_id:'tenant',name:'أحمد',parent_match:true},{id:'sibling',tenant_id:'tenant',name:'منى',parent_match:true},{id:'other',tenant_id:'foreign',name:'اسم خاص بمعلم آخر',parent_match:true},{id:'student',tenant_id:'tenant',name:'طالب فقط',parent_match:false}]);
 await notifyMetaFamily(f.db,'tenant','own','معلم',f.gateway,true);
 assert.deepEqual(f.notices[0][1],['أحمد، منى','الفيزياء','معلم']);
 const rpc=f.db.rpc;f.db.rpc=async(name,args)=>name==='portal_tenant_context'?{data:{platform:{subdomain:'renamed',is_active:true},bound_subdomain:'renamed'},error:null}:rpc(name,args);
 assert.equal((await familyAccessDetails(f.db,'tenant',phone)).url,'https://centerly-eg.com/parent');
 f.db.rpc=async(name,args)=>name==='portal_tenant_context'?{data:{platform:{subdomain:'renamed',is_active:true},bound_subdomain:'foreign'},error:null}:rpc(name,args);
 assert.equal((await familyAccessDetails(f.db,'tenant',phone)).url,'https://centerly-eg.com/parent');
});
test('stale events, wrong recipients and reassigned teacher/student buttons cannot provision a family',async()=>{
 for(const msg of [message({timestamp:String(Math.floor(Date.now()/1000)-1000)}),message({from:'123'}),message({button:{payload:'CENTRLY_FAMILY:foreign:other',text:'كلمة السر'}})]){
  const f=fixture();await processMetaPortalMessage(f.db,msg,f.gateway);assert.equal(f.replies.length,0);assert.ok(!f.calls.some(c=>c.name==='parent_family_delivery'));
 }
});
test('student-only replies remain student-scoped and ambiguous student records reveal no PIN',async()=>{
 for(const count of [1,2]){
  const f=fixture(Array.from({length:count},(_,i)=>({id:'student'+i,tenant_id:'tenant'+i,name:'طالب',student_match:true,parent_match:false})));
  await processMetaPortalMessage(f.db,message({button:{text:'الحصول على اسم المستخدم وكلمه السر',payload:'GET_CREDENTIALS'}}),f.gateway);
  assert.equal(f.replies.length,1);assert.ok(!f.calls.some(c=>c.name==='parent_family_delivery'));
  assert.equal(f.replies[0][1].includes('123456'),count===1);assert.ok(!f.replies[0][1].includes('family=1'));
 }
});
test('delayed ordinary messages remain in the inbox without assigning an ambiguous family to a random teacher',async()=>{
 const f=fixture([{id:'one',tenant_id:'teacher-one',parent_match:true},{id:'two',tenant_id:'teacher-two',parent_match:true}]);
 await processMetaPortalMessage(f.db,message({type:'text',button:undefined,text:{body:'السلام عليكم'},timestamp:String(Math.floor(Date.now()/1000)-3600)}),f.gateway);
 assert.equal(f.replies.length,0);assert.equal(f.inbox.length,1);assert.equal(f.inbox[0].message_body,'السلام عليكم');assert.equal(f.inbox[0].tenant_id,null);assert.equal(f.inbox[0].student_id,null);
 assert.ok(!f.calls.some(c=>c.name==='parent_family_delivery'));
});

test('student button pins the student and teacher even when the phone is also a parent elsewhere',async()=>{
 const f=fixture([{id:'own',tenant_id:'teacher-a',student_match:true},{id:'second',tenant_id:'teacher-b',student_match:true},{id:'child',tenant_id:'teacher-b',parent_match:true}]);
 await processMetaPortalMessage(f.db,message({button:{payload:'CENTRLY_STUDENT:own:teacher-a',text:'بيانات الدخول'}}),f.gateway);
 assert.equal(f.replies.length,1);assert.match(f.replies[0][1],/بيانات بوابة الطالب/);assert.match(f.replies[0][1],/https:\/\/teacher.centerly-eg.com\/login/);
 assert.ok(!f.calls.some(c=>c.name==='parent_family_delivery'));
 assert.ok(f.calls.some(c=>c.name==='portal_tenant_context'&&c.args.p_tenant_id==='teacher-a'));
 assert.equal(f.inbox[0].student_id,'own');assert.equal(f.inbox[0].tenant_id,'teacher-a');
});

test('old welcome button resolves the exact original dispatch before choosing the account role',async()=>{
 const f=fixture([{id:'own',tenant_id:'teacher-a',student_match:true},{id:'second',tenant_id:'teacher-b',student_match:true},{id:'child',tenant_id:'teacher-b',parent_match:true}]);
 const from=f.db.from;f.db.from=table=>table==='meta_portal_dispatch_queue'?{select:()=>({eq:(key,id)=>{assert.equal(key,'meta_message_id');assert.equal(id,'wamid.original');return {maybeSingle:async()=>({data:{tenant_id:'teacher-a',student_id:'own',recipient_type:'student',recipient_phone:phone,status:'sent'},error:null})};}})}:from(table);
 await processMetaPortalMessage(f.db,message({context:{id:'wamid.original'},button:{payload:'GET_CREDENTIALS',text:'الحصول على اسم المستخدم وكلمه السر'}}),f.gateway);
 assert.equal(f.replies.length,1);assert.match(f.replies[0][1],/بيانات بوابة الطالب/);assert.ok(!f.calls.some(c=>c.name==='parent_family_delivery'));
 assert.equal(f.inbox[0].tenant_id,'teacher-a');
});

test('unscoped mixed-role requests never default to parent credentials',async()=>{
 const f=fixture([{id:'own',tenant_id:'teacher-a',student_match:true},{id:'child',tenant_id:'teacher-b',parent_match:true}]);
 await processMetaPortalMessage(f.db,message({button:{payload:'GET_CREDENTIALS',text:'كلمة السر'}}),f.gateway);
 assert.equal(f.replies.length,1);assert.match(f.replies[0][1],/كطالب وكولي أمر/);assert.doesNotMatch(f.replies[0][1],/123456|كلمة المرور:/);
 assert.ok(!f.calls.some(c=>c.name==='parent_family_delivery'));assert.equal(f.inbox.length,0);
});

test('wrong, removed, or reassigned student buttons cannot fall back to a parent record',async()=>{
 for(const payload of ['CENTRLY_STUDENT:foreign:teacher','CENTRLY_STUDENT:child:teacher-b','CENTRLY_STUDENT:own:wrong-teacher']){
  const f=fixture([{id:'own',tenant_id:'teacher-a',student_match:true},{id:'child',tenant_id:'teacher-b',parent_match:true}]);
  await processMetaPortalMessage(f.db,message({button:{payload,text:'بيانات الدخول'}}),f.gateway);
  assert.equal(f.replies.length,0);assert.ok(!f.calls.some(c=>c.name==='parent_family_delivery'));
 }
});

test('legacy context must belong to the same receiving phone and a current student record',async()=>{
 for(const change of [{recipient_phone:'201099999999'},{student_id:'deleted'},{tenant_id:'other'},{status:'pending'}]){
  const f=fixture([{id:'own',tenant_id:'teacher-a',student_match:true},{id:'child',tenant_id:'teacher-b',parent_match:true}]);
  const from=f.db.from;f.db.from=table=>table==='meta_portal_dispatch_queue'?{select:()=>({eq:()=>({maybeSingle:async()=>({data:{tenant_id:'teacher-a',student_id:'own',recipient_type:'student',recipient_phone:phone,status:'sent',...change},error:null})})})}:from(table);
  await processMetaPortalMessage(f.db,message({context:{id:'wamid.original'},button:{payload:'GET_CREDENTIALS',text:'كلمة السر'}}),f.gateway);
  assert.equal(f.replies.length,0);assert.ok(!f.calls.some(c=>c.name==='parent_family_delivery'));
 }
});
test('Meta transport sends a quick reply payload; provider failures cannot report sent',async()=>{
 const original=globalThis.fetch,token=config.meta.accessToken;config.meta.accessToken='isolated-token';const captured=[];
 try{globalThis.fetch=async(url,options)=>{if(!options.body)return {ok:true,json:async()=>({data:[{name:'centerly_parent_access_v2',status:'APPROVED',language:'ar',category:'UTILITY'}]})};captured.push(JSON.parse(options.body));return {ok:true,json:async()=>({messages:[{id:'wamid.fixture'}]})};};
  const gateway=configuredMetaFamilyGateway({reserve:async()=>({allowed:true,id:'fixture-budget'}),settle:async()=>{}});assert.equal(await gateway.notify(phone,['ابن','مادة','معلم'],'CENTRLY_FAMILY:id:tenant','https://centerly-eg.com/parent'),true);
  assert.equal(captured[0].template.name,'centerly_parent_access_v2');assert.equal(captured[0].template.language.code,'ar');assert.equal(captured[0].template.components[1].parameters[0].payload,'CENTRLY_FAMILY:id:tenant');
  globalThis.fetch=async()=>({ok:false,json:async()=>({error:{message:'private provider detail'}})});assert.equal(await gateway.reply(phone,'fixture response'),false);
 }finally{globalThis.fetch=original;config.meta.accessToken=token;}
});
test('parent template includes the fixed parent URL and normalizes the teacher title',async()=>{
 const original=globalThis.fetch,token=config.meta.accessToken;config.meta.accessToken='isolated-token';let sent;const lookups=[];
 try{
  globalThis.fetch=async(url,options)=>{if(options.body){sent=JSON.parse(options.body);return {ok:true,json:async()=>({messages:[{id:'wamid.fixture'}]})};}lookups.push(new URL(url).searchParams.get('name'));return {ok:true,json:async()=>({data:[{name:'centerly_parent_access_v2',language:'ar',status:'APPROVED',category:'UTILITY'},{name:'unused_new_template',language:'ar',status:'APPROVED',category:'UTILITY'}]})};};
  assert.equal(await configuredMetaFamilyGateway({reserve:async()=>({allowed:true,id:'fixture-budget'}),settle:async()=>{}}).notify(phone,['أحمد، منى','الفيزياء','مستر مستر معلم'],'CENTRLY_FAMILY:id:tenant','https://centerly-eg.com/parent'),true);
  assert.deepEqual(lookups,['centerly_parent_access_v3','centerly_parent_access_v2']);assert.equal(sent.template.name,'centerly_parent_access_v2');assert.deepEqual(sent.template.components[0].parameters.map(p=>p.text),['أحمد، منى','الفيزياء','معلم','https://centerly-eg.com/parent']);
 }finally{globalThis.fetch=original;config.meta.accessToken=token;}
});
test('family notification rejects even approved marketing templates and stops if the fallback is not verified utility',async()=>{
 const original=globalThis.fetch,token=config.meta.accessToken;config.meta.accessToken='isolated-token';
 try{
  for(const fallbackCategory of ['UTILITY','MARKETING',undefined]){
   const posts=[];globalThis.fetch=async(url,options)=>{
    if(options.body){posts.push(JSON.parse(options.body));return {ok:true,json:async()=>({messages:[{id:'wamid.fixture'}]})};}
    const name=new URL(url).searchParams.get('name');return {ok:true,json:async()=>({data:[{name,language:name==='centerly_student'?'en':'ar',status:'APPROVED',category:name==='centerly_student'?fallbackCategory:'MARKETING'}]})};
   };
   assert.equal(await configuredMetaFamilyGateway({reserve:async()=>({allowed:true,id:'fixture-budget'}),settle:async()=>{}}).notify(phone,['ابن','معلم','https://teacher.centerly-eg.com/portal?role=parent'],'CENTRLY_FAMILY:id:tenant'),false);
   assert.equal(posts.length,0);
  }
  globalThis.fetch=async()=>{throw Error('Metadata unavailable');};assert.equal(await configuredMetaFamilyGateway({reserve:async()=>({allowed:true,id:'fixture-budget'}),settle:async()=>{}}).notify(phone,['ابن','معلم','رابط'],'payload'),false);
 }finally{globalThis.fetch=original;config.meta.accessToken=token;}
});
test('all webhook aliases reject forged requests before processing and accept signed status events',{timeout:20000},async()=>{
 const original=config.meta.appSecret;config.meta.appSecret=secret;
 const {createApp}=await import('../dist/app.js');const server=createApp().listen(0,'127.0.0.1');await once(server,'listening');
 try{const base=`http://127.0.0.1:${server.address().port}`;
  const body=JSON.stringify({object:'whatsapp_business_account',entry:[{id:config.meta.wabaId,changes:[{field:'messages',value:{messaging_product:'whatsapp',metadata:{phone_number_id:config.meta.phoneNumberId},statuses:[]}}]}]});
  for(const route of ['/meta/webhook','/api/meta/webhook','/api/public/meta/webhook','/meta/webhook/']){
   const send=header=>fetch(base+route,{method:'POST',headers:{'Content-Type':'application/json','X-Hub-Signature-256':header},body});
   assert.equal((await send('sha256='+'0'.repeat(64))).status,401);assert.equal((await send(signature(Buffer.from(body)))).status,200);
  }
  config.meta.appSecret='';assert.equal((await fetch(base+'/meta/webhook',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,503);
 }finally{config.meta.appSecret=original;server.closeAllConnections();await new Promise(r=>server.close(r));}
});

test('one first welcome per teacher and parent phone, including siblings and ambiguous sends',async()=>{
 const f=fixture();await notifyMetaFamily(f.db,'tenant','own','معلم',f.gateway,true);
 await assert.rejects(notifyMetaFamily(f.db,'tenant','sibling','معلم',f.gateway,true),e=>e.status===409);
 assert.equal(f.notices.length,1);
 const g=fixture();g.gateway.notify=async()=>{g.notices.push('attempted');return false;};
 await assert.rejects(notifyMetaFamily(g.db,'tenant','own','معلم',g.gateway,true),e=>e.status===502);
 await assert.rejects(notifyMetaFamily(g.db,'tenant','own','معلم',g.gateway,true),e=>e.status===409);
 assert.equal(g.notices.length,1,'uncertain provider results cannot consume another paid message');
});


test('student credential replies use the current Pro login domain without generic portal navigation',async()=>{
 const f=fixture([{id:'student-a',tenant_id:'teacher-a',student_match:true}]);
 await processMetaPortalMessage(f.db,message({button:{text:'بيانات الدخول'}}),f.gateway);
 assert.equal(f.replies.length,1);assert.ok(f.replies[0][1].includes('https://teacher.centerly-eg.com/login'));
 assert.ok(!f.replies[0][1].includes('https://centerly-eg.com/portal'));
});

test('Pro parent notification includes its direct domain using only the approved utility template',async()=>{
 const original=globalThis.fetch,old={...config.meta};Object.assign(config.meta,{accessToken:'fixture-only',wabaId:'fixture-waba',phoneNumberId:'fixture-phone'});let sent;
 try{
  globalThis.fetch=async(url,options)=>{
   if(!options.body)return {ok:true,json:async()=>({data:[{name:'centerly_parent_access_v2',status:'APPROVED',language:'ar',category:'UTILITY'}]})};
   sent=JSON.parse(options.body);return {ok:true,json:async()=>({messages:[{id:'wamid.fixture'}]})};
  };
  const gateway=configuredMetaFamilyGateway({reserve:async()=>({allowed:true,id:'fixture-budget'}),settle:async()=>{}});
  assert.equal(await gateway.notify(phone,['طالب','مادة','معلم'],'CENTRLY_FAMILY:student:tenant','https://shiko.centerly-eg.com/portal?role=parent'),true);
  assert.equal(sent.template.name,'centerly_parent_access_v2');assert.equal(sent.template.components[0].parameters[3].text,'https://shiko.centerly-eg.com/portal?role=parent');
 }finally{globalThis.fetch=original;Object.assign(config.meta,old);}
});

test('an approved new parent template also carries the teacher-scoped Basic link and family button',async()=>{
 const original=globalThis.fetch,token=config.meta.accessToken;config.meta.accessToken='isolated-token';let sent;
 try{
  globalThis.fetch=async(_url,options)=>{
   if(!options.body)return {ok:true,json:async()=>({data:[{name:'centerly_parent_access_v2',status:'APPROVED',language:'ar',category:'UTILITY'}]})};
   sent=JSON.parse(options.body);return {ok:true,json:async()=>({messages:[{id:'wamid.fixture'}]})};
  };
  const gateway=configuredMetaFamilyGateway({reserve:async()=>({allowed:true,id:'fixture-budget'}),settle:async()=>{}});
  const link='https://centerly-eg.com/portal?role=parent&teacher=teacher-a';
  assert.equal(await gateway.readyForNotification(link),true);
  assert.equal(await gateway.notify(phone,['Child','Physics','Teacher'],'CENTRLY_FAMILY:child:teacher-a',link),true);
  assert.equal(sent.template.name,'centerly_parent_access_v2');assert.equal(sent.template.language.code,'ar');
  assert.equal(sent.template.components[0].parameters[3].text,link);
  assert.equal(sent.template.components[1].parameters[0].payload,'CENTRLY_FAMILY:child:teacher-a');
 }finally{globalThis.fetch=original;config.meta.accessToken=token;}
});


test('pending direct parent template never consumes the first welcome claim',async()=>{
 const f=fixture();f.gateway.readyForNotification=async url=>{assert.equal(url,'https://centerly-eg.com/parent');return false;};
 await assert.rejects(notifyMetaFamily(f.db,'tenant','own','معلم',f.gateway,true),e=>e.status===503);
 assert.ok(!f.calls.some(c=>c.name==='portal_onboarding_claim_parent'));assert.equal(f.notices.length,0);
});


test('explanatory parent template is preferred only after utility approval, with v2 fallback during review',async()=>{
 const original=globalThis.fetch,token=config.meta.accessToken;config.meta.accessToken='isolated-token';
 try{
  for(const [status,category,expected] of [['APPROVED','UTILITY','centerly_parent_access_v3'],['PENDING','UTILITY','centerly_parent_access_v2'],['REJECTED','UTILITY','centerly_parent_access_v2'],['APPROVED','MARKETING','centerly_parent_access_v2']]){
   let sent;globalThis.fetch=async(url,options)=>{
    if(options.body){sent=JSON.parse(options.body);return {ok:true,json:async()=>({messages:[{id:'wamid.fixture'}]})};}
    const name=new URL(url).searchParams.get('name');return {ok:true,json:async()=>({data:[{name,language:'ar',status:name==='centerly_parent_access_v3'?status:'APPROVED',category:name==='centerly_parent_access_v3'?category:'UTILITY'}]})};
   };
   assert.equal(await configuredMetaFamilyGateway({reserve:async()=>({allowed:true,id:'fixture-budget'}),settle:async()=>{}}).notify(phone,['ابن','الفيزياء','مستر معلم'],'CENTRLY_FAMILY:id:tenant','https://centerly-eg.com/parent'),true);
   assert.equal(sent.template.name,expected);assert.deepEqual(sent.template.components[0].parameters.map(p=>p.text),['ابن','الفيزياء','معلم','https://centerly-eg.com/parent']);
  }
 }finally{globalThis.fetch=original;config.meta.accessToken=token;}
});
