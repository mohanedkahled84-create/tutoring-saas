// Isolated browser fixtures: no production requests or messages.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=path.resolve(__dirname,'../apps/web');
(async()=>{
 for(const engine of ['chromium','webkit']){
  const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROME_PATH}:{})});
  try{
   const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());if(url.hostname!=='grades.test')return route.abort();
    if(url.pathname==='/fixture')return route.fulfill({contentType:'text/html',body:'<html dir="rtl"><body><div id="app"></div></body></html>'});
    const file=path.resolve(root,'.'+url.pathname);if(!file.startsWith(root+path.sep))return route.abort();
    try{return route.fulfill({contentType:file.endsWith('.js')?'application/javascript':'text/css',body:fs.readFileSync(file)});}catch{return route.fulfill({status:404,body:''});}
   });
   await page.goto('https://grades.test/fixture');
   await page.evaluate(async()=>{
    window.__CENTRLY_ASSISTANT_RUNTIME__=true;
    const {CentrlyApp}=await import('/src/app.js');const app=window.centrlyApp=new CentrlyApp();await app.ensureWorkspaceModules();
    app.user={id:'teacher',tenant_id:'teacher',role:'teacher',name:'Teacher'};app.currentRoute='quizzes';
    app.groups=[{id:'g1',name:'Group one'},{id:'g2',name:'Group two'}];app.students=[{id:'s1',name:'One',group_id:'g1'},{id:'s2',name:'Two',group_id:'g1'}];app.quizzesState.selectedGroupId='all';
    window.calls=[];window.__CENTRLY_DELEGATED_REQUEST__=async (url,options)=>{calls.push({url,options});if(url.startsWith('/groups/'))return {students:app.students};if(url.startsWith('/quizzes?'))return {success:true,quizzes:[{id:'quiz-restored',quiz_number:7,title:'Historic exam',max_score:10}],scores_map:{7:{s1:8}}};return {success:true,count:2};};
    await app.loadRouteData('quizzes');app.renderApp(true);
   });
   assert.match(await page.locator('#mainContent').innerText(),/Historic exam/);
   assert.equal(await page.evaluate(()=>centrlyApp.quizzesState.selectedGroupId),'g1');
   assert.ok(!(await page.evaluate(()=>calls)).some(call=>call.url.includes('group_id=all')));
   await page.locator('#quizMaxScoreInput').fill('20');
   assert.match(await page.locator('[data-quiz-score-heading]').innerText(),/20/);
   assert.equal(await page.locator('[data-quiz-score-input]').first().getAttribute('max'),'20');
   await page.locator('[data-quiz-score-input]').first().fill('15');await page.locator('[data-quiz-score-input]').first().press('Enter');
   assert.equal(await page.locator('[data-quiz-score-input]').nth(1).evaluate(input=>input===document.activeElement),true);
   await page.locator('[data-quiz-score-input]').nth(1).fill('18');await page.locator('#btnSaveQuizScoresTable').click();
   const saved=await page.evaluate(()=>calls.find(call=>call.url==='/quizzes/scores'));
   assert.equal(saved.options.body.group_id,'g1');assert.equal(saved.options.body.max_score,20);assert.equal(saved.options.body.scores.s1,'15');assert.equal(saved.options.body.scores.s2,'18');
   assert.equal(await page.locator('#btnSaveQuizScoresTable').isEnabled(),true);
   await page.evaluate(async()=>{const {setLocale}=await import('/src/i18n/index.js');setLocale('en');centrlyApp.renderApp(true);});
   assert.match(await page.locator('[data-quiz-score-heading]').innerText(),/Score \(out of 20\)/);
   assert.deepEqual(errors,[]);console.log(engine+': restored group quiz, maximum 20, Enter navigation, save and English passed');
  }finally{await browser.close();}
 }
})().catch(error=>{console.error(error);process.exitCode=1;});
