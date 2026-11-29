import test from 'node:test';
import assert from 'node:assert/strict';
import {readTeacherParentCredential,parentCredentialHandler} from '../dist/features/students/parentCredential.js';
import {config} from '../dist/shared/config/index.js';
import {sealFamilyPassword} from '../dist/shared/utils/parentFamily.js';
import {renderStudentDetails} from '../../web/src/components/StudentsView.js';
test('explicit parent password read is bound to current student, tenant and canonical parent phone',async()=>{
 const previous=config.internalApiSecret;config.internalApiSecret='test-credential-reveal-secret-00000000000';
 try{
  const queries=[],db={from(table){const filters={};queries.push({table,filters});return {select(){return this;},eq(k,v){filters[k]=v;return this;},async maybeSingle(){return {error:null,data:table==='students'?{parent_phone:'01012345678'}:{password_cipher:sealFamilyPassword('654321A','201012345678','teacher-a')}};}};}};
  assert.deepEqual(await readTeacherParentCredential(db,'teacher-a','student-a'),{password:'654321A'});
  assert.deepEqual(queries,[{table:'students',filters:{id:'student-a',tenant_id:'teacher-a'}},{table:'parent_family_accounts',filters:{tenant_id:'teacher-a',phone:'201012345678'}}]);
 }finally{config.internalApiSecret=previous;}
});
test('unprovisioned parent password is explained without creating or resetting credentials',async()=>{
 const db={from(table){return {select(){return this;},eq(){return this;},maybeSingle:async()=>({error:null,data:table==='students'?{parent_phone:'01012345678'}:null})};}};
 const result=await readTeacherParentCredential(db,'teacher-a','student-a');assert.equal(result.password,null);assert.match(result.message,/لم تُنشأ بعد/);
 const foreign={from(){return {select(){return this;},eq(){return this;},maybeSingle:async()=>({data:null,error:null})};}};
 await assert.rejects(()=>readTeacherParentCredential(foreign,'teacher-a','foreign-student'),e=>e.status===404);
});
test('status refresh checks current membership without selecting or disclosing the parent secret',async()=>{
 const selected=[];
 const db={from(table){return {select(columns){selected.push([table,columns]);return this;},eq(){return this;},maybeSingle:async()=>({error:null,data:table==='students'?{parent_phone:'01012345678'}:{id:'parent-account'}})};}};
 const result=await readTeacherParentCredential(db,'teacher-a','student-a',false);
 assert.equal(result.exists,true);assert.equal(result.password,undefined);assert.ok(!JSON.stringify(selected).includes('password_cipher'));assert.match(result.message,/جاهزة/);
});
test('delegated assistants cannot reveal parent credentials even with an owner-shaped delegated user',async()=>{
 for(const user of [null,{tenant_id:'tenant',role:'assistant'},{tenant_id:'tenant',role:'owner',assistant_id:'assistant-id'}]){
  let status;const res={setHeader(){},status(n){status=n;return this;},json(){}};
  await parentCredentialHandler(()=>{throw Error('Must not query credentials');})({user,params:{id:'a'.repeat(36)}},res);assert.equal(status,403);
 }
});
test('details include separately masked parent credentials; delegated screens omit parent secret controls',()=>{
 const student={id:'student-a',name:'ابن',parent_phone:'01012345678',portal_password:'123456'};
 const html=renderStudentDetails(student,[],{});assert.match(html,/كلمة مرور ولي الأمر/);assert.match(html,/•••••••/);assert.ok(!html.includes('654321A'));
 assert.ok(!renderStudentDetails(student,[],{delegation:{permissions:{'students.send':true}}}).includes('parent-password'));
});
