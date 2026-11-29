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

 for(const outcome of ['cancel','failed','success','replaced']){
  await page.evaluate(async outcome=>{
   const app=centrlyApp;app.students=[{id:'fixture-student',name:'Fixture Student',code:'1001'}];app.groups=[];app.currentRoute='students';app.saveCache=()=>{};app.loadRouteData=async()=>{};app.filterStudentsTable=()=>{};app.showToast=()=>{};
   window.__CENTRLY_DELEGATED_REQUEST__=async(endpoint,options)=>{if(options?.method==='DELETE'){if(outcome==='failed')throw Error('Fixture failure');await new Promise(resolve=>window.releaseDelete=resolve);return {success:true};}return {exists:true,deliveries:[]};};
   app.openStudentDetails('fixture-student');app.confirmDeleteStudent('fixture-student','Fixture Student');
  },outcome);
  await page.locator('#centrlyCustomModal .student-detail-dialog').waitFor();
  if(outcome==='cancel')await page.locator('#confirmModalCancelBtn').click();
  else{
   await page.locator('#confirmModalActionBtn').click();
   if(outcome!=='failed'){
    await page.waitForFunction(()=>typeof releaseDelete==='function');
    if(outcome==='replaced')await page.evaluate(()=>centrlyApp.showModal('Another dialog','<p id="replacement-dialog">Other details</p>',''));
    await page.evaluate(()=>releaseDelete());
   }
  }
  if(outcome==='success')await page.waitForFunction(()=>!document.getElementById('centrlyCustomModal'));
  else if(outcome==='replaced')await page.locator('#replacement-dialog').waitFor();
  else assert.equal(await page.locator('#centrlyCustomModal .student-detail-dialog').count(),1);
  assert.equal(await page.evaluate(()=>centrlyApp.students.some(s=>s.id==='fixture-student')),outcome==='cancel'||outcome==='failed');
  await page.evaluate(()=>centrlyApp.closeModal());
 }
 assert.deepEqual(errors,[]);results.push({engine,passed:true});
 }finally{await browser.close();}
}console.log(JSON.stringify(results));})().catch(e=>{console.error(e);process.exitCode=1;});
