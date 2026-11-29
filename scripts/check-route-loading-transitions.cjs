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
 for(const route of ['video-lessons','platform-builder','students','materials','billing','dashboard','homework','quizzes','sessions','reports','calendar','settings']){
  assert.equal(await page.evaluate(route=>{const app=centrlyApp;app.routeLoadingState[route]=true;const html=app.getContentHtml(route);app.routeLoadingState[route]=false;return html.includes('class="route-skeleton"')&&!html.includes('plan-feature-preview');},route),true);
 }
 // Exercise settled routes as well: all consumers of the shared loading flag.
 for(const route of ['groups','students','teacher-dashboard']){
  const html=await page.evaluate(route=>{const app=centrlyApp;app.currentRoute=route;app.routeLoadingState[route]=false;app.dataLoadedState[route]=true;return app.getContentHtml(route);},route);
  assert.ok(html.length>0);assert.ok(!html.includes('class="route-skeleton"'));
 }
 for(const populated of [false,true]){
  await page.evaluate(populated=>{const app=centrlyApp;app.currentRoute='groups';app.groups=[];app.students=[];window.__CENTRLY_DELEGATED_REQUEST__=async endpoint=>endpoint==='/groups'?(populated?[{id:'g',name:'Loaded group',price:100}]:[]):[];},populated);
  await page.evaluate(()=>centrlyApp.loadRouteData('groups'));
  assert.equal(await page.locator('#mainContent .route-skeleton').count(),0);
  assert.equal(await page.evaluate(()=>centrlyApp.routeLoadingState.groups),false);
  if(populated)assert.ok((await page.locator('#mainContent').innerText()).includes('Loaded group'));
 }
 for(const route of ['video-lessons','platform-builder'])for(const mode of ['blocked','allowed','offline']){
  await page.evaluate(({route,mode})=>{const app=centrlyApp;app.currentRoute=route;app.commercialRouteBlocks={[route]:'PLAN_FEATURE_REQUIRED'};app.routeErrors={};window.releases=[];window.frames=[];
   const render=app.renderMainContent.bind(app);app.renderMainContent=function(){render();frames.push(document.getElementById('mainContent').innerHTML);};
   window.__CENTRLY_DELEGATED_REQUEST__=async endpoint=>{await new Promise(resolve=>releases.push(resolve));if(mode!=='allowed')throw Object.assign(Error('Fixture access response'),{status:mode==='blocked'?402:503,data:{error:{code:mode==='blocked'?'PLAN_FEATURE_REQUIRED':'UNAVAILABLE'}}});return endpoint.startsWith('/materials')?[]:endpoint==='/platform/settings'?{settings:null}:[];};
   window.flight=app.loadRouteData(route);
  },{route,mode});
  await page.locator('#mainContent .route-skeleton').waitFor();
  await page.waitForFunction(()=>releases.length>=3);
  assert.equal(await page.evaluate(()=>frames.every(html=>html.includes('class="route-skeleton"'))),true);
  await page.evaluate(async()=>{for(const resolve of releases)resolve();await flight;});
  assert.equal(await page.locator('#mainContent .route-skeleton').count(),0);
  assert.equal(await page.locator('#mainContent .plan-feature-preview').count(),mode==='blocked'?1:0);
  assert.equal(await page.evaluate(()=>frames.slice(0,-1).every(html=>html.includes('class="route-skeleton"'))),true);
  await page.evaluate(()=>{centrlyApp.renderMainContent=Object.getPrototypeOf(centrlyApp).renderMainContent.bind(centrlyApp);});
 }
 assert.deepEqual(errors,[]);results.push({engine,passed:true});
 }finally{await browser.close();}
}console.log(JSON.stringify(results));})().catch(e=>{console.error(e);process.exitCode=1;});
