// Browser checks use local source and fixture APIs; no real student accounts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../apps/web');
const fixture={student:{name:'مهند خالد',student_code:'1006',teacher_name:'عمر المحمدي',subject_name:'فيزياء',group_name:'الحد والأربع تالتة ثانوي',teacher_phone:'01012345678'},summary:{total_sessions:4,attended_count:3,attendance_rate:'75%',quiz_average_percentage:57,student_rank:2,group_size:30},sessions:[{session_number:4,session_date:'2026-11-20',attended:true},{session_number:3,session_date:'2026-11-15',attended:false}],quizzes:[{title:'اختبار قديم',score:8,max_score:10,date:'2026-10-01'},{title:'درجة الاختبار الأخير',score:0,max_score:20,date:'2026-11-27'}],materials:[{title:'واجب قديم',type:'homework',created_date:'2026-10-01',submission_status:'approved'},{title:'واجب الفصل الجديد',is_homework:true,created_date:'2026-11-29',due_date:'2026-12-01',submission_status:'unsubmitted'},{title:'مذكرة قديمة',type:'pdf',created_date:'2026-10-01'},{title:'مذكرة الفصل الجديد',type:'pdf',created_date:'2026-11-28',url:'https://example.invalid/notes.pdf'}],announcements:[{title:'تنبيه المعلم',body:'الحصة القادمة في موعدها',published_at:'2026-11-29'}],preferences:{show_student_rank:true,show_announcements:true},upcoming_sessions:[]};
(async()=>{
 const safari=process.env.MOBILE_ENGINE==='webkit',browser=await(safari?webkit:chromium).launch({headless:true,...(!safari&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}),results=[];
 try{for(const width of [320,390,768,1440]){
  const page=await browser.newPage({viewport:{width,height:844},isMobile:width<700,hasTouch:true}),errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.pathname.includes('/api/'))return route.fulfill({contentType:'application/json',body:JSON.stringify({verified:false,enabled:false})});
   if(u.pathname==='/check')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ar" dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style></head><body><div id="app"></div></body></html>'});
   if(u.hostname!=='centerly-eg.com')return route.abort();
   const filename=path.resolve(root,'.'+u.pathname);if(!filename.startsWith(root+path.sep))return route.abort();
   try{return route.fulfill({contentType:filename.endsWith('.js')?'application/javascript':filename.endsWith('.css')?'text/css':'image/png',body:fs.readFileSync(filename)});}catch{return route.abort();}
  });
  await page.goto('https://centerly-eg.com/check');
  await page.evaluate(async data=>{localStorage.setItem('centrly_portal_token','fixture');window.centrlyApp={reloadStudentPortal(){},handlePortalLogout(){}};const {renderBasicStudentPortal}=await import('/src/components/BasicStudentPortalView.js');document.getElementById('app').innerHTML=renderBasicStudentPortal(data);},fixture);
  await page.locator('.bs-updates').waitFor();
  assert.equal(await page.locator('.bs-update').count(),3);assert.equal(await page.locator('.bs-tool-panel:visible').count(),0);
  const home=await page.locator('#basic-panel-dashboard').innerText();assert.ok(!home.includes('واجب قديم'));assert.ok(!home.includes('آخر الحصص'));assert.ok(home.includes('آخر درجة'));assert.ok(home.includes('50%'));
  assert.equal(await page.locator('.bs-tool-row a').count(),1);assert.equal(await page.locator('.bs-help').count(),0);
  const overflow=()=>page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(await overflow(),false);
  if(width<700){assert.equal(await page.locator('.bs-nav button:visible').count(),5);assert.ok((await page.locator('.bs-tool-row').boundingBox()).y+(await page.locator('.bs-tool-row').boundingBox()).height<=(await page.locator('.bs-nav').boundingBox()).y,'Compact tools fit above the mobile navigation');}
  if(process.env.SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`basic-home-${safari?'webkit':'chrome'}-${width}.png`),fullPage:true});
  await page.locator('#basic-tab-homework').click();assert.ok(await page.locator('#basic-panel-homework').isVisible());assert.ok(!(await page.locator('#basic-panel-homework').innerText()).includes('مذكرة'));assert.equal(await overflow(),false);
  await page.locator('#basic-tab-materials').click();assert.ok(await page.locator('#basic-panel-materials').isVisible());assert.ok(!(await page.locator('#basic-panel-materials').innerText()).includes('واجب'));assert.equal(await overflow(),false);
  await page.locator('#basic-tab-dashboard').click();await page.locator('.bs-update').filter({hasText:'آخر درجة'}).click();assert.ok(await page.locator('#basic-panel-grades').isVisible());
  await page.locator('#basic-card-shortcut').click();assert.ok(await page.locator('#basic-panel-card').isVisible());assert.equal(await overflow(),false);
  await page.locator('#basic-tab-dashboard').click();await page.locator('#basic-tool-rank').click();assert.ok(await page.locator('#basic-tool-panel-rank').isVisible());assert.ok((await page.locator('#basic-tool-panel-rank').innerText()).includes('المركز 2'));
  await page.locator('#basic-tool-alerts').click();assert.ok(await page.locator('portal-notifications dialog[open]').isVisible());await page.locator('portal-notifications dialog button').click();
  await page.locator('#basic-tool-email').click();await page.locator('#basic-tool-panel-email input[name="email"]').waitFor();assert.equal(await overflow(),false);
  await page.locator('#basic-tool-email').click();await page.locator('#basic-tab-dashboard').focus();await page.keyboard.press('End');assert.ok(await page.locator(width<700?'#basic-panel-materials':'#basic-panel-card').isVisible());
  assert.deepEqual(errors,[]);results.push({engine:safari?'webkit':'chromium',width,passed:true});await page.close();
 }}finally{await browser.close();}console.log(JSON.stringify(results));
})().catch(err=>{console.error(err);process.exitCode=1;});
