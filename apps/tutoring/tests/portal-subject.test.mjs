import test from 'node:test';
import assert from 'node:assert/strict';
import {currentPortalSubject,portalSubject} from '../dist/shared/utils/portalSubject.js';
function fixture(platform,settings={},fail=false){const calls=[];return {calls,db:{from:table=>({select(){return this;},eq(key,value){calls.push([table,key,value]);return this;},async maybeSingle(){return {data:table==='tenant_platform_settings'?{subject_title:platform}:{settings},error:fail?new Error('unavailable'):null};}})}};}
test('message subject uses the saved platform subject and trims whitespace',async()=>{
 const f=fixture('  english  ');assert.equal(await currentPortalSubject(f.db,'own'),'english');assert.deepEqual(f.calls,[['tenant_platform_settings','tenant_id','own']]);
});
test('Basic workspaces use profile settings instead of a generic subject placeholder',async()=>{
 const f=fixture('المادة الدراسية',{subject:'English'});assert.equal(await currentPortalSubject(f.db,'own'),'English');assert.deepEqual(f.calls[1],['tenants','id','own']);
 for(const value of [null,'','   ','المادة الدراسية','المادة','subject'])assert.equal(portalSubject(value),null);
});
test('missing metadata or database failures stop sending instead of inventing a subject',async()=>{
 await assert.rejects(currentPortalSubject(fixture(null).db,'own'),/أضف اسم المادة/);
 await assert.rejects(currentPortalSubject(fixture('english',{},true).db,'own'),/تعذر قراءة اسم المادة/);
});
