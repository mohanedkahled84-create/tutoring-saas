import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MetaCloudService,
  FakeMetaPortalQueueRepository,
  FakeMetaCloudGateway,
} from "../dist/features/whatsapp-notifications/index.js";

test("DEV-META.1: normalizeForMeta correctly standardizes Egyptian and international phone numbers", () => {
  const repo = new FakeMetaPortalQueueRepository();
  const gateway = new FakeMetaCloudGateway();
  const service = new MetaCloudService(repo, gateway, 250);

  // Standard Egyptian mobile numbers
  assert.equal(service.normalizeForMeta("01012345678"), "201012345678");
  assert.equal(service.normalizeForMeta("01198765432"), "201198765432");
  assert.equal(service.normalizeForMeta("01234567890"), "201234567890");
  assert.equal(service.normalizeForMeta("01555555555"), "201555555555");

  // With spaces, hyphens, and +
  assert.equal(service.normalizeForMeta("+20 10 1234 5678"), "201012345678");
  assert.equal(service.normalizeForMeta("010-1234-5678"), "201012345678");

  // Arabic-Indic digits
  assert.equal(service.normalizeForMeta("٠١٠١٢٣٤٥٦٧٨"), "201012345678");

  // Empty or null
  assert.equal(service.normalizeForMeta(""), "");
  assert.equal(service.normalizeForMeta(null), "");
});

test("DEV-META.2: dispatchBatchPortalLinks sends immediately when within 250 quota", async () => {
  const repo = new FakeMetaPortalQueueRepository();
  const gateway = new FakeMetaCloudGateway();
  const service = new MetaCloudService(repo, gateway, 250);

  const students = [
    {
      student_id: "s-1",
      student_name: "أحمد علي",
      student_phone: "01011111111",
      parent_phone: "01022222222",
    },
    {
      student_id: "s-2",
      student_name: "سارة محمد",
      student_phone: "01133333333",
      parent_phone: "01144444444",
    },
  ];

  const result = await service.dispatchBatchPortalLinks({
    tenant_id: "tenant-a",
    teacher_name: "مستر أحمد",
    subject_name: "الفيزياء",
    students,
    pacingDelayMs: 0,
  });

  assert.equal(result.total_students, 2);
  assert.equal(result.total_messages, 4); // 2 students + 2 parents
  assert.equal(result.sent_today, 0);
  assert.equal(result.scheduled_today, 4);
  assert.equal(result.queued_tomorrow, 0);
  assert.equal(result.daily_limit, 250);
  assert.equal(result.remaining_today, 246);
  assert.equal(result.is_template_pending, false);

  // Give async worker tick to run
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(gateway.sentMessages.length, 4);
});

test("DEV-META.3: Multi-tenant FIFO quota keeps overflow eligible without promising tomorrow", async () => {
  const repo = new FakeMetaPortalQueueRepository();
  const gateway = new FakeMetaCloudGateway();
  // Set small limit of 5 messages for clear test verification
  const service = new MetaCloudService(repo, gateway, 5);

  const students = [
    { student_id: "s-1", student_name: "طالب 1", student_phone: "01000000001", parent_phone: "01000000002" },
    { student_id: "s-2", student_name: "طالب 2", student_phone: "01000000003", parent_phone: "01000000004" },
    { student_id: "s-3", student_name: "طالب 3", student_phone: "01000000005", parent_phone: "01000000006" },
  ]; // Total 6 messages (3 students * 2)

  const result = await service.dispatchBatchPortalLinks({
    tenant_id: "tenant-b",
    teacher_name: "مستر محمد",
    subject_name: "الكيمياء",
    students,
    pacingDelayMs: 0,
  });

  assert.equal(result.total_messages, 6);
  assert.equal(result.sent_today, 0);
  assert.equal(result.scheduled_today, 5); // Consumes remaining 5
  assert.equal(result.queued_tomorrow, 1); // waiting for rolling-window capacity
  assert.equal(result.remaining_today, 0);
  assert.ok(result.message.includes("جدولة"));
  assert.ok(!result.message.includes("للغد"));
  assert.ok(repo.items.every(item=>item.scheduled_date===new Date().toISOString().slice(0,10)));
});

