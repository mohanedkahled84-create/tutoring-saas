// Real entry modules, isolated API fixtures; no accounts, logins or messages in production.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=path.resolve(__dirname,'..'),origin='https://centerly-eg.com',target='https://shiko.centerly-eg.com';
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png'};
(async()=>{
 const browser=await (process.env.MOBILE_ENGINE==='webkit'?webkit:chromium).launch({headless:true,...(process.env.MOBILE_ENGINE!=='webkit'&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try{
  for(const width of [390,1440]){
   const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage();let destinations=0,accountReads=0;const errors=[],basicPaints=[];
   await context.exposeBinding('recordBasicPaint',()=>basicPaints.push(true));
   await context.addInitScript(({origin,snapshot})=>{
    if(location.origin!==origin)return;
    localStorage.setItem('centrly_portal_token','fixture-upgrade');localStorage.setItem('centrly_portal_role','student');localStorage.setItem('centrly_portal_snapshot_v2:student',JSON.stringify(snapshot));
    new MutationObserver(()=>{if(document.querySelector('.bs') || document.querySelector('#student-portal-tabs'))window.recordBasicPaint();}).observe(document,{childList:true,subtree:true});
   },{origin,snapshot:{version:2,role:'student',session:createHash('sha256').update('student:fixture-upgrade').digest('hex'),savedAt:Date.now(),data:{student:{id:'fixture-student',tenant_id:'fixture-teacher',name:'Cached Basic'},features:{teaching_platform:false},summary:{total_sessions:0},sessions:[],quizzes:[],materials:[]}}});
   page.on('pageerror',e=>errors.push(e.message));
   await context.route('**/*',async route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/api/public/portal/destination'){
     destinations++;await new Promise(r=>setTimeout(r,150));
     return route.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':origin},body:JSON.stringify({origin:target,presentation:{subdomain:'shiko',display_title:'Teacher Pro'},ticket:'a'.repeat(43)})});
    }
    if(url.pathname==='/api/public/parent-portal'){accountReads++;throw Error('Must redirect before reading or rendering the Basic account');}
    if(url.origin===target && url.pathname==='/dashboard')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body><main id="verified-pro-destination">Verified Pro destination</main></body></html>'});
    if(url.origin!==origin)return route.abort();
    let publicPath=url.pathname.startsWith('/src/')?'/apps/web'+url.pathname:url.pathname;
    if(!path.extname(publicPath))publicPath='/index.html';
    const file=path.resolve(root,'.'+publicPath);if(!file.startsWith(root+path.sep))return route.abort();
    try{return route.fulfill({contentType:types[path.extname(file)] || 'application/octet-stream',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
   });
   await page.goto(origin+'/portal?role=student');await page.locator('#verified-pro-destination').waitFor();
   assert.equal(destinations,1);assert.equal(accountReads,0);assert.deepEqual(basicPaints,[]);assert.deepEqual(errors,[]);
   assert.equal(page.url(),target+'/dashboard#handoff='+'a'.repeat(43));
   console.log(JSON.stringify({width,freshBasicCacheCannotOverridePro:true,noBasicPaint:true,verifiedHandoff:true,errors}));
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
