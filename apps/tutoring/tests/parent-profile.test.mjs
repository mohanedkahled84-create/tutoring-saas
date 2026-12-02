import test from 'node:test';
import assert from 'node:assert/strict';
import {loadParentProfile} from '../dist/shared/utils/parentProfile.js';
import {parentMonitorPayload} from '../dist/shared/utils/portalAccount.js';

test('parent profile reads only the selected child contact fields within the verified teacher',async()=>{
 const queries=[];
 const db={from(table){const query={table,filters:[]};queries.push(query);const chain={select(fields){query.fields=fields;return chain;},eq(key,value){query.filters.push([key,value]);return chain;},is(key,value){query.filters.push([key,value]);return chain;},abortSignal(){return chain;},async maybeSingle(){assert.ok(query.filters.some(([key,value])=>key==='tenant_id'&&value==='teacher-a'));assert.ok(query.filters.some(([key,value])=>(key==='id'||key==='student_id')&&value==='child-a'));return {data:table==='students'?{student_phone:'01012345678',password:'SECRET'}:{email:'child@example.test',challenge_id:'SECRET'}};}};return chain;}};
 const result=await loadParentProfile(db,'child-a','teacher-a');
 assert.deepEqual(result,{available:true,student_phone:'01012345678',email:'child@example.test'});
 assert.deepEqual(queries.map(q=>q.fields),['student_phone','email']);
 const payload=parentMonitorPayload({student:{id:'child-a'},profile:{...result,password:'SECRET',challenge_id:'SECRET'}});
 assert.deepEqual(payload.profile,result);assert.ok(!JSON.stringify(payload).includes('SECRET'));
});
test('profile read errors never become an invented missing email or expose partial records',async()=>{
 const db={from(){const chain={select(){return chain;},eq(){return chain;},is(){return chain;},abortSignal(){return chain;},maybeSingle(){return Promise.resolve({error:{message:'unavailable'},data:{email:'PRIVATE'}});}};return chain;}};
 assert.deepEqual(await loadParentProfile(db,'child','teacher'),{available:false});
 assert.deepEqual(await loadParentProfile({from(){throw Error('offline');}},'child','teacher'),{available:false});
});
