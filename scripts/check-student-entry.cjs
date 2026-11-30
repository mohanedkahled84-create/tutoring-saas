// Actual entry HTML/modules with isolated API fixtures. No real accounts or messages.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'};
(async()=>{const browser=await (process.env.MOBILE_ENGINE==='webkit'?webkit:chromium).launch({headless:true,...(process.env.MOBILE_ENGINE!=='webkit'&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})}),results=[];try{
 for(const width of [320,390,768,1440]){
  const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),modules=[],calls=[],errors=[];let reads=0, populated=false, uploaded=false;
  page.on('pageerror',e=>errors.push(e.message));if(process.env.DEBUG_PORTAL){page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url());});page.on('pageerror',e=>console.log('PAGE',e.message));page.on('console',m=>console.log(m.type(),m.text()));page.on('requestfailed',r=>console.log('FAILED',r.url(),r.failure()));}page.on('request',r=>{if(new URL(r.url()).pathname.endsWith('.js'))modules.push(new URL(r.url()).pathname);});
  await context.addInitScript(()=>{localStorage.setItem('centrly_portal_entry_role','parent');localStorage.setItem('centrly_token','owner-token-must-remain');});
  await context.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.pathname.startsWith('/api/')){
    calls.push(u.pathname);assert.equal(req.headers().authorization,undefined,'Student entry must not attach owner authorization');
    let data;
    if(u.pathname==='/api/public/portal/login')data={success:true,token:'fixture-student-token'};
    else if(u.pathname==='/api/public/portal/destination')data={origin:'https://centerly-eg.com',presentation:null};
    else if(u.pathname==='/api/public/homework/submit'){const body=JSON.parse(req.postData());assert.equal(body.material_id,'10000000-0000-4000-8000-000000000001');assert.match(body.file_data,/^data:application\/pdf;base64,/);uploaded=true;data={success:true};}
    else if(u.pathname==='/api/public/student-email/status')data={verified:false};
    else if(u.pathname==='/api/public/parent-portal'){reads++;data={student:{id:'student-entry-test',tenant_id:'teacher-test',name:'آدم محمد أحمد',teacher_name:'أحمد محمود',subject_name:'الرياضيات',group_name:'الصف الثالث الثانوي',teacher_phone:'01012345678',student_code:'1001'},summary:populated?{total_sessions:8,attended_count:6,absent_count:2,attendance_rate:75,quiz_average_percentage:0}:{total_sessions:0},sessions:populated?[{session_number:8,session_date:'2026-11-28',attended:true},{session_number:7,session_date:'2026-11-25',attended:false}]:[],materials:populated?[{id:'10000000-0000-4000-8000-000000000001',title:'تطبيقات على التفاضل',type:'homework',submission_status:uploaded?'pending':'unsubmitted',due_date:'2999-01-01'},{id:'10000000-0000-4000-8000-000000000002',title:'Expired homework',type:'homework',submission_status:'unsubmitted',due_date:'2000-01-01'},{title:'مذكرة المراجعة الأولى',type:'pdf',url:'https://example.com/notes.pdf'}]:[],quizzes:populated?[{title:'اختبار الأسبوع',score:0,max_score:20}]:[],features:{teaching_platform:false}};}
    else throw Error('Unexpected API '+u.pathname);
    return route.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'https://centerly-eg.com','Access-Control-Allow-Headers':'content-type','Access-Control-Allow-Methods':'GET, POST, OPTIONS'},body:JSON.stringify(data)});
   }
   if(u.hostname!=='centerly-eg.com')return route.abort();
   const publicPath=u.pathname.startsWith('/src/')?'/apps/web'+u.pathname:u.pathname;
   const file=path.resolve(root,'.'+(!path.extname(publicPath)?'/index.html':publicPath));if(!file.startsWith(root+path.sep))return route.abort();
   try{return route.fulfill({contentType:types[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
  });
  await page.goto('https://centerly-eg.com/portal?role=student');await page.locator('#portalIdentifier').waitFor({timeout:15000});
  assert.equal(await page.locator('#portalRole').inputValue(),'student','Explicit student entry wins over prior parent use');
  await page.locator('#portalPassword').fill('fixture-password');await page.locator('.password-toggle-btn').click();assert.equal(await page.locator('#portalPassword').getAttribute('type'),'text');await page.locator('.password-toggle-btn').click();
  await page.locator('#portalIdentifier').fill('1001');await page.locator('#portalSubmitBtn').click();await page.locator('#basic-sync-status').waitFor({state:'attached'});assert.ok((await page.locator('body').innerText()).includes('آدم محمد أحمد'));
  await page.locator('#basic-panel-dashboard').waitFor({state:'visible'});
  assert.equal(await page.locator('.bs-metric strong').first().innerText(),'—','No data must not appear as zero attendance');
  assert.equal(await page.getByRole('tab').count(),width<700?5:6);
  for(const label of ['فيديوهات الشرح','بدء الامتحان','رفع حل الواجب'])assert.ok(!(await page.locator('body').innerText()).includes(label));
  const firstReads=reads;await page.reload();await page.locator('#basic-sync-status').waitFor({state:'attached'});assert.equal(reads,firstReads,'Fresh snapshot avoids another account read');
  populated=true;await page.evaluate(()=>window.centrlyApp.reloadStudentPortal());
  assert.equal(await page.locator('.bs-metric strong').nth(0).innerText(),'75%');
  assert.equal(await page.locator('.bs-metric strong').nth(1).innerText(),'0%','A real zero grade remains visible');
  await page.locator('#basic-tab-homework').click();assert.equal(await page.locator('#hw-upload-btn-10000000-0000-4000-8000-000000000002').count(),0);await page.locator('#hw-file-input-10000000-0000-4000-8000-000000000001').setInputFiles({name:'solution.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\nfixture')});await page.locator('[data-homework-archive]').waitFor();await page.locator('[data-homework-archive] summary').click();await page.waitForFunction(()=>document.querySelector('[data-homework-archive]')?.innerText.includes('قيد المراجعة'));assert.equal(uploaded,true);
  for(const id of ['attendance','grades','homework','materials','card','dashboard']){
   await page.locator(id==='card'&&width<700?'#basic-card-shortcut':'#basic-tab-'+id).click();
   await page.locator('#basic-panel-'+id).waitFor({state:'visible'});
   assert.equal(await page.locator('.bs-panel:visible').count(),1);
   assert.equal(await page.locator('#basic-tab-'+id).getAttribute('aria-selected'),'true');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,id+' overflow '+JSON.stringify(await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,nodes:[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1||el.getBoundingClientRect().left < -1).slice(0,8).map(el=>({tag:el.tagName,cls:el.className,left:el.getBoundingClientRect().left,width:el.getBoundingClientRect().width}))}))));
  }
  await page.locator('#basic-tab-dashboard').focus();await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('#basic-tab-attendance').getAttribute('aria-selected'),'true');
  await page.keyboard.press('End');assert.equal(await page.locator(width<700?'#basic-tab-materials':'#basic-tab-card').getAttribute('aria-selected'),'true');
  await page.keyboard.press('Home');await page.locator('#basic-panel-dashboard').waitFor({state:'visible'});
  if(process.env.SCREENSHOT_DIR){await page.locator('#student-portal-toast').waitFor({state:'detached'});await page.evaluate(()=>document.activeElement?.blur());fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'student-basic-'+width+'.png'),fullPage:true});}
  await page.locator('#basic-tool-email').click();await page.locator('#basic-tool-panel-email input[name=email]').fill('draft@example.invalid');
  await page.locator('[data-centrly-language="en"]').click();assert.match(await page.locator('body').innerText(),/Latest/);assert.equal(await page.locator('#basic-tool-panel-email input[name=email]').inputValue(),'draft@example.invalid');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'English layout fits');assert.ok((await page.locator('body').innerText()).includes('آدم محمد أحمد'));assert.equal(await page.locator('#portalLoginForm').count(),0);await page.locator('[data-centrly-language="ar"]').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('centrly_token')),'owner-token-must-remain');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.evaluate(()=>window.centrlyApp.handlePortalLogout());await page.locator('#portalIdentifier').waitFor();assert.equal(await page.locator('#portalRole').inputValue(),'student');
  assert.equal(await page.evaluate(()=>localStorage.getItem('centrly_portal_token')),null);assert.ok(!(await page.locator('body').innerText()).includes('آدم محمد أحمد'));
  assert.ok(!modules.some(p=>/\/(app|workspace|auth|AuthScreens|LandingView)\.js$/.test(p)));assert.ok(calls.every(p=>p.startsWith('/api/public/')));assert.deepEqual(errors,[]);
  results.push({width,lightEntry:true,login:true,cachedReload:true,allSixSections:true,keyboardNavigation:true,emptyAndZeroStates:true,logout:true,ownerSessionUnchanged:true,noOverflow:true,errors});await context.close();
 }
 if(process.env.RESULT_PATH)fs.writeFileSync(process.env.RESULT_PATH,JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
