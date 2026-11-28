const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../apps/web');
const version=fs.readFileSync(path.join(root,'src/app.js'),'utf8').match(/locale\.js\?v=([^'"]+)/)[1];
(async()=>{
 for(const engine of ['chromium','webkit']){
  const browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'&&process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
  try{for(const width of [320,390,768,1440]){
   const context=await browser.newContext({viewport:{width,height:950},isMobile:width<800,hasTouch:width<800});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await context.route('**/*',r=>{
    const u=new URL(r.request().url());if(u.hostname!=='platform.test')return r.abort();
    if(u.pathname==='/')return r.fulfill({contentType:'text/html',body:'<!doctype html><html dir="rtl"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body><main class="content-body" id="app"></main></body></html>'});
    const file=path.resolve(root,'.'+u.pathname);if(!file.startsWith(root+path.sep))return r.abort();
    try{return r.fulfill({contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'image/png',body:fs.readFileSync(file)});}catch{return r.fulfill({status:404,body:''});}
   });
   await page.goto('https://platform.test/');
   await page.evaluate(async version=>{
    window.__CENTRLY_ASSISTANT_RUNTIME__=true;
    const {CentrlyApp}=await import('/src/app.js');
    const {initTeacherPlatformPreviewCarousel}=await import(`/src/components/TeacherPlatformPreview.js?v=${version}`);
    const {renderVideoLessonsView}=await import(`/src/components/VideoLessonsView.js?v=${version}`);
    const {renderTeacherPlatformBuilderView,registerTeacherPlatformActions}=await import(`/src/components/TeacherPlatformBuilderView.js?v=${version}`);
    const {setLocale}=await import(`/src/utils/locale.js?v=${version}`);
    const app=window.centrlyApp=new CentrlyApp();app.user={role:'teacher',id:'fixture',is_pro:true};app.navigate=r=>window.lastRoute=r;
    for(const method of ['handleVideoLessonGroupFilter','openAddVideoLessonModal','playVideoWithWatermark','openVideoExceptionsModal'])app[method]=(...args)=>{window.lastAction={method,args};};
    const students=[{id:'s',name:'طالب باسم طويل لاختبار عرض بطاقة الطالب على الموبايل',student_code:'1234',portal_password:'fixture-long-password',phone:'01000000000',center_name:'السنتر التجريبي',group_name:'المجموعة الأولى'}];
    const groups=[{id:'g',name:'مجموعة طويلة الاسم لاختبار ظهور الفلتر في عرض التليفون'}];
    const materials=[{id:'v1',type:'video',title:'فيديو شرح الفصل الأول وتطبيقات طويلة لاختبار عرض عنوان الفيديو',url:'https://youtu.be/dQw4w9WgXcQ',group_id:'g',book_name:'approved_homework',questions:JSON.stringify({homework_title:'واجب المحاضرة الثالثة وتطبيقات على الأسئلة',allowed_student_ids:['s']})},{id:'v2',type:'video',title:'فيديو مراجعة',url:'https://youtu.be/dQw4w9WgXcQ'}];
    window.renderFixture=(screen,locale='ar')=>{
     setLocale(locale);document.documentElement.dir=locale==='en'?'ltr':'rtl';
     app.commercialRouteBlocks={'video-lessons':'PLAN_FEATURE_REQUIRED','platform-builder':'PLAN_FEATURE_REQUIRED'};
     let html;
     if(screen==='video-preview'||screen==='platform-preview')html=app.getContentHtml(screen==='video-preview'?'video-lessons':'platform-builder');
     else if(screen==='video-paid')html=renderVideoLessonsView(materials,groups,students,'all',app.user);
     else html=renderTeacherPlatformBuilderView({plan:{is_pro:true},settings:screen==='setup'?{}:{subdomain:'teacher-with-a-long-domain',is_active:true,is_published:screen!=='builder-edit',display_title:'منصة المدرس التجريبية'},destination:{origin:'https://teacher-with-a-long-domain.centerly-eg.com',presentation:{subdomain:'teacher-with-a-long-domain'}}},app.user,students);
     document.getElementById('app').innerHTML=html;initTeacherPlatformPreviewCarousel();
     if(screen==='builder-edit'){registerTeacherPlatformActions(app);window.teacherPlatformActions.toggleEditSettings();}
    };
   },version);
   for(const screen of ['video-preview','platform-preview','video-paid','builder-paid','builder-edit','setup']){
    for(const locale of ['ar','en']){
     await page.evaluate(({screen,locale})=>renderFixture(screen,locale),{screen,locale});
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${engine} ${width} ${screen} ${locale} page overflow`);
     if(screen==='video-preview'){
      assert.equal(await page.locator('.vlibrary-card').count(),3);
      assert.equal(await page.locator('.vlp-stage').count(),0);
      await page.locator('.plan-feature-preview>.btn').click();assert.equal(await page.evaluate(()=>lastRoute),'billing');
     }
     if(screen==='platform-preview'){
      assert.equal(await page.locator('[data-preview-slide]:visible').count(),1);
      await page.locator('[data-preview-target="1"]').click();
      assert(await page.locator('[data-preview-slide="1"]').isVisible());
      await page.keyboard.press('Home');assert(await page.locator('[data-preview-slide="0"]').isVisible());
      await page.keyboard.press('End');assert(await page.locator('[data-preview-slide="1"]').isVisible());
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.keyboard.press('Home');
      assert(await page.locator('.ppv-cutout-clip img').evaluate(img=>img.complete && img.naturalWidth>0));
     }
     if(screen==='video-paid'){
      assert.equal(await page.locator('.video-card').count(),2);
      await page.locator('.mobile-filter-row select').selectOption('g');
      assert.equal(await page.evaluate(()=>lastAction.args[0]),'g');
      await page.locator('.video-exceptions button').click();
      assert.equal(await page.evaluate(()=>lastAction.method),'openVideoExceptionsModal');
      await page.locator('.video-card-actions button').first().click();
      assert.equal(await page.evaluate(()=>lastAction.method),'playVideoWithWatermark');
     }
     if(screen==='builder-paid'&&width<=768){assert(await page.locator('.mobile-tracking-cards').isVisible());assert(!(await page.locator('.desktop-tracking-table').isVisible()));}
     if(engine==='chromium'&&[390,1440].includes(width)&&locale==='ar'&&screen!=='setup')await page.screenshot({path:path.resolve(__dirname,`../../portal-preview/${screen}-${width}.png`),fullPage:true});
    }
   }
   assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,width,screens:6,locales:2,noOverflow:true,previewTabs:true,upgradeLink:true}));await context.close();
  }}finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
