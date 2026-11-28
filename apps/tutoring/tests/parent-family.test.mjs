import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {familyPhone,sealFamilyPassword,openFamilyPassword,deliverFamilyAccess,loginFamily,openFamilyAccount,familyHash} from '../dist/shared/utils/parentFamily.js';
import {config} from '../dist/shared/config/index.js';

test('family phones normalize local, international, Arabic and Persian digits without matching suffixes',()=>{
 for(const p of ['01012345678','+20 101-234-5678','00201012345678','٠١٠١٢٣٤٥٦٧٨','۰۱۰۱۲۳۴۵۶۷۸'])assert.equal(familyPhone(p),'201012345678');
 for(const p of ['',null,'student1001','123','01012%','01012,other'])assert.equal(familyPhone(p),null);
 assert.notEqual(familyPhone('201012345678'),familyPhone('971012345678'));
});
test('family passwords are authenticated encrypted at rest and bound to their phone',()=>{
 const original=config.internalApiSecret;config.internalApiSecret='isolated-family-key-not-a-real-secret-00000000';
 try{const a=sealFamilyPassword('unique-test-password','201012345678'),b=sealFamilyPassword('unique-test-password','201012345678');
 assert.notEqual(a,b);assert.ok(!a.includes('unique-test-password'));assert.equal(openFamilyPassword(a,'201012345678'),'unique-test-password');
 assert.throws(()=>openFamilyPassword(a,'201012345679'));assert.throws(()=>openFamilyPassword(a.slice(0,-4)+'AAAA','201012345678'));
 config.internalApiSecret='';assert.throws(()=>sealFamilyPassword('test','201012345678'),e=>e.status===503);
 }finally{config.internalApiSecret=original;}
});
test('disconnected sender cannot create a family or disclose credentials; staff input cannot choose recipient',async()=>{
 const calls=[],db={from:()=>({select:()=>({eq:(key,value)=>{calls.push([key,value]);return {eq:(key,value)=>{calls.push([key,value]);return {maybeSingle:async()=>({data:{parent_phone:'01012345678'},error:null})};}};}})}),rpc:async()=>{throw Error('must not provision');}};
 await assert.rejects(()=>deliverFamilyAccess(db,'own-tenant','own-student',{ready:async()=>false,send:async()=>{throw Error('must not send');}}),e=>e.status===503);
 assert.deepEqual(calls,[['id','own-student'],['tenant_id','own-tenant']]);
});
test('family delivery returns only status, resends the existing secret and never a child capability',async()=>{
 const original=config.internalApiSecret;config.internalApiSecret='isolated-family-key-not-a-real-secret-00000000';
 try{
 const existing=sealFamilyPassword('555444333222','201012345678'),out=[];
 const db={from:()=>({select:()=>({eq:()=>({eq:()=>({maybeSingle:async()=>({data:{parent_phone:'01012345678'},error:null})})})})}),rpc:async(name,args)=>{
 if(name==='meta_portal_phone_records')return {data:[{name:'ابن',tenant_id:'tenant',parent_match:true}],error:null};
 if(name==='portal_tenant_context')return {data:null,error:null};
 assert.equal(name,'parent_family_delivery');assert.equal(args.p_tenant_id,'tenant');assert.equal(args.p_phone,'201012345678');assert.notEqual(args.p_hash,'555444333222');
 return {data:{phone:'201012345678',password_cipher:existing},error:null};}};
 const result=await deliverFamilyAccess(db,'tenant','student',{ready:async()=>true,send:async(...args)=>{out.push(args);return true;}});
 assert.deepEqual(Object.keys(result).sort(),['message','success']);assert.equal(result.success,true);
 assert.equal(out[0][0],'201012345678');assert.equal(out[0][1],'555444333222');assert.equal(out[0][2],'https://centerly-eg.com/portal?role=parent&teacher=tenant');assert.deepEqual(out[0][3],['ابن']);
 assert.ok(!JSON.stringify(result).includes('555444333222'));
 }finally{config.internalApiSecret=original;}
});
test('family login uses persistent phone/IP limits before password lookup',async()=>{
 const calls=[],db={rpc:async(name,args)=>{calls.push({name,args});return {data:false,error:null};},from:()=>{throw Error('no password work after rate limit');}};
 await assert.rejects(()=>loginFamily(db,'01012345678','child-password','https://centerly-eg.com','127.0.0.1'),e=>e.status===429);
 assert.equal(calls.length,2);assert.equal(calls[0].args.p_key,familyHash('phone:201012345678'));assert.ok(!JSON.stringify(calls).includes('01012345678'));
});
test('family authorization never accepts arbitrary child IDs or a student token',async()=>{
 const token='a'.repeat(43),calls=[],db={rpc:async(name)=>{calls.push(name);return {data:{students:[{id:'own',tenant_id:'tenant',name:'ابن'}]},error:null};}};
 await assert.rejects(()=>openFamilyAccount(db,'student-token','https://centerly-eg.com','other'),e=>e.status===401);
 await assert.rejects(()=>openFamilyAccount(db,token,'https://centerly-eg.com','other'),e=>e.status===403);
 assert.deepEqual(calls,['parent_family_directory']);
});
test('logout between directory and context reads expires the session instead of treating it as a removed child',async()=>{
 const calls=[],db={rpc:async(name)=>{calls.push(name);return {data:name==='parent_family_directory'?{students:[{id:'own',tenant_id:'tenant'}]}:null,error:null};}};
 await assert.rejects(()=>openFamilyAccount(db,'a'.repeat(43),'https://centerly-eg.com','own'),e=>e.status===401);
 assert.deepEqual(calls,['parent_family_directory','parent_family_context','parent_family_identity']);
});
test('a direct teacher login selects that teacher and refuses another teacher’s child',async()=>{
 for(const explicit of [undefined,'first']){
  let selected;const db={rpc:async(name,args)=>{
   if(name==='parent_family_directory')return {data:{students:[{id:'first',tenant_id:'one'},{id:'local',tenant_id:'two',presentation:{subdomain:'teacher'}}]},error:null};
   if(name==='parent_family_context')selected=args.p_student_id;
   return {data:null,error:null};
  }};
  await assert.rejects(()=>openFamilyAccount(db,'a'.repeat(43),'https://teacher.centerly-eg.com',explicit),e=>e.status===(explicit?403:401));
  assert.equal(selected,explicit?undefined:'local');
 }
});
test('a teacher hostname with no family membership never returns another teacher’s directory',async()=>{
 const db={rpc:async(name)=>{assert.equal(name,'parent_family_directory');return {data:{students:[{id:'other',tenant_id:'other',name:'Other child',presentation:{subdomain:'other'}}]},error:null};}};
 const result=await openFamilyAccount(db,'a'.repeat(43),'https://teacher.centerly-eg.com');
 assert.deepEqual(result.students,[]);assert.equal(result.selected_id,null);
});

