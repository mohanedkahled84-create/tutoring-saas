const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');const root=path.resolve(__dirname,'../apps/web');
(async()=>{for(const engine of ['chromium','webkit']){const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROME_PATH}:{})});try{for(const width of [320,390,1280]){
 const page=await browser.newPage({viewport:{width,height:844}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname!=='loading.test')return route.abort();if(url.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:'<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body style="margin:0"><div id="app"></div></body></html>'});const file=path.resolve(root,'.'+url.pathname);if(!file.startsWith(root+path.sep))return route.abort();try{return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':'text/css',body:fs.readFileSync(file)});}catch{return route.abort();}});
 await page.goto('https://loading.test/fixture');await page.evaluate(async()=>{const {setLocale}=await import('/src/i18n/index.js');setLocale('en');});await page.addScriptTag({url:'/src/portalOpening.js'});
 await page.waitForFunction(()=>document.querySelector('.portal-opening')?.getAttribute('aria-label')==='Loading your learning space');
 assert.equal(await page.locator('.portal-opening').getAttribute('aria-busy'),'true');
 assert.equal(await page.locator('.brand-book').count(),3);
 assert.equal(await page.locator('.brand-cap path[fill="#F59E0B"]').count(),1);
 assert.equal(await page.locator('.brand-cap path[fill="#FFFFFF"]').count(),1);
 assert.equal(await page.locator('img,.po-line,.skeleton-box,.po-card').count(),0);
 assert.equal(await page.locator('.portal-opening').innerText(),'');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 // The animation remains decorative: content replaces it immediately, mid-drop.
 await page.evaluate(()=>{window.renderPortalOpening(document.getElementById('app'));document.getElementById('app').innerHTML='<main id="ready">Ready</main>';});
 assert.equal(await page.locator('#ready').innerText(),'Ready');
 await page.evaluate(()=>window.renderPortalOpening(document.getElementById('app')));
 if(engine==='chromium' && width===390){
  await page.evaluate(()=>document.querySelectorAll('.brand-stage *').forEach(el=>el.getAnimations().forEach(animation=>{animation.pause();animation.currentTime=850;})));
  assert.equal(await page.locator('.brand-book').first().evaluate(el=>getComputedStyle(el).opacity),'1');
  await page.screenshot({path:path.resolve(__dirname,'../../portal-preview/loading-books-mobile.png'),fullPage:true});
  await page.evaluate(()=>document.querySelectorAll('.brand-stage *').forEach(el=>el.getAnimations().forEach(animation=>animation.play())));
 }
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('.brand-cap')).opacity==='1');
 assert.equal(await page.locator('.brand-books').evaluate(el=>getComputedStyle(el).opacity),'0');
 if(engine==='chromium' && width===390)await page.screenshot({path:path.resolve(__dirname,'../../portal-preview/loading-cap-mobile.png'),fullPage:true});
 await page.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await page.locator('.brand-cap').evaluate(el=>getComputedStyle(el).animationName),'none');
 assert.equal(await page.locator('.brand-books').evaluate(el=>getComputedStyle(el).display),'none');
 await page.evaluate(async()=>{const {setLocale}=await import('/src/i18n/index.js');setLocale('ar');window.renderPortalOpening(document.getElementById('app'));});
 await page.waitForFunction(()=>document.querySelector('.portal-opening')?.getAttribute('dir')==='rtl');
 await page.evaluate(()=>window.showPortalOpeningFailure());
 await page.getByRole('button',{name:'إعادة المحاولة',exact:true}).waitFor();
 for(const locale of ['ar','en']){
  await page.evaluate(async locale=>{const {setLocale}=await import('/src/i18n/index.js');setLocale(locale);const {renderRouteSkeleton}=await import('/src/components/RouteSkeleton.js');document.getElementById('app').innerHTML='<div style="padding:16px">'+renderRouteSkeleton('groups',locale==='en')+'</div>';},locale);
  assert.equal(await page.locator('.route-skeleton').getAttribute('role'),'status');assert.equal(await page.locator('.route-skeleton .loading-heading,.route-skeleton .loading-symbol,.route-skeleton .loading-signal').count(),0);assert.equal(await page.locator('.route-skeleton').innerText(),'');assert.equal(await page.locator('.brand-cap,.brand-books').count(),0);assert.ok(await page.locator('.route-skeleton .skeleton-box').count()>0);assert.equal(await page.locator('.skeleton-box').first().evaluate(el=>getComputedStyle(el).animationName),'none');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1 || el.getBoundingClientRect().left < -1).map(el=>({tag:el.tagName,cls:el.className,width:el.getBoundingClientRect().width,left:el.getBoundingClientRect().left})).slice(0,8))));
  if(locale==='en')assert.doesNotMatch(await page.locator('.route-skeleton').innerText(),/[ء-ي]/);
 }
 assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,width,opening:true,routeLoading:true,arabicEnglish:true,reducedMotion:true,noOverflow:true}));await page.close();
 }}finally{await browser.close();}}})().catch(error=>{console.error(error);process.exitCode=1;});
