const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../apps/web');
(async()=>{for(const engine of ['chromium','webkit']){
 const browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try{for(const width of [320,390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900},isMobile:width<800,hasTouch:width<800});
  const page=await context.newPage(),errors=[],calls=[];page.on('pageerror',e=>errors.push(e.message));let holdLogin=false,releaseLogin;
  const origin='https://centerly-eg.com',familyToken='a'.repeat(43);
  await context.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.pathname.startsWith('/api/')){
    calls.push(url.pathname);let data={};
    if(url.pathname==='/api/public/portal/login'){if(holdLogin)await new Promise(resolve=>releaseLogin=resolve);const body=JSON.parse(req.postData());assert.equal(body.role,'student');data={success:true,token:'student-fixture-token',role:'student',student:{id:'basel',tenant_id:'omar'}};}
    if(url.pathname==='/api/public/portal/destination')data={origin,presentation:null};
    if(url.pathname==='/api/public/parent-portal')data={student:{id:'basel',tenant_id:'omar',name:'باسل الطالب الصحيح',student_code:'1008'},summary:{},materials:[],quizzes:[],sessions:[]};
    if(url.pathname==='/api/public/family/account')data={students:[],selected_id:null,expires_at:new Date(Date.now()+86400000).toISOString()};
    return route.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'},body:JSON.stringify(data)});
   }
   if(url.hostname!=='centerly-eg.com')return route.abort();
   if(url.pathname==='/seed')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body></body></html>'});
   if(url.pathname==='/portal')return route.fulfill({contentType:'text/html',body:'<!doctype html><html dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body><div id="app"></div><script>window.renderPortalOpening=el=>el.innerHTML="<p>جار التحميل</p>";</script><script type="module" src="/src/portalBootstrap.js"></script></body></html>'});
   const file=path.resolve(root,'.'+url.pathname);if(!file.startsWith(root+path.sep))return route.abort();
   try{return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'image/png',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
  });
  await page.goto(origin+'/seed');
  await page.evaluate(token=>{
   localStorage.setItem('centrly_family_token_v1',token);localStorage.setItem('centrly_portal_role','parent');localStorage.setItem('centrly_portal_entry_role','parent');
   localStorage.setItem('centrly_family_snapshot_v1',JSON.stringify({session:'old',data:{selected_id:'wrong-child'}}));
  },familyToken);
  await page.goto(origin+'/portal');await page.locator('.portal-entry-choice').waitFor();
  assert.equal(calls.length,0,'Generic WhatsApp URL must not restore a previous family account');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('[data-entry-role="student"]').click();await page.locator('#portalRole[value="student"]').waitFor({state:'attached'});
  assert.equal(await page.locator('#portalHeadingText').innerText(),'بوابة الطالب');
  assert(!calls.includes('/api/public/family/account'));
  await page.locator('#portalIdentifier').fill('1008');await page.locator('#portalPassword').fill('123456');await page.locator('#portalSubmitBtn').click();
  await page.waitForFunction(()=>localStorage.getItem('centrly_portal_token')==='student-fixture-token');
  assert.equal(await page.evaluate(()=>localStorage.getItem('centrly_family_token_v1')),null);
  assert.equal(await page.evaluate(()=>localStorage.getItem('centrly_family_snapshot_v1')),null);
  assert.equal(await page.evaluate(()=>localStorage.getItem('centrly_portal_role')),'student');
  await page.goto(origin+'/portal?role=parent');await page.locator('.parent-login').waitFor();
  await page.locator('a[href="/portal?role=student"]').click();await page.getByText('باسل الطالب الصحيح',{exact:false}).first().waitFor();
  assert.equal(await page.locator('.parent-login').count(),0);
  await page.evaluate(()=>{localStorage.clear();sessionStorage.clear();});
  await page.goto(origin+'/portal?role=student');await page.locator('#portalIdentifier').waitFor();
  await page.evaluate(()=>{const app=window.centrlyApp,handler=app.handlePortalLogin;app.handlePortalLogin=async function(...args){try{return await handler.apply(this,args);}finally{window.loginAttemptSettled=true;}};});
  await page.locator('#portalIdentifier').fill('1008');await page.locator('#portalPassword').fill('123456');holdLogin=true;
  await page.locator('#portalSubmitBtn').click();
  await page.locator('#portalTabParent').click();await page.locator('.parent-login').waitFor();
  assert(releaseLogin);releaseLogin();await page.waitForFunction(()=>window.loginAttemptSettled);
  assert.equal(await page.evaluate(()=>localStorage.getItem('centrly_portal_token')),null,'An old student login must not overwrite the newly chosen parent screen');
  assert(await page.locator('.parent-login').isVisible());
  assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,width,neutralLegacyEntry:true,explicitStudent:true,familySessionCleared:true,parentCanSwitchToStudent:true}));
  await context.close();
 }}finally{await browser.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
