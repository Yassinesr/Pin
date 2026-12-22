// A different scene from the development examples. Run after npm run build.
const {chromium}=require(process.env.PIN_PLAYWRIGHT||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const server=http.createServer((req,res)=>{
 let url=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(url==='/apps/web/')url+='index.html';
 if(!/^\/(apps\/web|build\/apps\/web)\//.test(url)||url.includes('..'))return res.writeHead(404).end();
 const file=path.join(__dirname,'..',url);
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.mp3':'audio/mpeg'})[path.extname(file)]||'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 try{
  const p=await browser.newPage({viewport:{width:375,height:667},serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
  await p.addInitScript(()=>{
   window.spoken=[];
   const local={lang:'zh-CN',localService:true,name:'Mandarin'};
   Object.defineProperty(window,'speechSynthesis',{value:{
    getVoices:()=>[{lang:'zh-CN',localService:false,name:'Remote'},local],
    speak:u=>{window.spoken.push([u.text,u.voice===local]);u.onend?.()},cancel:()=>{}
   }});
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
   const get=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
   window.tracks=[];
   navigator.mediaDevices.getUserMedia=async opts=>{const stream=await get(opts);window.tracks.push(...stream.getTracks());return stream};
  });
  const action=k=>p.locator('[data-action="'+k+'"]').first();
  const idle=()=>p.waitForFunction(()=>!document.querySelector('#app[aria-busy=true]'));
  const tap=async k=>{await action(k).click();await idle()};
  await p.goto('http://127.0.0.1:'+server.address().port+'/apps/web/');
  await tap('onboard-skip');await tap('sound-speak');await tap('browse-scenes');
  await p.locator('[data-index="3"]').click();await idle();
  await tap('scene-preview');await tap('scene:pick:unsure');await tap('scene:compare');await tap('scene:more');
  assert.equal(await p.evaluate(()=>window.tracks.length),0);
  let count=0;
  if(await action('scene:record').count()){
   await tap('scene:record');await p.waitForFunction(()=>window.tracks[0]?.readyState==='live');
   await tap('scene:pause');
   await p.waitForFunction(()=>window.tracks.every(t=>t.readyState==='ended'));
   await tap('scene:resume');count++;
  }
  const guess='下车前请提醒我';
  if(await p.locator('textarea').count()){
   await p.locator('textarea').fill(guess);await tap('scene:follow-help');
   assert.equal(await p.locator('textarea').inputValue(),guess);
   await tap('scene:follow-compare');
   assert((await p.locator('main').innerText()).includes(guess));
   await p.reload();await tap('scene:resume');
   assert(!(await p.locator('main').innerText()).includes(guess));count++;
  }else await tap('scene:follow-compare');
  await tap('scene:more');await tap('scene:follow-compare');
  if(await action('scene:device-reply').count()){
   await tap('scene:device-reply');
   assert.deepEqual(await p.evaluate(()=>window.spoken),[['北门，谢谢。',true]]);count++;
  }
  if(await action('scene:queue').count()){
   await tap('scene:queue');await tap('scene:pause');await tap('scene:leave');
   await p.reload();await tap('go-proof');await tap('scene:review');
   const view=p.locator('dialog[open]');
   assert.match(await view.innerText(),/您想在哪个入口下/);
   assert.doesNotMatch(await view.innerText(),/北门/);
   await view.locator('[data-review="compare"]').click();
   assert.match(await view.innerText(),/北门/);
   await view.locator('[data-review="remove"]').click();await idle();
   await p.reload();await tap('go-proof');assert.equal(await action('scene:review').count(),0);count++;
  }
  assert.deepEqual(errors,[]);console.log(count);
 }finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
