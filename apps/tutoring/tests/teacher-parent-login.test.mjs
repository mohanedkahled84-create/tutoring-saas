import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import {config} from '../dist/shared/config/index.js';
import {loginFamily,parentLoginFingerprint,newParentPassword,openFamilyAccount} from '../dist/shared/utils/parentFamily.js';

test('same parent phone uses different teacher passwords; student PIN and legacy password cannot log in',async()=>{
 const old=config.internalApiSecret;config.internalApiSecret='test-teacher-parent-secret-0000000000000000';
 try{
  const phone='201012345678',records=[];
  for(const [tenant,password] of [['one','654321A'],['two','654321B']])records.push({id:tenant,tenant_id:tenant,phone,login_fingerprint:parentLoginFingerprint(phone,password),password_hash:await bcrypt.hash(password,4),credential_version:1});
  const sessions=[];
  const db={rpc:async()=>({data:true,error:null}),from(table){
   if(table==='parent_family_sessions')return {insert:async session=>{sessions.push(session);return {error:null};}};
   const filters={};return {select(){return this;},eq(k,v){filters[k]=v;return this;},not(){return this;},async maybeSingle(){return {data:records.find(r=>Object.entries(filters).every(([k,v])=>r[k]===v))||null,error:null};}};
  }};
  await loginFamily(db,'01012345678','٦٥٤٣٢١a','https://centerly-eg.com','test-ip');
  await loginFamily(db,'01012345678','654321B','https://centerly-eg.com','test-ip');
  assert.deepEqual(sessions.map(s=>s.family_id),['one','two']);assert.notEqual(sessions[0].token_hash,sessions[1].token_hash);
  for(const password of ['111111','555444333222','654321C'])await assert.rejects(()=>loginFamily(db,phone,password,'https://centerly-eg.com','test-ip'),e=>e.status===401);
  for(let i=0;i<100;i++)assert.match(newParentPassword(),/^\d{6}[A-Z]$/);
 }finally{config.internalApiSecret=old;}
});

test('a parent session renders only its teacher children and never adopts Pro branding or redirects',async()=>{
 const db={rpc:async(name,args)=>{
  if(name==='parent_family_directory')return {data:{tenant_id:'one',students:[{id:'child',tenant_id:'one'}],expires_at:new Date(Date.now()+60000).toISOString()},error:null};
  if(name==='parent_family_context')return {data:{id:args.p_student_id,tenant_id:'one',group_ids:[],platform:{subdomain:'pro',is_active:true},bound_subdomain:'pro'},error:null};
  if(name==='get_parent_portal_payload')return {data:{student:{id:'child'},summary:{},preferences:{show_announcements:false},sessions:[],quizzes:[],materials:[]},error:null};
  throw Error('Unexpected RPC '+name);
 }};
 const data=await openFamilyAccount(db,'a'.repeat(43),'https://centerly-eg.com');
 assert.equal(data.tenant_id,'one');assert.equal(data.presentation,null);assert.equal(data.destination,undefined);assert.deepEqual(data.students.map(s=>s.id),['child']);
 assert.equal(data.initial_data.student.tenant_id,'one');
});
