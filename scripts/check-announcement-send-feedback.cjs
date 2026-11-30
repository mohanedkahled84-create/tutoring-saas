// Browser fixtures only: verify every intermediate render during slow access checks.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../apps/web');
(async()=>{const results=[];for(const engine of ['chromium','webkit']){
 const browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROME_PATH}:{})});
 try{const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname!=='route.test')return route.abort();
  if(u.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:'<!doctype html><html dir="rtl"><head><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body><div id="app"></div></body></html>'});
  const file=path.resolve(root,'.'+u.pathname);if(!file.startsWith(root+path.sep))return route.abort();
  try{return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':'text/css',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
 });
 await page.goto('https://route.test/fixture');
 await page.evaluate(async()=>{window.__CENTRLY_ASSISTANT_RUNTIME__=true;const {CentrlyApp}=await import('/src/app.js');const app=window.centrlyApp=new CentrlyApp();await app.ensureWorkspaceModules();app.user={id:'teacher',tenant_id:'teacher',role:'teacher',name:'Fixture teacher'};app.currentRoute='video-lessons';app.materials=[{id:'cached',type:'video',title:'Cached lesson'}];app.groups=[{id:'g',name:'Group'}];app.students=[];app.renderApp(true);});

 await page.evaluate(async()=>{
  const app=centrlyApp;app.announcementsData={catalog:[{key:'class_cancelled',official_enabled:true,provider_status:'APPROVED',provider_category:'UTILITY'}]};
  app._announcement={id:'fixture-ann'};app.showToast=()=>{};
  const preview={preview_id:'preview',announcement:{id:'fixture-ann',type_key:'class_cancelled',revision:1},allowance:{remaining:0,unit_cost_egp:1},rows:[{phone:'201000000000',group_ids:['g'],group_names:['Group'],manual_body:'Fixture message',rendered_body:'Fixture message',recipient_role:'parent'}]};
  window.posts=0;window.__CENTRLY_DELEGATED_REQUEST__=async endpoint=>{if(endpoint.endsWith('/preview'))return preview;if(endpoint==='/announcements/fixture-ann')return {announcement:{...preview.announcement,status:'published',title:'Test',values:{},publish_on_portal:true,group_ids:['g'],recipient_roles:['student','parent']},deliveries:[{phone:'201000000001',status:'sent',attempts:1}],email_delivery:{sent:1}};posts++;await new Promise((resolve,reject)=>window.rejectSend=()=>reject(Error('Fixture send failure')));};
  await app.openAnnouncement('fixture-ann');
 });
 assert.equal(await page.locator('#annEmail').isChecked(),true);assert.equal(await page.locator('#annEmail').isDisabled(),true);assert.equal(await page.locator('#annPortal').isDisabled(),true);
 await page.locator('button[value="publish-platform"]').waitFor();
 await page.evaluate(async()=>{await centrlyApp.previewAnnouncement('fixture-ann');
 });
 assert.equal(await page.locator('[data-ann-group]').count(),0);
 assert.equal(await page.locator('[data-ann-recipient]:checked').count(),1);
 assert.equal(await page.locator('[data-ann-confirm-send]').first().isDisabled(),true);await page.locator('#annTopUp').waitFor();
 assert.equal(await page.evaluate(()=>posts),0);
 await page.evaluate(()=>{centrlyApp._announcementPreview.allowance.remaining=1;centrlyApp.updateAnnouncementTotal();});
 assert.equal(await page.locator('#annTopUp').isVisible(),false);
 await page.locator('[data-ann-confirm-send]').first().click();await page.locator('#annSendFeedback').waitFor();assert.equal(await page.evaluate(()=>posts),0);
 await page.locator('#annSendConfirmed').check();await page.locator('[data-ann-confirm-send]').first().click();
 assert.equal(await page.locator('[data-ann-confirm-send]').first().getAttribute('aria-busy'),'true');assert.equal(await page.evaluate(()=>posts),1);assert.equal(await page.locator('[data-ann-confirm-send]').nth(1).getAttribute('aria-busy'),null);
 await page.evaluate(()=>rejectSend());await page.getByText('Fixture send failure',{exact:true}).waitFor();
 assert.equal(await page.locator('[data-ann-confirm-send]').first().isEnabled(),true);
 await page.evaluate(async()=>{
  const app=centrlyApp;app.announcementsData={catalog:[{key:'class_cancelled',title:'Cancel a class',fields:[{key:'topic',label:'Class name',type:'text'},{key:'cancelled_time',label:'Cancelled class time',type:'datetime'}]}]};
  const seed={source_event_id:'source',source_values:{topic:'Historic class',cancelled_time:'2026-12-04T16:00:00'},values:{topic:'Historic class',cancelled_time:'2026-12-04T16:00:00'},type_key:'class_cancelled',title:'Class alert',group_ids:['g'],recipient_roles:['parent'],publish_on_portal:true};
  window.sourcePosts=[];window.__CENTRLY_DELEGATED_REQUEST__=async(url,options)=>{sourcePosts.push(options.body);throw Object.assign(Error('SOURCE_VALUES_CHANGED'),{code:'SOURCE_VALUES_CHANGED'});};
  await app.openAnnouncement(null,seed);
 });
 await page.locator('#announcementForm button[value="draft"]').click();
 await page.locator('[data-ann-form-error]').waitFor();
 assert.equal(await page.evaluate(()=>sourcePosts[0].values.cancelled_time),'2026-12-04T16:00:00');
 assert.equal(await page.locator('[data-ann-form-error] a').count(),2);
 assert.equal(await page.locator('[data-ann-field="cancelled_time"]').getAttribute('aria-invalid'),'true');
 assert.match(await page.locator('[data-ann-form-error]').innerText(),/الحصة أو المحتوى/);
 assert.equal(await page.locator('button[value="draft"]').isEnabled(),true);
 assert.deepEqual(errors,[]);results.push({engine,passed:true});
 }finally{await browser.close();}
}console.log(JSON.stringify(results));})().catch(e=>{console.error(e);process.exitCode=1;});
