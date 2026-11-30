// Capture the actual Pro renderer with local demo records, without any API calls.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=path.resolve(__dirname,'../apps/web'),out=path.join(root,'assets/previews');
(async()=>{fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});try{
 for(const locale of ['ar','en'])for(const width of [1120,390]){
  const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:1});
  await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.hostname!=='capture.test')return route.abort();if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/styles/tokens.css"><link rel="stylesheet" href="/src/styles/main.css"></head><body style="margin:0;padding:16px;background:#f8fafc"><main id="screen"></main></body></html>'});const file=path.resolve(root,'.'+url.pathname);if(!file.startsWith(root+path.sep))return route.abort();try{return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':file.endsWith('.png')?'image/png':'text/css',body:fs.readFileSync(file)});}catch{return route.abort();}});
  await page.goto('https://capture.test/');
  await page.evaluate(async locale=>{const {setLocale}=await import('/src/i18n/index.js');setLocale(locale);const {renderTeacherQuizzesView}=await import('/src/components/TeacherQuizzesView.js');const user={id:'demo',tenant_id:'demo',role:'teacher',is_pro:true};const group={id:'demo-group',name:locale==='ar'?'مجموعة الفصل الأول':'Chapter one group'};window.centrlyApp={user,currentRoute:'online-quizzes'};const state={activeSubTab:'online_builder',selectedGroupId:group.id,richQuizzes:[{id:'demo-quiz',group_id:group.id,title:locale==='ar'?'مراجعة الفصل الأول':'Chapter one revision',quiz_number:1,subject:locale==='ar'?'فيزياء':'Physics',time_limit_minutes:30,max_score:20,available_date:'2026-12-01',start_time:'16:00',end_time:'18:00',questions:Array.from({length:10},()=>({points:2}))}],onlineSubmissions:[],examDrafts:[]};document.getElementById('screen').innerHTML=renderTeacherQuizzesView(state,[group],[],false,true,user,'online-quizzes');},locale);
  await page.locator('#screen').screenshot({path:path.join(out,`online-quizzes-${locale}-${width<700?'mobile':'desktop'}.png`)});await page.evaluate(async()=>{const {renderOnlineQuizPreview}=await import('/src/components/OnlineQuizPreview.js');document.getElementById('screen').innerHTML=renderOnlineQuizPreview();});
  await page.locator('[data-online-quiz-screenshot]').evaluate(img=>img.decode());
  const image=await page.locator('[data-online-quiz-screenshot]').evaluate(img=>({src:img.currentSrc,width:img.naturalWidth}));
  assert.ok(image.width>0);assert.ok(image.src.endsWith(`online-quizzes-${locale}-${width<700?'mobile':'desktop'}.png`));
  assert.ok(await page.locator('[data-online-quiz-preview] button').isEnabled());await page.close();
 }console.log('Captured four localized screenshots from the actual Pro quiz renderer');
 }finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
