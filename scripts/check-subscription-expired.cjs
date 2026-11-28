const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium, webkit} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '../apps/web');
const version = fs.readFileSync(path.join(root,'src/app.js'),'utf8').match(/locale\.js\?v=([^'"]+)/)[1];
(async () => {
  for (const engine of ['chromium','webkit']) {
    const browser = await (engine === 'webkit' ? webkit : chromium).launch({headless:true,...(engine === 'chromium' && process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {})});
    try {
      for (const width of [320,390,768,1440]) {
        const context = await browser.newContext({viewport:{width,height:900},isMobile:width<800,hasTouch:width<800});
        const page = await context.newPage(), errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        await context.route('**/*',route=>{
          const url = new URL(route.request().url());
          if(url.hostname!=='renewal.test')return route.abort();
          if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html dir="rtl" lang="ar"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body style="padding:16px"><main id="app"></main></body></html>'});
          const file = path.resolve(root,'.'+url.pathname);
          if(!file.startsWith(root+path.sep))return route.abort();
          try{return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':'text/css',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
        });
        await page.goto('https://renewal.test/');
        await page.evaluate(async version=>{
          window.__CENTRLY_ASSISTANT_RUNTIME__=true;
          const {CentrlyApp}=await import('/src/app.js');
          window.app=window.centrlyApp=new CentrlyApp();
          app.user={role:'teacher',id:'fixture'};
          app.currentRoute='homework';
          app.commercialRouteBlocks={homework:'SUBSCRIPTION_EXPIRED'};
          app.routeErrors={homework:'انتهى الاشتراك؛ افتح صفحة الاشتراكات للتجديد'};
          app.navigate=route=>{window.lastRoute=route;};
          window.setLocale=(await import(`/src/utils/locale.js?v=${version}`)).setLocale;
          window.renderRenewal=locale=>{setLocale(locale);document.documentElement.dir=locale==='en'?'ltr':'rtl';document.getElementById('app').innerHTML=app.getContentHtml('homework');};
          renderRenewal('ar');
        },version);
        for(const locale of ['ar','en']) {
          await page.evaluate(locale=>renderRenewal(locale),locale);
          await page.locator('.renewal-primary').focus();
          await page.keyboard.press('Enter');
          assert.equal(await page.evaluate(()=>lastRoute),'billing');
          await page.locator('.renewal-action').nth(1).click();
          assert.equal(await page.evaluate(()=>lastRoute),'support');
          assert.equal(await page.locator('.subscription-renewal h1').count(),1);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
          for(const button of await page.locator('.renewal-action').all()){
            const box=await button.boundingBox();assert(box.height>=44);assert(box.x>=0 && box.x+box.width<=width+1);
          }
        }
        await page.evaluate(()=>{app.delegation={canNavigate:()=>true};renderRenewal('ar');});
        assert.equal(await page.locator('.renewal-action').count(),0);
        assert((await page.locator('.renewal-footnote').innerText()).includes('المدرس'));
        await page.evaluate(()=>{app.delegation=null;app.commercialRouteBlocks={};document.getElementById('app').innerHTML=app.getContentHtml('homework');});
        assert.equal(await page.locator('.subscription-renewal').count(),0);
        assert((await page.locator('#app').innerText()).includes('تعذر تحميل'));
        await page.evaluate(()=>{app.commercialRouteBlocks={homework:'SUBSCRIPTION_SUSPENDED'};document.getElementById('app').innerHTML=app.getContentHtml('homework');});
        assert.equal(await page.locator('.subscription-renewal').count(),0);
        await page.evaluate(()=>{app.commercialRouteBlocks={homework:'SUBSCRIPTION_EXPIRED'};renderRenewal('ar');});
        if(engine==='chromium' && [390,1440].includes(width))await page.screenshot({path:path.resolve(__dirname,`../../portal-preview/renewal-${width}.png`),fullPage:true});
        assert.deepEqual(errors,[]);
        console.log(JSON.stringify({engine,width,arabicEnglish:true,noOverflow:true,billingSupportNavigation:true,delegation:true,errorIsolation:true}));
        await context.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
