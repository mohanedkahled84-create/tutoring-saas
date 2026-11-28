import {test} from 'node:test';
import assert from 'node:assert/strict';
import {StudentsService,FakeStudentsRepository} from '../dist/features/students/index.js';
import {portalLoginTenant} from '../dist/shared/utils/portalDestination.js';
import {SupabaseStudentsRepository} from '../dist/features/students/repository.js';

test('scoped database lookup never falls back to the global login RPC',async()=>{
 const filters=[];
 const query={select(){return this;},or(){return this;},eq(key,value){filters.push([key,value]);return this;},async limit(){return {data:[],error:null};}};
 const db={from:table=>{assert.equal(table,'students');return query;},rpc:()=>{throw new Error('Global lookup must not run');}};
 const repo=new SupabaseStudentsRepository(db,db);
 assert.equal(await repo.findByIdentifier('1001','123456','teacher-b'),null);
 assert.deepEqual(filters,[['tenant_id','teacher-b'],['portal_password','123456']]);
});

test('global repeated credentials are rejected instead of picking the first teacher',async()=>{
 const repo=new FakeStudentsRepository(),service=new StudentsService(repo);
 for(const tenant of ['teacher-a','teacher-b'])await repo.create(tenant,{code:'1001',student_code:'1001',portal_password:'123456',student_phone:'01012345678',parent_phone:'01112345678'});
 for(const identifier of ['1001','01012345678'])await assert.rejects(()=>service.authenticatePortalUser({identifier,password:'123456',role:'student'}),/AMBIGUOUS_CREDENTIALS/);
 assert.equal((await service.authenticatePortalUser({identifier:'1001',password:'123456',role:'student'},'teacher-b')).student.tenant_id,'teacher-b');
});

test('role-scoped lookup excludes the opposite phone field and normalizes country prefixes',async()=>{
 const repo=new FakeStudentsRepository(),service=new StudentsService(repo);
 await repo.create('teacher-a',{code:'1001',student_code:'1001',portal_password:'123456',student_phone:'01012345678',parent_phone:'01112345678'});
 for(const identifier of ['+201012345678','00201012345678','٠١٠١٢٣٤٥٦٧٨'])assert.equal((await service.authenticatePortalUser({identifier,password:'123456',role:'student'})).role,'student');
 await assert.rejects(()=>service.authenticatePortalUser({identifier:'01112345678',password:'123456',role:'student'}),/INVALID_CREDENTIALS/);
 await assert.rejects(()=>service.authenticatePortalUser({identifier:'01012345678',password:'123456',role:'parent'}),/INVALID_CREDENTIALS/);
 assert.equal((await service.authenticatePortalUser({identifier:'+201012345678',password:'123456'})).role,'student');
 await repo.create('teacher-b',{code:'2002',student_code:'2002',portal_password:'654321',student_phone:'+14155550123'});
 assert.equal((await service.authenticatePortalUser({identifier:'0014155550123',password:'654321',role:'student'})).student.code,'2002');
});

test('database duplicate detection cannot hide another teacher behind two siblings',async()=>{
 let calls=0;
 const db={from:()=>({select(){return this;},or(){return this;},eq(){return this;},neq(key,value){assert.equal(key,'tenant_id');assert.equal(value,'teacher-a');return this;},async limit(n){calls++;return {data:n===2?[{id:'one',tenant_id:'teacher-a',parent_phone:'01012345678'},{id:'two',tenant_id:'teacher-a',parent_phone:'01012345678'}]:[{id:'foreign',tenant_id:'teacher-b'}],error:null};}})};
 await assert.rejects(()=>new SupabaseStudentsRepository(db,db).findByIdentifier('01012345678','123456',undefined,'parent'),/AMBIGUOUS_CREDENTIALS/);assert.equal(calls,2);
});

test('database failures remain unavailable and quoted identifiers cannot inject OR operators',async()=>{
 let filter;
 const db={from:()=>({select(){return this;},or(value){filter=value;return this;},eq(){return this;},async limit(){return {data:null,error:{code:'fixture'}};}})};
 await assert.rejects(()=>new SupabaseStudentsRepository(db,db).findByIdentifier('x,student_phone.neq.""','123456'),/PORTAL_LOGIN_UNAVAILABLE/);
 assert.ok(filter.includes('code.eq."x,student_phone.neq.\\"\\""'));
});

test('branded login resolves an active verified teacher domain and rejects stale bindings',async()=>{
 const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{tenant_id:'teacher-b'}})})})}),rpc:async()=>({data:{platform:{subdomain:'teacher-b',is_active:true},bound_subdomain:'teacher-b'}})};
 assert.equal(await portalLoginTenant(db,'https://teacher-b.centerly-eg.com'),'teacher-b');
 await assert.rejects(()=>portalLoginTenant(db,'https://teacher-a.centerly-eg.com'),/INVALID_CREDENTIALS/);
 assert.equal(await portalLoginTenant(db,'https://centerly-eg.com'),undefined);
});

test('a general teacher-specific link narrows password login and cannot override a branded domain',async()=>{
 const first='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
 const db={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:{tenant_id:first}})})})}),rpc:async()=>({data:{platform:{subdomain:'teacher',is_active:true},bound_subdomain:'teacher'}})};
 assert.equal(await portalLoginTenant(db,'https://centerly-eg.com',first),first);
 assert.equal(await portalLoginTenant(db,'https://teacher.centerly-eg.com',first),first);
 await assert.rejects(()=>portalLoginTenant(db,'https://teacher.centerly-eg.com',other),/INVALID_CREDENTIALS/);
 await assert.rejects(()=>portalLoginTenant(db,'https://centerly-eg.com','invalid-id'),/INVALID_CREDENTIALS/);
});
test('repeated student codes and passwords remain scoped to the selected teacher',async()=>{
 const repo=new FakeStudentsRepository(),service=new StudentsService(repo);
 for(const tenant of ['teacher-a','teacher-b'])await repo.create(tenant,{name:tenant,code:'1001',student_code:'1001',portal_password:'123456'});
 const result=await service.authenticatePortalUser({identifier:'1001',password:'123456',role:'student'},'teacher-b');
 assert.equal(result.student.name,'teacher-b');
 await assert.rejects(()=>service.authenticatePortalUser({identifier:'1001',password:'wrong',role:'student'},'teacher-b'),/INVALID_CREDENTIALS/);
 await assert.rejects(()=>service.authenticatePortalUser({identifier:'1001',password:'123456',role:'student'},'teacher-c'),/INVALID_CREDENTIALS/);
});
