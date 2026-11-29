// Isolated mobile portal fixtures: read states, account boundaries and email controls.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const root=path.resolve(__dirname,'../apps/web');
(async()=>{const results=[];for(const engine of ['chromium','webkit']){
 const browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROME_PATH}:{})});
 try{for(const width of [320,390]){const page=await browser.newPage({viewport:{width,height:844}}),errors=[];let verified=false;page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',route=>{const u=new URL(route.request().url());
  if(u.pathname==='/api/public/student-email/status')return route.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'https://portal.test'},body:JSON.stringify({verified,email:verified?'student@example.com':null,enabled:verified})});
  if(u.hostname!=='portal.test')return route.abort();if(u.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:'<!doctype html><html dir="rtl"><meta name="viewport" content="width=device-width,initial-scale=1"><head><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body><div id="app"></div></body></html>'});
  const file=path.resolve(root,'.'+u.pathname);if(!file.startsWith(root+path.sep))return route.abort();try{return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':'text/css',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
 });
 await page.goto('https://portal.test/fixture');await page.evaluate(async()=>{
  localStorage.setItem('centrly_portal_token','fixture-session');const basic=await import('/src/components/BasicStudentPortalView.js'),parent=await import('/src/components/ParentPortalView.js'),home=await import('/src/components/PortalHomeSummary.js');
  window.fixture={student:{id:'child',tenant_id:'teacher',name:'Fixture child'},summary:{},announcements:[{id:'notice-1',title:'New announcement',body:'Teacher announcement details',published_at:'2026-11-29T10:00:00Z'}],materials:[],quizzes:[],sessions:[]};
  window.paint=role=>{document.getElementById('app').innerHTML=role==='basic'?basic.renderBasicStudentPortal(fixture):role==='parent'?parent.renderParentPortalView(fixture):home.renderPortalHomeSummary(fixture);};paint('basic');
 });
 await page.locator('#basic-tool-email[data-needs-attention]').waitFor();
 for(const role of ['basic','parent','pro']){
  await page.evaluate(role=>{fixture.announcements=fixture.announcements.slice(0,1);localStorage.removeItem('centrly_notice_seen:'+(role==='parent'?'parent':'student')+':teacher:child');paint(role);},role);
  await page.locator('portal-notifications .pn-banner').waitFor();assert.equal(await page.locator('[data-notice-count]').first().innerText(),'1');
  await page.locator('[data-notice-scope]').first().click();await page.locator('portal-notifications dialog[open]').waitFor();if(engine==='chromium' && width===390 && role==='parent')await page.screenshot({path:path.join(root,'../../..','portal-preview','edits6-parent-dialog.png')});assert.equal(await page.locator('[data-notice-count]').first().isVisible(),false);
  assert.equal(await page.locator('body').evaluate(el=>el.scrollWidth<=innerWidth),true);
  await page.locator('portal-notifications dialog button').click();await page.evaluate(role=>paint(role),role);
  assert.equal(await page.locator('[data-notice-count]').first().isVisible(),false);assert.equal(await page.locator('portal-notifications .pn-banner').count(),1);
  await page.evaluate(role=>{fixture.announcements.push({id:'new-'+role,title:'Another announcement',body:'New details'});paint(role);},role);assert.equal(await page.locator('[data-notice-count]').first().innerText(),'1');
 }
 await page.evaluate(()=>{fixture.student.tenant_id='another-teacher';paint('basic');});assert.ok(Number(await page.locator('[data-notice-count]').first().innerText())>0);
 verified=true;await page.evaluate(()=>paint('basic'));await page.waitForFunction(()=>document.querySelector('student-email-settings')?.data?.verified===true);
 assert.equal(await page.locator('#basic-tool-email').getAttribute('data-needs-attention'),null);
 await page.locator('#basic-tool-email').click();assert.equal(await page.locator('[data-email-form]').isVisible(),false);await page.getByRole('button',{name:'تغيير البريد',exact:true}).click();assert.equal(await page.locator('[data-email-form]').isVisible(),true);
 assert.deepEqual(errors,[]);results.push({engine,width,passed:true});await page.close();
 }}finally{await browser.close();}
}console.log(JSON.stringify(results));})().catch(e=>{console.error(e);process.exitCode=1;});
