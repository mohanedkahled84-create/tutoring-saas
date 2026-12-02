// Two same-origin browser tabs with real application renderers and isolated local data.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../apps/web');
async function boot(page,locale){await page.evaluate(async locale=>{
 window.__CENTRLY_ASSISTANT_RUNTIME__=true;
 const api=await import('/src/i18n/index.js');if(locale)api.setLocale(locale);window.localeApi=api;
 const {CentrlyApp}=await import('/src/app.js');const app=window.centrlyApp=new CentrlyApp();await app.ensureWorkspaceModules();
 app.user={id:'teacher',tenant_id:'teacher',role:'teacher',name:'اسم المدرس للتجربة'};app.groups=[{id:'g',name:'مجموعة تجربة',students:[]}];app.students=[];app.currentRoute='students';app.dataLoadedState.students=true;app.renderApp(true);
},locale);}
async function assertLocale(page,expected){const state=await page.evaluate(()=>({locale:localeApi.getLocale(),lang:document.documentElement.lang,dir:document.documentElement.dir,active:document.querySelector('.locale-button .is-active')?.textContent,main:document.getElementById('mainContent')?.innerText.slice(0,240)}));assert.equal(state.locale,expected,JSON.stringify(state));assert.equal(state.lang,expected);assert.equal(state.dir,expected==='ar'?'rtl':'ltr');assert.equal(state.active,expected==='ar'?'عربي':'EN');if(expected==='ar')assert.doesNotMatch(state.main,/Classes and assistant|Class archive/);else assert.match(state.main,/Classes and assistant/);}
(async()=>{for(const engine of ['chromium','webkit']){
 const browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROME_PATH}:{})});
 try{for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844}}),errors=[];
  await context.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname!=='locale.test')return route.abort();
   if(u.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body><div id="app"></div></body></html>'});
   const file=path.resolve(root,'.'+u.pathname);if(!file.startsWith(root+path.sep))return route.abort();try{return route.fulfill({contentType:file.endsWith('.js')?'text/javascript':'text/css',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
  });
  const first=await context.newPage(),second=await context.newPage();for(const page of [first,second])page.on('pageerror',e=>errors.push(e.message));
  await first.goto('https://locale.test/fixture');await boot(first,'ar');
  await second.goto('https://locale.test/fixture');await boot(second,'en');
  // This partial render reproduced an Arabic shell with English content before the fix.
  await first.evaluate(()=>{centrlyApp.currentRoute='sessions';centrlyApp.dataLoadedState.sessions=true;centrlyApp.renderApp();});await assertLocale(first,'ar');
  await first.reload();await boot(first);await first.evaluate(()=>{centrlyApp.currentRoute='sessions';centrlyApp.renderApp();});await assertLocale(first,'ar');
  await first.locator('[data-centrly-language="en"]').dispatchEvent('click');await assertLocale(first,'en');
  await second.evaluate(()=>{localeApi.setLocale('ar');centrlyApp.renderApp(true);});
  await first.evaluate(()=>{window.resolveLate=null;window.late=new Promise(resolve=>resolveLate=resolve).then(()=>centrlyApp.renderMainContent());});
  await first.locator('[data-centrly-language="ar"]').dispatchEvent('click');await first.evaluate(async()=>{resolveLate();await late;});await assertLocale(first,'ar');
  await second.evaluate(()=>{localeApi.setLocale('en');centrlyApp.renderApp(true);});
  for(const route of ['groups','materials','students','sessions'])await first.evaluate(route=>{centrlyApp.currentRoute=route;centrlyApp.dataLoadedState[route]=true;centrlyApp.renderApp();},route);
  await assertLocale(first,'ar');
  assert.ok((await first.locator('body').innerText()).includes('اسم المدرس للتجربة'),'Customer names stay unchanged');
  assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,width,twoTabs:true,refresh:true,explicitSwitch:true,lateResponse:true,routeNavigation:true,customerDataPreserved:true}));await context.close();
 }}finally{await browser.close();}
}})().catch(error=>{console.error(error);process.exitCode=1;});
