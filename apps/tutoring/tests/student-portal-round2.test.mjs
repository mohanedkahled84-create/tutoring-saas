import test from 'node:test';import assert from 'node:assert/strict';
import {gradeTone,homeworkArchived,updateVersion,unreadPortalUpdates} from '../../web/src/components/PortalCollections.js';
import {sendHomeworkFile,homeworkUploadExplanation,prepareHomeworkImage} from '../../web/src/utils/homeworkUploadClient.js';
test('result colors preserve zero; submitted homework is archived while rejected work stays actionable',()=>{
 assert.equal(gradeTone({score:0,max_score:20}),'needs-work');assert.equal(gradeTone({score:18,max_score:20}),'excellent');assert.equal(gradeTone({score:12,max_score:20}),'passed');assert.equal(gradeTone({score:null,max_score:20}),'neutral');
 for(const status of ['approved','pending','submitted'])assert.equal(homeworkArchived({submission_status:status}),true);
 for(const status of ['rejected','unsubmitted'])assert.equal(homeworkArchived({submission_status:status}),false);
});
test('viewed events stay hidden only for the same student, teacher and unchanged event version',()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');const records=new Map();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>records.get(key)}});
 try{const event={tab:'grades',row:{id:'q',title:'Test',score:10,max_score:20}},data={student:{id:'student',tenant_id:'teacher'}};records.set('centrly_updates_seen:student:teacher:student',JSON.stringify([updateVersion(event.tab,event.row)]));assert.equal(unreadPortalUpdates(data,[event]).length,0);assert.equal(unreadPortalUpdates({student:{id:'student',tenant_id:'other'}},[event]).length,1);assert.equal(unreadPortalUpdates(data,[{...event,row:{...event.row,score:11}}]).length,1);}finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage;}
});
test('uploads require a confirmed success response and never retry uncertain network/server outcomes',async()=>{
 for(const mode of ['success','timeout','network','server','invalid','blank']){
  let sends=0;const xhr={upload:{},open(){},setRequestHeader(){},send(){sends++;queueMicrotask(()=>{if(mode==='timeout')return this.ontimeout();if(mode==='network')return this.onerror();this.status=mode==='server'?500:mode==='invalid'?400:200;this.responseText=mode==='blank'?'':JSON.stringify(mode==='success'?{success:true,submission:{id:'saved'}}:{error:{code:'INVALID_FILE'}});this.onload();});}};
  const pending=sendHomeworkFile({url:'/fixture',body:{},size:100,xhrFactory:()=>xhr});
  if(mode==='success')assert.equal((await pending).submission.id,'saved');else await assert.rejects(pending,error=>mode==='invalid'?error.status===400:error.uncertain===true);
  assert.equal(sends,1);
 }
 assert.ok(homeworkUploadExplanation({status:413}).length>0);assert.ok(homeworkUploadExplanation({uncertain:true}).length>0);
 assert.equal(await prepareHomeworkImage({},()=>Promise.reject(Error('decode failed'))),null);
});
