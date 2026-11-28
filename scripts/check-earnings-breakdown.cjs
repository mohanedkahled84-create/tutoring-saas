const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=path.resolve(__dirname,'../apps/web');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 try{for(const width of [375,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',route=>{
   const u=new URL(route.request().url());if(u.hostname!=='earnings.test')return route.abort();
   if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ar" dir="rtl"><head><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body style="padding:16px"><main id="app"></main></body></html>'});
   const file=path.resolve(root,'.'+u.pathname);if(!file.startsWith(root+path.sep))return route.abort();
   try{return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':'text/css',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
  });
  await page.goto('https://earnings.test/');
  await page.evaluate(async()=>{
   const {renderTeacherDashboard}=await import('/src/components/TeacherDashboard.js');
   window.fixture={stats:{totalStudents:2},groups:[{id:'g',name:'مجموعة الأحد والأربعاء',price:300,studentCount:2,sessions_per_week:2,billing_model:'percentage',center_cut_percentage:20}],assistants:[{name:'مساعد المجموعة',salary_model:'per_session',salary:250,payroll:{month:11,year:2026,basis:'scheduled_sessions',units:8,amount:2000,available:true,sessions:[{session_date:'2026-11-01',group_name:'الأحد والأربعاء'},{session_date:'2026-11-04',group_name:'الأحد والأربعاء'}]}}],actualEarnings:{month:11,year:2026}};
   window.draw=(hidden=false)=>document.getElementById('app').innerHTML=renderTeacherDashboard(window.fixture,{name:'المعلم'},{hideNumbers:hidden});window.draw();
  });
  const details=page.locator('.earnings-estimate'),summary=page.locator('.earnings-summary');
  assert.equal(await details.getAttribute('open'),null);await summary.focus();await page.keyboard.press('Enter');
  assert.equal(await details.getAttribute('open'),'');assert.ok((await page.locator('.earnings-breakdown').innerText()).includes((1840).toLocaleString('ar-EG')));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.keyboard.press('Space');assert.equal(await details.getAttribute('open'),null);await summary.click();
  if(process.env.SCREENSHOT_DIR){fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});await details.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'earnings-'+width+'.png')});}
  await page.evaluate(()=>window.draw(true));await page.locator('.earnings-summary').click();
  const hidden=await page.locator('.earnings-breakdown').innerText();for(const n of [4800,960,2000,1840,250,300])assert.ok(!hidden.includes(n.toLocaleString('ar-EG')));
  await page.evaluate(()=>{localStorage.setItem('centrly_locale','en');window.draw();});await page.locator('.earnings-summary').click();
  assert.ok((await page.locator('.earnings-breakdown').innerText()).includes('1,840 EGP'));assert.equal(await page.locator('#app>div').getAttribute('dir'),'ltr');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,keyboardToggle:true,privacy:true,arabicAndEnglish:true,noOverflow:true,errors}));await context.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
