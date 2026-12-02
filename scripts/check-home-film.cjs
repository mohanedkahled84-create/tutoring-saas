// Local HTTP media fixture with byte-range support and a 512 kbit/s connection.
// No deployed site, provider requests, or customer data.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'../apps/web');
const film=fs.readFileSync(path.join(root,'assets/home/v1/product-film-720-v1.mp4'));
assert.ok(film.length<1000000,'Mobile film must stay below 1 MB');
assert.ok(film.indexOf(Buffer.from('moov'))<film.indexOf(Buffer.from('mdat')),'Metadata must precede media for progressive playback');
const types={'.js':'text/javascript; charset=utf-8','.css':'text/css','.webp':'image/webp','.mp4':'video/mp4'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/fixture'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><div id="app"></div><script type="module">import {renderApprovedLandingView} from "/src/components/ApprovedLandingView.js";import {mountApprovedLandingView} from "/src/components/ApprovedLandingActions.js";document.getElementById("app").innerHTML=renderApprovedLandingView();window.cleanup=mountApprovedLandingView({},document.getElementById("centrly-real"));window.ready=true;</script></body></html>');return;}
 const file=path.resolve(root,'.'+url.pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
 let bytes;try{bytes=fs.readFileSync(file);}catch{res.writeHead(404).end();return;}
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
 if(!file.endsWith('.mp4')){res.end(bytes);return;}
 const range=/^bytes=(\d+)-(\d*)/.exec(req.headers.range||'');
 let start=range?Number(range[1]):0,end=range&&range[2]?Math.min(Number(range[2]),bytes.length-1):bytes.length-1;
 res.setHeader('Accept-Ranges','bytes');res.setHeader('Content-Length',end-start+1);
 if(range){res.statusCode=206;res.setHeader('Content-Range',`bytes ${start}-${end}/${bytes.length}`);}
 const timer=setInterval(()=>{const next=Math.min(start+8192,end+1);res.write(bytes.subarray(start,next));start=next;if(start>end){clearInterval(timer);res.end();}},125);
 res.on('close',()=>clearInterval(timer));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=`http://127.0.0.1:${server.address().port}`;
 try{for(const engine of ['chromium','webkit']){
  const browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROME_PATH}:{})});
  try{const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
   await page.goto(origin+'/fixture');await page.waitForFunction(()=>window.ready);
   assert.equal(await page.locator('#real-video').getAttribute('src'),'/assets/home/v1/product-film-720-v1.mp4');
   assert.equal(await page.locator('#premium-video').getAttribute('src'),null,'Closed cinema must not download a second film');
   await page.evaluate(()=>{window.started=performance.now();void document.getElementById('real-video').play();});
   await page.waitForFunction(()=>document.getElementById('real-video').currentTime>2,{},{timeout:15000});
   const elapsed=await page.evaluate(()=>performance.now()-started);assert.ok(elapsed<10000,'Playback should start promptly over the limited connection');
   await page.evaluate(()=>{const v=document.getElementById('real-video');v.currentTime=12;});
   await page.waitForFunction(()=>{const v=document.getElementById('real-video');return !v.seeking&&v.currentTime>12.5;},{},{timeout:15000});
   await page.locator('#real-play').click();await page.waitForFunction(()=>document.getElementById('premium-video').currentTime>.5,{},{timeout:15000});
   assert.equal(await page.locator('#premium-video').getAttribute('src'),'/assets/home/v1/product-film-720-v1.mp4');
   await page.locator('#premium-close').click();assert.equal(await page.locator('#premium-video').evaluate(v=>v.paused),true);
   await page.evaluate(()=>document.getElementById('real-video').dispatchEvent(new Event('error')));
   assert.equal(await page.locator('#real-video').getAttribute('src'),'/assets/home/v1/product-film.mp4','Playback errors retain the original compatible fallback');
   assert.deepEqual(errors,[]);console.log(JSON.stringify({engine,bytes:film.length,limitedKbitPerSecond:512,playback:true,seeking:true,cinema:true,fallback:true}));
  }finally{await browser.close();}
 }}finally{await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;server.close();});
