import test from 'node:test';
import assert from 'node:assert/strict';
import {parentRecentUpdates} from '../dist/shared/utils/parentUpdates.js';
import {parentMonitorPayload} from '../dist/shared/utils/portalAccount.js';
import {parentPortalSnapshot,renderParentPortalView} from '../../web/src/components/ParentPortalView.js';
import {renderParentUpdates} from '../../web/src/components/ParentUpdates.js';
import {getLocale,setLocale} from '../../web/src/i18n/core.js';

const fixture=()=>({student:{id:'child',tenant_id:'teacher',name:'ابن التجربة'},quizzes:[{title:'نتيجة قديمة',score:8,max_score:10,date:'2026-11-10'},{title:'نتيجة جديدة',score:0,max_score:10,date:'2026-12-01',questions:'SECRET'},{title:'بلا نتيجة',score:null,date:'2026-12-04'}],materials:[{title:'مذكرة جديدة',type:'pdf',created_date:'2026-12-03',url:'SECRET',questions:'SECRET'},{title:'مذكرة قديمة',type:'pdf',created_date:'2026-11-01'},{title:'واجب جديد',type:'homework',created_date:'2026-12-02',submission_url:'SECRET'},{title:'واجب مجموعة سابقة',is_homework:true,is_current_assignment:false,created_date:'2026-12-09'},{title:'مسودة',type:'pdf',is_draft:true,created_date:'2026-12-09'},{title:'محذوفة',type:'pdf',is_archived:true,created_date:'2026-12-09'},{title:'فيديو',type:'video',created_date:'2026-12-10'},{title:'اختبار خاص',type:'online_quiz',created_date:'2026-12-10'}]});
test('parent updates are latest-per-section metadata for this child, including an actual zero grade',()=>{
 const source=fixture(),before=JSON.stringify(source),updates=parentRecentUpdates(source);
 assert.deepEqual(updates.map(row=>row.kind),['material','homework','grade']);
 assert.deepEqual(updates.map(row=>row.title),['مذكرة جديدة','واجب جديد','نتيجة جديدة']);
 assert.equal(updates[2].score,0);assert.equal(JSON.stringify(source),before);
 assert.ok(!JSON.stringify(updates).includes('SECRET'));
 const payload=parentMonitorPayload(source),cached=parentPortalSnapshot({...payload,updates:payload.updates.map(row=>({...row,url:'SECRET',questions:'SECRET'}))});
 assert.deepEqual(cached.updates,updates);assert.ok(!JSON.stringify(cached).includes('SECRET'));
});
test('missing and invalid dates are never replaced with a fabricated publication time',()=>{
 const updates=parentRecentUpdates({quizzes:[{score:0,title:'بلا تاريخ',date:'bad'}],materials:[{type:'pdf',title:'بلا تاريخ',created_date:'2026-02-31'}]});
 assert.ok(updates.every(row=>row.date===''));
 assert.deepEqual(parentRecentUpdates({quizzes:[{score:null}],materials:[]}),[]);
});
test('home keeps latest updates visible and links only to available parent details',()=>{
 const data=parentMonitorPayload(fixture()),html=renderParentPortalView(data);
 assert.match(html,/parent-updates-heading/);assert.match(html,/0 \/ 10/);
 assert.match(html,/switchParentPortalTab\('quizzes'\)/);assert.match(html,/switchParentPortalTab\('homework'\)/);
 assert.match(html,/متاحة في حساب الطالب/);assert.doesNotMatch(html,/SECRET/);
 assert.match(renderParentUpdates({}),/data-parent-updates-empty/);
 const locale=getLocale();try{setLocale('en');const en=renderParentUpdates(data);assert.match(en,/Latest updates/);assert.match(en,/View grades/);assert.match(en,/نتيجة جديدة/);}finally{setLocale(locale);}
});