test("DEV-META.4: Gracefully queues items when Meta templates are pending review", async () => {
  const repo = new FakeMetaPortalQueueRepository();
  const gateway = new FakeMetaCloudGateway();
  gateway.simulatePending = true; // Meta template is PENDING
  const service = new MetaCloudService(repo, gateway, 250);

  const students = [
    { student_id: "s-10", student_name: "كريم خالد", student_phone: "01099999999", parent_phone: "01088888888" },
  ];

  const result = await service.dispatchBatchPortalLinks({
    tenant_id: "tenant-c",
    teacher_name: "مستر طارق",
    subject_name: "الأحياء",
    students,
    pacingDelayMs: 0,
  });

  assert.equal(result.is_template_pending, true);
  assert.equal(result.sent_today, 0);
  assert.equal(result.queued_tomorrow, 2);
  assert.ok(result.message.includes("Pending") || result.message.includes("المراجعة"));
});

test('scheduled welcomes wait for approval and concurrent workers claim each message once',async()=>{
 const repo=new FakeMetaPortalQueueRepository(),gateway=new FakeMetaCloudGateway(),service=new MetaCloudService(repo,gateway,250);
 gateway.simulatePending=true;
 await service.dispatchBatchPortalLinks({tenant_id:'once-tenant',teacher_name:'معلم',subject_name:'مادة',students:[{student_id:'once-student',student_name:'طالب',student_phone:'01011111111',parent_phone:'01022222222'}],pacingDelayMs:0});
 await service.processScheduledQueue();assert.equal(gateway.sentMessages.length,0);
 gateway.simulatePending=false;
 await Promise.all([service.processScheduledQueue(),service.processScheduledQueue()]);assert.equal(gateway.sentMessages.length,2);
 const duplicate=await service.dispatchBatchPortalLinks({tenant_id:'once-tenant',teacher_name:'معلم',subject_name:'مادة',students:[{student_id:'once-student',student_name:'طالب',student_phone:'01011111111',parent_phone:'01022222222'}],pacingDelayMs:0});
 assert.equal(duplicate.total_messages,0);assert.equal(gateway.sentMessages.length,2);
});


test('pending parent template does not block approved student welcome', async () => {
 const repo=new FakeMetaPortalQueueRepository(), gateway=new FakeMetaCloudGateway();
 gateway.getTemplateStatuses=async()=>({centerly_student_access_v2:'APPROVED',centerly_parent_access_v2:'PENDING'});
 const service=new MetaCloudService(repo,gateway,250);
 const result=await service.dispatchBatchPortalLinks({tenant_id:'mixed',students:[{student_id:'s',student_name:'طالب',student_phone:'01011111111',parent_phone:'01022222222'}],pacingDelayMs:0});
 assert.equal(result.scheduled_today,1);assert.equal(result.queued_pending,1);assert.equal(result.is_template_pending,true);
 await new Promise(r=>setTimeout(r,20));assert.deepEqual(gateway.sentMessages.map(m=>m.templateName),['centerly_student_access_v2']);
});

test('approved direct-link templates serve Basic students and parents for both fresh and queued welcomes',async()=>{
 for(const queued of [false,true]){
  const repo=new FakeMetaPortalQueueRepository(),gateway=new FakeMetaCloudGateway(),service=new MetaCloudService(repo,gateway,250);
  repo.portalLinks={student:'https://centerly-eg.com/student',parent:'https://centerly-eg.com/parent',branded:false,subject:'Physics'};
  gateway.simulatePending=queued;
  await service.dispatchBatchPortalLinks({tenant_id:'teacher-a',students:[{student_id:'one',student_name:'Student',student_phone:'01011111111',parent_phone:'01022222222'}],pacingDelayMs:0});
  if(queued){assert.equal(gateway.sentMessages.length,0);gateway.simulatePending=false;await service.processScheduledQueue();}
  else await new Promise(resolve=>setTimeout(resolve,20));
  assert.deepEqual(gateway.sentMessages.map(m=>m.templateName),['centerly_student_access_v2','centerly_parent_access_v2']);
  assert.equal(gateway.sentMessages[0].parameters[3],repo.portalLinks.student);
  assert.equal(gateway.sentMessages[1].parameters[3],repo.portalLinks.parent);
 }
});

