// Local homepage fixtures: visible feature choices, next control, keyboard and locale.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../apps/web');
(async()=>{for(const engine of ['chromium','webkit']){
 const browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROME_PATH}:{})});
 try{for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.hostname!=='tabs.test')return route.abort();
   if(u.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0"><div id="app"></div></body></html>'});
   if(/\.(mp4|webm)$/.test(u.pathname))return route.abort();
   const file=path.resolve(root,'.'+u.pathname);if(!file.startsWith(root+path.sep))return route.abort();try{return route.fulfill({contentType:file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'image/webp',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
  });
  await page.goto('https://tabs.test/fixture');
  for(const locale of ['ar','en']){
   await page.evaluate(async locale=>{window.cleanup?.();const {setLocale}=await import('/src/i18n/index.js');setLocale(locale);const {renderApprovedLandingView}=await import('/src/components/ApprovedLandingView.js');const {mountApprovedLandingView}=await import('/src/components/ApprovedLandingActions.js');document.getElementById('app').innerHTML=renderApprovedLandingView();window.cleanup=mountApprovedLandingView({},document.getElementById('centrly-real'));},locale);
   await page.locator('#real-features').scrollIntoViewIfNeeded();
   assert.equal(await page.locator('#feature-tabs-guide').isVisible(),true);
   assert.equal(await page.locator('[data-screen]').count(),5);
   for(const button of await page.locator('[data-screen]').all()){
    assert.equal(await button.isVisible(),true);const box=await button.boundingBox();assert.ok(box.height>=44);assert.ok(box.x>=-1&&box.x+box.width<=width+1,'All choices fit without hidden horizontal scrolling');
   }
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   const keys=['brand','student','media','manage','parent'];
   for(const key of keys){
    await page.locator('#real-next-feature').click();
    assert.equal(await page.locator('[data-screen][aria-selected=true]').getAttribute('data-screen'),key);
    assert.equal(await page.locator('#real-feature').getAttribute('aria-labelledby'),'real-tab-'+key);
    assert.equal(await page.locator('[data-screen][tabindex="0"]').count(),1);
    if(locale==='en')assert.doesNotMatch(await page.locator('.site-feature-copy').innerText(),/[ء-ي]/,'Feature copy stays English after changing sections');
   }
   await page.locator('#real-tab-parent').focus();await page.keyboard.press(locale==='ar'?'ArrowLeft':'ArrowRight');assert.equal(await page.locator('[aria-selected=true][data-screen]').getAttribute('data-screen'),'brand');
   await page.keyboard.press('End');assert.equal(await page.locator('[aria-selected=true][data-screen]').getAttribute('data-screen'),'manage');
   await page.keyboard.press('Home');assert.equal(await page.locator('[aria-selected=true][data-screen]').getAttribute('data-screen'),'parent');
   await page.locator('#real-tab-media').click();assert.equal(await page.locator('#media-views').isVisible(),true);
   if(engine==='chromium'&&width!==320)await page.locator('#real-features').screenshot({path:path.resolve(__dirname,`../../portal-preview/home-feature-tabs-${width}-${locale}.png`)});
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,width,allChoicesVisible:true,arabicEnglish:true,nextButton:true,keyboard:true,noOverflow:true}));await page.close();
 }}finally{await browser.close();}
}})().catch(error=>{console.error(error);process.exitCode=1;});
