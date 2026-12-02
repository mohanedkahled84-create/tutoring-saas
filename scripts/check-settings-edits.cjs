// Local fixtures only; no OTP requests, customer messages or production APIs.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=path.resolve(__dirname,'../apps/web');
(async()=>{
 for(const engine of ['chromium','webkit']){
  const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROME_PATH}:{})});
  try{for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());if(url.hostname!=='settings.test')return route.abort();
    if(url.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:'<html dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body style="margin:0"><div id="app"></div></body></html>'});
    const file=path.resolve(root,'.'+url.pathname);if(!file.startsWith(root+path.sep))return route.abort();
    try{return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':'text/css',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
   });
   await page.goto('https://settings.test/fixture');
   await page.evaluate(async()=>{
    window.__CENTRLY_ASSISTANT_RUNTIME__={};
    const {CentrlyApp}=await import('/src/app.js');const app=window.centrlyApp=new CentrlyApp();await app.ensureWorkspaceModules();
    app.user={id:'teacher',tenant_id:'teacher',role:'teacher',name:'Teacher',phone:'01012345678'};app.currentRoute='settings';
    window.calls=[];window.__CENTRLY_DELEGATED_REQUEST__=async url=>{calls.push(url);if(url==='/auth/phone/info')return {phone:'201012345678',verified:true};if(url==='/auth/me')return {user:app.user};return {settings:{}};};
    await app.loadRouteData('settings');app.renderApp(true);
   });
   assert.equal(await page.locator('[data-teacher-phone-verified]').count(),0,JSON.stringify(await page.evaluate(()=>({state:centrlyApp.settingsState,user:centrlyApp.user,errors:centrlyApp.routeErrors,calls,main:document.getElementById('mainContent')?.innerText?.slice(0,300)}))));
   assert.equal(await page.locator('[onclick="window.centrlyApp.openTeacherPhoneVerification()"]').count(),0);
   assert.equal(await page.evaluate(()=>centrlyApp.settingsState.phoneVerification.verified),true);
   await page.evaluate(()=>centrlyApp.loadRouteData('settings'));
   assert.equal(await page.locator('[data-teacher-phone-verified]').count(),0);
   assert.equal(await page.locator('[onclick="window.centrlyApp.openTeacherPhoneVerification()"]').count(),0);
   assert.equal(await page.evaluate(()=>centrlyApp.settingsState.phoneVerification.verified),true);
   await page.evaluate(()=>centrlyApp.openTeacherPhoneVerification());
   assert.equal(await page.locator('#teacher-phone-verification').count(),0);
   assert.ok(!(await page.evaluate(()=>calls)).some(url=>/challenge|request|verify$/.test(url)));
   await page.evaluate(()=>{centrlyApp.settingsState.phoneVerification.phone='201099999999';centrlyApp.renderApp(true);});
   assert.equal(await page.locator('[data-teacher-phone-verified]').count(),0);
   assert.equal(await page.locator('[onclick="window.centrlyApp.openTeacherPhoneVerification()"]').count(),1);
   await page.evaluate(()=>{centrlyApp.settingsState.phoneVerification={verified:true,phone:centrlyApp.user.phone,userId:'other-teacher'};centrlyApp.renderApp(true);});
   assert.equal(await page.locator('[data-teacher-phone-verified]').count(),0);
   await page.evaluate(async()=>{
    const {renderBasicStudentPortal}=await import('/src/components/BasicStudentPortalView.js');
    window.portalData={student:{name:'Fixture student',teacher_name:'Fixture teacher',student_code:'1'},preferences:{welcome_message:'أهلًا بطلابنا <img src=x onerror=alert(1)>\nWelcome!'},summary:{},sessions:[],quizzes:[],materials:[]};
    document.getElementById('app').innerHTML=renderBasicStudentPortal(portalData);
   });
   assert.equal(await page.locator('.bs-hero [data-portal-welcome]').count(),1);
   assert.equal(await page.locator('[data-portal-welcome] img').count(),0);
   assert.match(await page.locator('[data-portal-welcome]').innerText(),/أهلًا بطلابنا/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   await page.evaluate(async()=>{const {renderParentPortalView}=await import('/src/components/ParentPortalView.js');document.getElementById('app').innerHTML=renderParentPortalView(portalData);});
   assert.equal(await page.locator('#tab-content-profile [data-portal-welcome]').count(),1);
   assert.equal(await page.locator('.pp-nav [role=tab]').count(),5);
   assert.ok(await page.locator('#tab-content-dashboard').isVisible());
   if(width<700){const before=await page.locator('.pp-nav').boundingBox();await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));const after=await page.locator('.pp-nav').boundingBox();assert.equal(Math.round(before.y),Math.round(after.y));assert.ok(after.y+after.height<=844);}
   await page.locator('#tab-btn-attendance').click();assert.ok(await page.locator('#tab-content-attendance').isVisible());assert.ok(!(await page.locator('#tab-content-dashboard').isVisible()));
   await page.locator('#tab-btn-dashboard').click();
   if(engine==='chromium' && width===390)await page.screenshot({path:path.resolve(__dirname,'../../portal-preview/parent-r2-mobile.png'),fullPage:true});

   assert.equal(await page.locator('[data-portal-welcome]').count(),1);
   assert.equal(await page.locator('[data-portal-welcome] img').count(),0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,width,verifiedPhone:true,teacherIsolation:true,studentParentWelcome:true,noOverflow:true}));await page.close();
  }}finally{await browser.close();}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