test('an existing parent welcome cannot disappear silently when a new student welcome is queued',async()=>{
 const repo=new FakeMetaPortalQueueRepository(),gateway=new FakeMetaCloudGateway(),service=new MetaCloudService(repo,gateway,250);
 await service.dispatchBatchPortalLinks({tenant_id:'teacher',students:[{student_id:'older-child',student_name:'Older child',parent_phone:'01022222222'}],pacingDelayMs:0});
 await new Promise(resolve=>setTimeout(resolve,20));
 const result=await service.dispatchBatchPortalLinks({tenant_id:'teacher',students:[{student_id:'new-child',student_name:'New child',student_phone:'01011111111',parent_phone:'01022222222'}],pacingDelayMs:0});
 assert.equal(result.total_messages,1);assert.equal(result.skipped_existing,1);
 assert.deepEqual(result.recipient_summary.student,{requested:1,queued:1,skipped_existing:0});
 assert.deepEqual(result.recipient_summary.parent,{requested:1,queued:0,skipped_existing:1});
 assert.match(result.message,/رسائل أولياء الأمور: 0/);assert.match(result.message,/إرسال سابق مسجّل/);assert.match(result.message,/لا يؤكد وصول/);
});

test('unused parent template does not delay student-only dispatch', async () => {
 const repo=new FakeMetaPortalQueueRepository(),gateway=new FakeMetaCloudGateway();
 gateway.getTemplateStatuses=async()=>({centerly_student_access_v2:'APPROVED',centerly_parent_access_v2:'PENDING'});
 const service=new MetaCloudService(repo,gateway,250);
 const result=await service.dispatchBatchPortalLinks({tenant_id:'student-only',students:[{student_id:'s',student_name:'طالب',student_phone:'01011111111'}],pacingDelayMs:0});
 assert.equal(result.is_template_pending,false);assert.equal(result.scheduled_today,1);
 await new Promise(r=>setTimeout(r,20));assert.equal(gateway.sentMessages.length,1);
});

test('uncertain sends and confirmed rejection stay distinct and are not retried',async()=>{
 for(const [outcome,marker] of [['unknown','PORTAL_OUTCOME_UNKNOWN'],['not_sent','PORTAL_NOT_SENT']]){
  const repo=new FakeMetaPortalQueueRepository(),gateway=new FakeMetaCloudGateway();let calls=0;
  gateway.sendTemplate=async()=>{calls++;return {success:false,outcome,error:'provider error'};};
  const service=new MetaCloudService(repo,gateway,250);
  await service.dispatchBatchPortalLinks({tenant_id:'t-'+outcome,students:[{student_id:'s',student_name:'طالب',student_phone:'01011111111'}],pacingDelayMs:0});
  await new Promise(r=>setTimeout(r,20));assert.equal(repo.items[0].status,'failed');assert.equal(repo.items[0].error_message,marker);
  await service.processScheduledQueue();assert.equal(calls,1);
 }
});


test('Pro welcome and queued Basic upgrades resolve the current teacher domain at send time',async()=>{
 const repo=new FakeMetaPortalQueueRepository(),gateway=new FakeMetaCloudGateway();
 const service=new MetaCloudService(repo,gateway,250);
 const today=new Date().toISOString().slice(0,10);
 await repo.enqueueItems([{id:'old-basic',tenant_id:'teacher-a',student_id:'student-a',recipient_type:'student',recipient_phone:'201012345678',template_name:'centerly',language_code:'en',parameters:['طالب','الفيزياء','معلم'],status:'queued',scheduled_date:today}]);
 repo.portalLinks={student:'https://shiko.centerly-eg.com/login',parent:'https://centerly-eg.com/parent',branded:true};
 gateway.getTemplateStatuses=async()=>({centerly:'APPROVED',centerly_student_access_v2:'PENDING',centerly_parent_access_v2:'APPROVED'});
 await service.processScheduledQueue();assert.equal(gateway.sentMessages.length,0,'Do not fall back to the fixed generic button while Pro template approval is pending');
 gateway.getTemplateStatuses=async()=>({centerly_student_access_v2:'APPROVED',centerly_parent_access_v2:'APPROVED'});
 repo.portalLinks.student='https://renamed.centerly-eg.com/login';
 await service.processScheduledQueue();
 assert.equal(gateway.sentMessages.length,1);assert.equal(gateway.sentMessages[0].templateName,'centerly_student_access_v2');
 assert.deepEqual(gateway.sentMessages[0].parameters,['طالب','الفيزياء','معلم','https://renamed.centerly-eg.com/login']);
 await service.dispatchBatchPortalLinks({tenant_id:'teacher-a',students:[{student_id:'new-pro',student_name:'طالب جديد',student_phone:'01112345678',parent_phone:'01212345678'}],pacingDelayMs:0});
 await new Promise(r=>setTimeout(r,40));
 assert.ok(gateway.sentMessages.some(m=>m.templateName==='centerly_parent_access_v2' && m.parameters[3]==='https://centerly-eg.com/parent'));
 assert.ok(gateway.sentMessages.every(m=>m.parameters.length===4));
});