test('general family account stays on the same origin when opening a linked Pro teacher',async()=>{
 const records=[{id:'one',tenant_id:'first',name:'Child one',presentation:{subdomain:'first'}},{id:'two',tenant_id:'second',name:'Child two',presentation:{subdomain:'second'}}];
 const calls=[];const db={rpc:async(name,args)=>{
  calls.push(name);
  if(name==='parent_family_directory')return {data:{students:records,expires_at:new Date(Date.now()+86400000).toISOString()},error:null};
  if(name==='parent_family_context')return {data:{id:args.p_student_id,tenant_id:records.find(s=>s.id===args.p_student_id).tenant_id,group_ids:[],platform:{subdomain:'second',is_active:true},bound_subdomain:'second'},error:null};
  if(name==='get_parent_portal_payload')return {data:{student:{id:'two',name:'Child two'},preferences:{show_announcements:false},summary:{total_sessions:0},materials:[],quizzes:[],sessions:[]},error:null};
  throw Error('Unexpected extra round trip '+name);
 },from:()=>{throw Error('General account must not create a cross-domain handoff');}};
 const result=await openFamilyAccount(db,'a'.repeat(43),'https://centerly-eg.com','two');
 assert.equal(result.destination,undefined);assert.equal(result.initial_data.student.id,'two');assert.equal(result.students.length,2);assert.equal(result.presentation.subdomain,'second');
 assert.deepEqual(calls,['parent_family_directory','parent_family_context','get_parent_portal_payload']);
});

