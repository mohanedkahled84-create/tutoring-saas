// Real mobile browser UI, isolated HTTP fixtures. No production messages or credentials.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'),origin='https://centerly-eg.com';
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml'};
(async()=>{
 const safari=process.env.MOBILE_ENGINE==='webkit';
 const browser=await(safari?webkit:chromium).launch({headless:true,...(!safari&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const results=[];
 try{for(const width of [320,390,768]){
  const ctx=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true}),page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const tokens={a:'a'.repeat(43),b:'b'.repeat(43)},expires_at=new Date(Date.now()+86400000).toISOString();let revoked=new Set(),held=false,release,hold=false;
  const children={a:[{id:'a1',tenant_id:'teacher-a',name:'أحمد',teacher_name:'مدرس أول'},{id:'a2',tenant_id:'teacher-a',name:'منى',teacher_name:'مدرس أول'}],b:[{id:'b1',tenant_id:'teacher-b',name:'علي',teacher_name:'مدرس ثان'}]};
  await ctx.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.pathname.startsWith('/api/')){
    let data={},status=200;const body=new URLSearchParams(req.postData()||'');
    if(u.pathname==='/api/public/portal/login'){
     assert.equal(JSON.parse(req.postData()).role,'student');data={success:true,role:'student',token:'student-session'};
    }else if(u.pathname==='/api/public/portal/destination'){data={origin,presentation:null};
    }else if(u.pathname==='/api/public/parent-portal'){data={features:{teaching_platform:false},student:{id:'student-own',tenant_id:'teacher-own',name:'Student account',student_code:'1234'},summary:{},sessions:[],quizzes:[],materials:[]};
    }else if(u.pathname.startsWith('/api/platform/public/')){data={settings:{is_active:true,subdomain:'teacher-test',theme_preset:'slate'}};
    }else if(u.pathname==='/api/public/family/login'){
     const key=body.get('password')==='654321A'?'a':body.get('password')==='654321B'?'b':null;
     if(key){revoked.delete(tokens[key]);data={family_token:tokens[key],expires_at};}else{status=401;data={error:{message:'راجع رقم ولي الأمر وكلمة المرور'}};}
    }else if(u.pathname==='/api/public/family/account'){
     const key=Object.keys(tokens).find(k=>tokens[k]===body.get('family_token'));
     if(hold){held=true;await new Promise(r=>release=r);}
     if(!key||revoked.has(tokens[key])){status=401;data={error:{message:'انتهت الجلسة'}};}
     else{const students=children[key],id=body.get('student_id')||students[0].id,student=students.find(s=>s.id===id);
      if(!student){status=403;data={error:{message:'متابعة غير مرتبطة'}};}else data={tenant_id:student.tenant_id,students,selected_id:id,expires_at,presentation:null,initial_data:{student,summary:{},sessions:[],quizzes:[],materials:[]}};
     }
    }else if(u.pathname==='/api/public/family/logout'){revoked.add(body.get('family_token'));data={success:true};}
    else if(u.pathname==='/api/public/student-email/status')data={enabled:false,verified:false};
    else throw Error('Unexpected API request '+u.pathname);
    return route.fulfill({status,contentType:'application/json',headers:{'Access-Control-Allow-Origin':req.headers().origin||origin},body:JSON.stringify(data)});
   }
   if(!['centerly-eg.com','teacher-test.centerly-eg.com'].includes(u.hostname))return route.abort();
   if(u.pathname==='/login')return route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(root,'apps/web/teacher-platform-sample/login.html'))});
   if(u.pathname==='/dashboard')return route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(root,'apps/web/teacher-platform-sample/index.html'))});
   let filename=u.pathname.startsWith('/src/')?'/apps/web'+u.pathname:u.pathname;if(!path.extname(filename))filename='/apps/web/index.html';
   const file=path.resolve(root,'.'+filename);if(!file.startsWith(root+path.sep))return route.abort();
   try{return route.fulfill({contentType:types[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
  });
  await page.goto(origin+'/parent');await page.locator('#portalLoginForm').waitFor();
  assert.equal(await page.locator('#portalTabStudent,#portalTabParent').count(),0);
  await page.locator('#portalIdentifier').fill('01012345678');await page.locator('#portalPassword').fill('111111');await page.locator('#portalSubmitBtn').click();await page.getByRole('alert').filter({hasText:'راجع'}).waitFor();
  await page.locator('#portalPassword').fill('654321A');await page.locator('#portalSubmitBtn').click();await page.locator('#family-child').waitFor();
  assert.equal(await page.locator('#family-child option').count(),2);assert.equal(await page.locator('#family-teacher').count(),0);assert.equal(await page.locator('#pp-student').innerText(),'أحمد');
  assert.equal(await page.evaluate(()=>window.centrlyApp.selectFamilyStudent('b1')),false);
  hold=true;await page.locator('#family-child').selectOption('a2');await page.locator('[data-parent-switch-pending]').waitFor();assert.equal(await page.locator('#pp-student').count(),0);hold=false;release();await page.waitForFunction(()=>document.getElementById('pp-student')?.textContent==='منى');
  assert.equal(page.url(),origin+'/parent');assert.equal(await page.locator('body').evaluate(el=>el.scrollWidth<=innerWidth),true);
  const studentPage=await ctx.newPage();studentPage.on('pageerror',e=>errors.push(e.message));
  await studentPage.goto(origin+'/student');await studentPage.locator('#portalLoginForm').waitFor();
  await studentPage.locator('#portalIdentifier').fill('01011111111');await studentPage.locator('#portalPassword').fill('123456');await studentPage.locator('#portalSubmitBtn').click();
  await studentPage.locator('.bs-hero h1').waitFor();
  assert.equal(new URL(studentPage.url()).pathname,'/student');
  await studentPage.reload();await studentPage.locator('.bs-hero h1').waitFor();
  await page.reload();await page.locator('#pp-student').waitFor();assert.equal(await page.locator('#pp-student').innerText(),'منى');
  await page.getByRole('button',{name:'خروج',exact:true}).click();await page.locator('#portalLoginForm').waitFor();assert.equal(await page.locator('#pp-student').count(),0);
  await page.locator('#portalIdentifier').fill('01012345678');await page.locator('#portalPassword').fill('654321B');await page.locator('#portalSubmitBtn').click();await page.locator('#pp-student').waitFor();assert.equal(await page.locator('#pp-student').innerText(),'علي');assert.equal(await page.locator('#family-child,#family-teacher').count(),0);assert.ok(!(await page.locator('body').innerText()).includes('منى'));
  await studentPage.reload();await studentPage.locator('.bs-hero h1').waitFor();
  await studentPage.getByRole('button',{name:'خروج',exact:true}).click();await studentPage.locator('#portalLoginForm').waitFor();
  await page.reload();await page.locator('#pp-student').waitFor();assert.equal(await page.locator('#pp-student').innerText(),'علي');
  await page.getByRole('button',{name:'خروج',exact:true}).click();await page.locator('#portalLoginForm').waitFor();
  // An explicit logout stays logged out after refresh.

  await studentPage.reload();await studentPage.locator('#portalLoginForm').waitFor();
  await page.goto(origin+'/student');await page.locator('#portalLoginForm').waitFor();
  await page.reload();await page.locator('#portalLoginForm').waitFor();assert.equal(await page.locator('#portalRole').inputValue(),'student');assert.equal(await page.locator('#portalTabStudent,#portalTabParent').count(),0);
  assert.equal(await page.locator('body').evaluate(el=>el.scrollWidth<=innerWidth),true);
  const pro=await ctx.newPage();pro.on('pageerror',e=>errors.push(e.message));
  await pro.goto('https://teacher-test.centerly-eg.com/login?reauth=1');
  await pro.evaluate(()=>{localStorage.setItem('centrly_portal_token','pro-session');localStorage.setItem('centrly_portal_role','student');localStorage.removeItem('portal_student');localStorage.removeItem('portal_student_code');});
  await pro.goto('https://teacher-test.centerly-eg.com/login');await pro.waitForURL('**/dashboard');
  await pro.waitForFunction(()=>document.getElementById('sidebarStudentName')?.textContent.includes('Student account'));
  await pro.reload();await pro.waitForFunction(()=>document.getElementById('sidebarStudentName')?.textContent.includes('Student account'));
  await pro.close();
  assert.deepEqual(errors,[]);results.push({engine:safari?'webkit':'chromium',width,passed:true});await ctx.close();
 }}finally{await browser.close();}console.log(JSON.stringify(results));
})().catch(e=>{console.error(e);process.exitCode=1;});