test('welcome dispatch uses saved subject and refreshes placeholders in the queue before sending',async()=>{
 const repo=new FakeMetaPortalQueueRepository(),gateway=new FakeMetaCloudGateway(),service=new MetaCloudService(repo,gateway,250);
 repo.portalLinks.subject='english';
 await service.dispatchBatchPortalLinks({tenant_id:'own',subject_name:'المادة الدراسية',students:[{student_id:'new',student_name:'طالب',parent_phone:'01012345678'}],pacingDelayMs:0});
 await new Promise(r=>setTimeout(r,30));assert.equal(gateway.sentMessages[0].parameters[1],'english');
 await repo.enqueueItems([{id:'legacy-placeholder',tenant_id:'own',student_id:'old',recipient_type:'student',recipient_phone:'201112345678',template_name:'centerly',parameters:['طالب آخر','المادة الدراسية','المعلم'],scheduled_date:new Date().toISOString().slice(0,10),status:'queued'}]);
 repo.portalLinks.subject='English updated';await service.processScheduledQueue();
 assert.equal(gateway.sentMessages.at(-1).parameters[1],'English updated');
});

test('missing subject rejects a new dispatch before enqueue and does not block other queued teachers',async()=>{
 const repo=new FakeMetaPortalQueueRepository(),gateway=new FakeMetaCloudGateway(),service=new MetaCloudService(repo,gateway,250);
 const original=repo.getPortalMessageLinks.bind(repo);repo.getPortalMessageLinks=async tenant=>{if(tenant==='bad')throw Error('أضف اسم المادة');return original(tenant);};
 await assert.rejects(service.dispatchBatchPortalLinks({tenant_id:'bad',students:[{student_id:'new',student_name:'طالب',student_phone:'01012345678'}]}),/أضف اسم المادة/);assert.equal(repo.items.length,0);
 for(const tenant of ['bad','good'])await repo.enqueueItems([{id:tenant,tenant_id:tenant,student_id:tenant,recipient_type:'student',recipient_phone:'201012345678',template_name:'centerly',parameters:['طالب','المادة الدراسية','المعلم'],scheduled_date:new Date().toISOString().slice(0,10),status:'queued'}]);
 await service.processScheduledQueue();assert.equal(gateway.sentMessages.length,1);assert.equal(repo.items.find(i=>i.id==='bad').status,'queued');
});


test('batch and queued parent welcomes use the approved explanation and preserve student templates',async()=>{
 for(const status of ['APPROVED','PENDING','REJECTED','UNKNOWN']){
  const repo=new FakeMetaPortalQueueRepository(),gateway=new FakeMetaCloudGateway(),service=new MetaCloudService(repo,gateway,250);
  gateway.getTemplateStatuses=async()=>({centerly_student_access_v2:'APPROVED',centerly_parent_access_v2:'APPROVED',centerly_parent_access_v3:status});
  await service.dispatchBatchPortalLinks({tenant_id:'teacher',students:[{student_id:'fresh',student_name:'Student',student_phone:'01011111111',parent_phone:'01022222222'}],pacingDelayMs:0});
  await new Promise(r=>setTimeout(r,30));
  const expected=status==='APPROVED'?'centerly_parent_access_v3':'centerly_parent_access_v2';
  assert.deepEqual(gateway.sentMessages.map(m=>m.templateName),['centerly_student_access_v2',expected]);
  await repo.enqueueItems([{id:'queued-parent',tenant_id:'teacher',student_id:'queued',recipient_type:'parent',recipient_phone:'201033333333',template_name:'centerly_parent_access_v2',language_code:'ar',parameters:['Child','Physics','Teacher'],status:'queued',scheduled_date:new Date().toISOString().slice(0,10)}]);
  await service.processScheduledQueue();assert.equal(gateway.sentMessages.at(-1).templateName,expected);
  assert.equal(gateway.sentMessages.at(-1).parameters[3],repo.portalLinks.parent);
 }
});
