// Isolated parent UI fixtures: home-only layout, single/multiple children, both locales/plans.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../apps/web');
(async()=>{for(const engine of ['chromium','webkit']){
 const browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROME_PATH}:{})});
 try{for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname!=='overview.test')return route.abort();
   if(url.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body style="margin:0"><div id="app"></div></body></html>'});
   const file=path.resolve(root,'.'+url.pathname);if(!file.startsWith(root+path.sep))return route.abort();try{return route.fulfill({contentType:file.endsWith('.js')?'text/javascript':'text/css',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
  });
  await page.goto('https://overview.test/fixture');
  for(const locale of ['ar','en'])for(const plan of ['basic','pro'])for(const count of [1,2]){
   await page.evaluate(async({locale,plan,count})=>{
    const {setLocale}=await import('/src/i18n/index.js');setLocale(locale);
    const {renderParentPortalView}=await import('/src/components/ParentPortalView.js');const {renderFamilySelectors}=await import('/src/parentFamily.js');
    const student={id:'child-1',tenant_id:'teacher-1',name:'محمد خالد',teacher_name:'عمر المحمدي',subject_name:'فيزياء',group_name:'الأحد والأربعاء ثالثة ثانوي',student_code:'1007',teacher_phone:'201012345678'};
    const data={student,summary:{total_sessions:4,attended_count:3,attendance_rate:'75%',quiz_average_percentage:'80%'},sessions:[],quizzes:[],materials:[],preferences:{welcome_message:'أهلًا بكم، نتمنى لكم عامًا دراسيًا سعيدًا.'},...(plan==='pro'?{portal_presentation:{display_title:'منصة عمر المحمدي',theme_preset:'emerald'}}:{})};
    document.getElementById('app').innerHTML=renderParentPortalView(data);document.querySelector('.pp-hero').insertAdjacentHTML('beforebegin',renderFamilySelectors(count===1?[student]:[student,{...student,id:'child-2',name:'سارة خالد'}],student.id));
   },{locale,plan,count});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`${engine}/${width}/${locale}/${plan}/${count}: overflow`);
   assert.equal(await page.locator('.pp-home-overview').evaluate(el=>getComputedStyle(el).display),'grid');
   assert.equal(await page.locator('.pp-hero').evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
   assert.ok((await page.locator('.pp-home-overview').boundingBox()).height<310,'Overview remains compact');
   assert.equal(await page.locator('.pp-hero .pp-eyebrow').isVisible(),false);
   assert.equal(await page.locator('.pp-contact').isVisible(),true);
   if(count===2){assert.equal(await page.locator('#family-child').isVisible(),true);assert.ok((await page.locator('#pp-student').boundingBox()).width<=1,'Selected child name is not visually repeated');}
   else assert.equal(await page.locator('.pp-family').isVisible(),false,'Single child does not need a separate teacher card');
   if(engine==='chromium'&&plan==='basic'&&count===2&&width!==320)await page.screenshot({path:path.resolve(__dirname,`../../portal-preview/parent-home-${width}-${locale}.png`),fullPage:true});
   for(const tab of ['attendance','quizzes','homework']){
    await page.evaluate(tab=>window.switchParentPortalTab(tab),tab);
    assert.equal(await page.locator('.pp-home-overview').evaluate(el=>getComputedStyle(el).display),'contents','Other tabs retain the original layout');
    assert.equal(await page.locator('.pp-hero').evaluate(el=>getComputedStyle(el).borderTopWidth),'4px');
   }
  }
  assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,width,arabicEnglish:true,basicPro:true,singleMultiple:true,homeOnly:true,noOverflow:true}));await page.close();
 }}finally{await browser.close();}
}})().catch(error=>{console.error(error);process.exitCode=1;});