test('a teacher-scoped general URL narrows authorized records and rejects another teacher’s child',async()=>{
 const records=[{id:'one',tenant_id:'first',name:'Child one'},{id:'two',tenant_id:'second',name:'Child two'}];
 const db={rpc:async(name,args)=>{
  if(name==='parent_family_directory')return {data:{students:records,expires_at:new Date(Date.now()+86400000).toISOString()},error:null};
  if(name==='parent_family_context')return {data:{id:args.p_student_id,tenant_id:'second',group_ids:[]},error:null};
  if(name==='get_parent_portal_payload')return {data:{student:{id:'two'},preferences:{show_announcements:false},summary:{},materials:[],quizzes:[],sessions:[]},error:null};
  throw Error('Unexpected RPC '+name);
 }};
 const result=await openFamilyAccount(db,'a'.repeat(43),'https://centerly-eg.com',undefined,'second');
 assert.deepEqual(result.students.map(s=>s.id),['two']);assert.equal(result.selected_id,'two');
 for(const [student,scope] of [['one','second'],[undefined,'unknown']])await assert.rejects(()=>openFamilyAccount(db,'a'.repeat(43),'https://centerly-eg.com',student,scope),e=>e.status===403);
});
test('family selectors are conditional and escape identities; they do not offer manual child linking',async()=>{
 const source=await readFile(new URL('../../web/src/parentFamily.js',import.meta.url),'utf8');
 const pure=source.slice(source.indexOf('export function familyGroups'),source.indexOf('function snapshot'));
 const {familyGroups,renderFamilySelectors}=new Function('esc',pure.replaceAll('export function','function')+';return {familyGroups,renderFamilySelectors};')(s=>String(s).replaceAll('<','&lt;').replaceAll('"','&quot;'));
 const one={id:'one',tenant_id:'teacher-1',name:'أحمد',teacher_name:'معلم ١'},second={id:'two',tenant_id:'teacher-2',name:'أحمد',teacher_name:'معلم ٢'},sibling={id:'three',tenant_id:'teacher-1',name:'منى <script>',teacher_name:'معلم ١'};
 assert.equal(familyGroups([one,second,sibling]).length,2);assert.equal(familyGroups([one,second,sibling])[0].records.length,2);
 assert.ok(!renderFamilySelectors([one],'one').includes('<select'));
 const teachers=renderFamilySelectors([one,second],'two');assert.ok(!teachers.includes('id="family-child"'));assert.ok(teachers.includes('id="family-teacher"'));
 const siblings=renderFamilySelectors([one,sibling],'one');assert.ok(siblings.includes('id="family-child"'));assert.ok(!siblings.includes('id="family-teacher"'));assert.ok(!siblings.includes('<script>'));
 const isolated=renderFamilySelectors([one,second,sibling],'two');assert.ok(isolated.includes('id="family-teacher"'));assert.ok(!isolated.includes('id="family-child"'));assert.ok(!isolated.includes('منى'));
 const atFirst=renderFamilySelectors([one,second,sibling],'one');assert.ok(atFirst.includes('id="family-child"'));assert.ok(atFirst.includes('منى'));assert.ok(!atFirst.includes('value="two" selected'));
 assert.ok(!source.includes('إضافة ابن'));
});


test('parent entry has a single login form with no family mode choice for one or multiple children',async()=>{
 const {renderParentPortalLogin}=await import('../../web/src/components/ParentPortalLoginView.js');
 for(const legacyFlag of [true,false]){
  const html=renderParentPortalLogin('',null,legacyFlag);
  assert.match(html,/دخول المتابعة/);assert.doesNotMatch(html,/عندي حساب للأسرة|كلمة مرور الأسرة|setParentFamilyMode/);
  assert.equal((html.match(/<form /g) || []).length,1);
 }
});
