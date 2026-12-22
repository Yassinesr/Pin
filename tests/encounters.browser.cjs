// Run against the compiled app with Playwright available to Node.
const {chromium}=require(process.env.PIN_PLAYWRIGHT||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const base=path.resolve(__dirname,'..');
const output=path.resolve(base,'build','walkthrough');
fs.mkdirSync(output,{recursive:true});
let generation=0,hosted=false;
const server=http.createServer((req,res)=>{
 let file=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(file.endsWith('/'))file+='index.html';
 if(!/^\/(apps\/web|build\/apps\/web|build\/packages\/learning-engine|build\/packages\/local-storage)\//.test(file)||file.includes('..')){res.writeHead(404);res.end();return}
 const full=path.join(base,hosted?'build/amplify-site':'',file);
 if(!fs.existsSync(full)){res.writeHead(404);res.end();return}
 const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',webp:'image/webp',wasm:'application/wasm',mp3:'audio/mpeg',svg:'image/svg+xml',ttf:'font/ttf'};
 res.setHeader('Content-Type',mime[file.split('.').at(-1)]||'application/octet-stream');
 res.setHeader('cache-control','no-store');
 if(generation&&file.endsWith('/sw.js'))return res.end(fs.readFileSync(full,'utf8').replace(/exchange-\d+/,'upgrade-'+generation));
 if(generation&&file.endsWith('index.html'))return res.end(fs.readFileSync(full,'utf8').replace('<body>','<body data-generation="'+generation+'">'));
 fs.createReadStream(full).pipe(res);
});
const sizes=[[320,568],[375,667],[390,844],[393,852],[430,932],[768,1024],[1440,900]];
async function inspect(b,[width,height]){
 const ctx=await b.newContext({viewport:{width,height},isMobile:width<600,hasTouch:width<600,serviceWorkers:'block',reducedMotion:width===320?'reduce':'no-preference',locale:'en-US'});
 const p=await ctx.newPage(),errors=[],sounds=[];
 p.setDefaultTimeout(5500);
 p.on('pageerror',e=>{console.log(e);errors.push(e.message)});
 p.on('request',r=>{if(r.url().includes('.mp3'))sounds.push(r.url())});
 const url='http://127.0.0.1:'+server.address().port+'/apps/web/';
 const wait=async()=>{await p.waitForFunction(()=>!document.querySelector('#app[aria-busy=true]'));assert.equal(await p.locator('[role=alert]').count(),0)};
 const action=k=>p.locator('[data-action="'+k+'"]').first();
 const tap=async k=>{await action(k).click();await wait()};
 const snap=async(name,fullPage=false)=>{
  await wait();await p.evaluate(()=>document.fonts.ready);
  await p.screenshot({path:path.join(output,width+'-'+name+'.png'),fullPage,animations:'disabled'});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
 };
 try{
  await p.goto(url);
  await p.locator('.setup-form').waitFor();
  console.log(width,'setup',await p.evaluate(()=>Math.round(performance.now())));
  await snap('welcome');
  await p.locator('[name=onboard-focus][value=beginner]').check();
  await tap('onboard-focus');
  await snap('today');
  assert.equal(await p.locator('.today .primary').count(),1);
  await tap('go-explore');await snap('explore');
  await p.goBack();await p.locator('.today').waitFor();
  await p.goForward();await p.locator('.explore').waitFor();
  await tap('go-settings');await snap('settings');
  if([375,393,768].includes(width))await tap('theme');
  await tap('go-today');await tap('browse-scenes');
  assert.equal(await p.locator('[data-index]').count(),60);
  await p.locator('.scene-search input').fill('chezhan');
  assert(await p.locator('[data-index]').count());
  await p.keyboard.press('Escape');await p.keyboard.press('Escape');
  await p.locator('dialog[open]').waitFor({state:'detached'});
  const quiet=width!==390&&width!==393;
  if(quiet)await tap('sound-quiet');
  if(width===393)await tap('sound-speak');
  await tap('scene-preview');
  await snap('first');
  await p.locator('.pick').first().waitFor();await wait();
  if(!quiet){assert(sounds.length>0);assert.equal(await p.locator('.utterance').count(),0);await tap('scene:transcript')}
  await tap('scene:pinyin');await snap('support');
  const before=await p.locator('.pick').allTextContents();
  await p.reload();await tap('scene:resume');
  assert.deepEqual(await p.locator('.pick').allTextContents(),before);
  await p.getByRole('button',{name:'Sugar',exact:true}).click();await wait();await snap('reply');
  await tap('scene:show');await snap('compare');
  await tap('scene:practice');await snap('word');
  let count=0;
  for(let i=0;i<15;i++){
   if(await action('scene:reflect').count())break;
   if(await action('intro-next').count()){await tap('intro-next');continue}
   if(await action('next').count()){await tap('next');continue}
   if(await action('tile-unsure').count()){
    for(const word of ['要','加','糖','吗']){await p.getByRole('button',{name:word,exact:true}).click();await wait()}
    await snap('build');
   }else{
    await p.locator('input[name=answer]').first().check();await wait();
    if(!count){
     const labels=await p.locator('.options label').allTextContents();
     await p.reload();await tap('scene:resume');
     assert.deepEqual(await p.locator('.options label').allTextContents(),labels);
     assert(await p.locator('input[name=answer]').first().isChecked());
    }
   }
   await tap('confirm');count++;
  }
  assert(count>=1);
  await snap('return');
  await tap('scene:reflect');await tap('scene:remembered');
  await tap('scene:save:coffee');await snap('ending',true);
  await tap('scene:edit:coffee');
  await p.locator('dialog textarea').fill('不用谢谢');await p.locator('dialog button[value=save]').click();
  await p.locator('.personal-line').waitFor();await wait();
  await tap('scene:journal');await snap('journal');
  await p.reload();await tap('go-proof');
  assert.match(await p.locator('.kept-list').first().innerText(),/不用谢谢/);
  await p.locator('details.kept > summary').first().click();await snap('kept',true);
  await tap('scene:related:coffee');
  assert.match(await p.locator('main').innerText(),/different situation/);
  await action('scene:pick:0').waitFor();
  await tap('scene:pick:unsure');await tap('scene:compare');
  assert.match(await p.locator('.takeaway').innerText(),/不用谢谢/);
  if(quiet)assert.equal(sounds.length,0);
  assert.deepEqual(errors,[]);
  console.log(width,'ok',count,'questions',sounds.length,'audio requests');
 }catch(e){console.log(width,(await p.locator('body').innerText()).slice(0,750));throw e}
 finally{await ctx.close()}
}
async function branching(b,width){
 const ctx=await b.newContext({viewport:{width,height:width===320?568:844},serviceWorkers:'block',hasTouch:true,isMobile:true});
 const p=await ctx.newPage(),errors=[],requests=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
 p.on('request',req=>{if(req.url().endsWith('.mp3'))requests.push(req.url())});
 const wait=()=>p.waitForFunction(()=>!document.querySelector('#app[aria-busy=true]'));
 const tap=async k=>{await p.locator('[data-action="'+k+'"]').first().click();await wait()};
 const snap=async name=>{
  await p.screenshot({path:path.join(output,width+'-'+name+'.png'),fullPage:true,animations:'disabled'});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
 };
 try{
  await p.goto('http://127.0.0.1:'+server.address().port+'/apps/web/');
  await tap('onboard-skip');await tap(width===320?'sound-quiet':'sound-speak');
  await tap('scene-preview');await tap('scene:pick:unsure');await tap('scene:compare');await tap('scene:more');
  const guess='我在这儿喝，谢谢。';
  await p.locator('textarea').fill(guess);await tap('scene:follow-compare');
  const active=p.locator('.reply-paths [aria-pressed=true]');
  assert.match(await active.innerText(),/For here/);
  await snap('choice');
  await p.locator('[data-action="scene:switch"]').focus();await p.keyboard.press('Enter');await wait();
  assert.match(await active.innerText(),/To go/);
  assert.equal(await p.locator('.response-copy p').innerText(),guess);
  await tap('scene:retry');assert.equal(await p.locator('textarea').inputValue(),'');
  await tap('scene:follow-compare');await tap('scene:switch');
  await tap('scene:pause');await p.reload();await tap('scene:resume');
  assert.match(await active.innerText(),/For here/);
  await tap('scene:more');
  if(width!==320){
   await p.getByText('Playback finished.',{exact:true}).waitFor();
   const voices=JSON.parse(fs.readFileSync(path.join(base,'apps/web/reviewed-voices.json'),'utf8'));
   assert(requests.at(-1).endsWith(voices['想坐里面还是外面？']));
  }
  await tap('scene:follow-help');
  assert.match(await p.locator('.utterance').innerText(),/想坐里面还是外面/);
  assert(!(await p.locator('main').innerText()).includes('坐里面吧'));
  await snap('seating');await p.locator('.reply-guide summary').click();
  assert.match(await p.locator('.reply-guide').innerText(),/Inside, please/);
  await p.locator('textarea').fill('我想坐外面。');await tap('scene:follow-compare');
  await tap('scene:alternate:coffee');
  assert.equal(await p.locator('dialog textarea').inputValue(),'我想坐外面。');
  await p.locator('dialog [value=save]').click();await p.locator('.personal-line').waitFor();await wait();
  await tap('scene:queue');await tap('scene:retry');
  assert(!(await p.locator('main').innerText()).includes('我想坐外面'));
  assert.equal(await p.locator('.reply-guide').count(),0);
  await tap('scene:pause');await tap('scene:leave');await p.reload();await tap('go-proof');await tap('scene:review');
  const view=p.locator('dialog[open]');
  assert.match(await view.innerText(),/您想坐哪儿/);
  assert.doesNotMatch(await view.innerText(),/我想坐外面|坐里面吧/);
  await view.locator('[data-review=compare]').click();
  assert.match(await view.innerText(),/我想坐外面/);
  await snap('seating-return');
  if(width===320)assert.equal(requests.length,0);
  assert.deepEqual(errors,[]);
  console.log(width,'typed and manual choices, keyboard, retry, reload, saved seating reply and later recall passed');
 }finally{await ctx.close()}
}
async function deeper(b,width){
 const ctx=await b.newContext({viewport:{width,height:width===320?568:844},serviceWorkers:'block',hasTouch:true,isMobile:true});
 const p=await ctx.newPage(),errors=[],audio=[];
 p.on('request',req=>{if(req.url().endsWith('.mp3'))audio.push(req.url())});
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(8000);
 const wait=()=>p.waitForFunction(()=>!document.querySelector('#app[aria-busy=true]'));
 const tap=async k=>{await p.locator('[data-action="'+k+'"]').first().click();await wait()};
 const snap=async name=>{
  await p.screenshot({path:path.join(output,width+'-'+name+'.png'),fullPage:name!=='topics',animations:'disabled'});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
 };
 try{
  await p.goto('http://127.0.0.1:'+server.address().port+'/apps/web/');
  await p.locator('[name=onboard-focus][value=beginner]').check();
  await p.locator('.goals summary').click();
  await p.getByLabel('Travel',{exact:true}).check();await tap('onboard-focus');
  await p.getByRole('heading',{name:'Catch a taxi'}).waitFor();
  await tap('go-settings');
  if(width===320)await tap('theme');
  await tap('edit-topics');
  await p.getByLabel('Travel',{exact:true}).uncheck();
  await p.getByLabel('Food & shopping',{exact:true}).check();
  await snap('topics');
  await p.locator('dialog [value=save]').click();
  await p.locator('[data-action=edit-topics]').filter({hasText:'Food & shopping'}).waitFor();
  await p.reload();await p.getByRole('heading',{name:'Order coffee'}).waitFor();
  if(width===320)await tap('sound-quiet');
  await tap('scene-preview');await tap('scene:pick:unsure');await tap('scene:compare');
  await tap('scene:more');await snap('follow');
  assert.match(await p.locator('.utterance').innerText(),/在这儿喝还是带走/);
  assert.equal(await p.locator('.own').count(),0);
  await tap('scene:follow-help');await tap('scene:follow-compare');
  await tap('scene:second:coffee');
  await p.locator('dialog textarea').fill('在这儿喝，谢谢。');
  await p.locator('dialog [value=save]').click();
  await p.locator('.personal-line').waitFor();await snap('personal');
  if(width!==320)await p.route('**/*.mp3',route=>route.abort());
  await tap('scene:more');
  if(width!==320){
   await p.getByText('Anything else?',{exact:true}).waitFor();
   await p.unroute('**/*.mp3');
  }
  await p.reload();await tap('scene:resume');
  assert.match(await p.locator('.follow-label').innerText(),/3 of 3/);
  if(width!==320)await p.getByText('Anything else?',{exact:true}).waitFor();
  await tap('scene:follow-compare');await snap('last');
  await tap('scene:practice');await p.locator('.word-face').waitFor();
  await tap('pause');await tap('go-proof');
  await p.locator('details.kept > summary').first().click();
  assert.match(await p.locator('.saved-reply').innerText(),/在这儿喝，谢谢。/);
  await tap('scene:second:coffee');await p.locator('dialog textarea').fill('');
  await p.locator('dialog [value=save]').click();await p.locator('.saved-reply').waitFor({state:'detached'});
  await p.reload();await tap('go-proof');assert.equal(await p.locator('.saved-reply').count(),0);
  if(width===320)assert.equal(audio.length,0);
  else assert(audio.length>0);
  assert.deepEqual(errors,[]);
  console.log(width,'topics, three turns, resume and private reply removal passed');
 }catch(e){console.log((await p.locator('body').innerText()).slice(0,820));throw e}
 finally{await ctx.close()}
}
async function listeningReturn(b){
 const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',timezoneId:'UTC'});
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(8000);
 const wait=()=>p.waitForFunction(()=>!document.querySelector('#app[aria-busy=true]'));
 const tap=async key=>{await p.locator('[data-action="'+key+'"]').first().click();await wait()};
 try{
  await p.clock.setFixedTime(new Date('2026-01-01T10:00:00Z'));
  await p.goto('http://127.0.0.1:'+server.address().port+'/apps/web/');
  await tap('onboard-skip');
  for(const returning of [false,true]){
   if(returning){
    await p.clock.setFixedTime(new Date('2026-01-10T11:00:00Z'));
    await p.reload();
   }
   await p.getByRole('heading',{name:'Order coffee'}).waitFor();
   await tap('scene-preview');
   const sugar=p.getByRole('button',{name:'Sugar',exact:true});
   await sugar.waitFor();
   assert.equal(await p.locator('.utterance').count(),0);
   if(!returning)await tap('scene:transcript');
   await sugar.click();await wait();
   if(returning){
    await tap('scene:help');await p.reload();await tap('scene:resume');
    await p.locator('.utterance').waitFor();
   }
   await tap('scene:compare');await tap('scene:more');await tap('scene:follow-compare');await tap('scene:more');
   if(returning){
    assert.match(await p.locator('.follow-label').innerText(),/New wording/);
    assert.match(await p.locator('.utterance').innerText(),/还有别的需要吗/);
    assert.match(await p.locator('.intention').innerText(),/your own reply/);
    assert.doesNotMatch(await p.locator('main').innerText(),/不用了，多谢/);
   }
   await tap('scene:follow-compare');
   if(!returning){
    await tap('scene:third:coffee');await p.locator('dialog textarea').fill('不用了，多谢。');
    await p.locator('dialog [value=save]').click();await p.locator('.personal-line').waitFor();await wait();
   }
   assert.match(await p.locator('.personal-line').innerText(),/不用了，多谢/);
   await tap('scene:practice');
   await p.locator('.tile-builder').waitFor();
   if(!returning)await p.getByText('Playback finished.',{exact:true}).waitFor();
   for(const word of ['要','加','糖','吗']){
    await p.getByRole('button',{name:word,exact:true}).click();await wait();
   }
   await tap('confirm');await tap('next');await tap('scene:reflect');await tap('scene:remembered');
   const result=await p.locator('.takeaway').innerText();
   assert.match(result,returning?/Last time you opened the transcript.*first listen/:/in writing/);
   assert.equal(result.includes('day or more'),returning);
   if(!returning){
    await tap('scene:finish');
    await p.getByRole('heading',{name:'Finish a meal'}).waitFor();
   }else{
    await tap('scene:journal');await p.reload();await tap('go-proof');
    await p.locator('details.kept > summary').first().click();
    assert.equal(await p.locator('details.kept .takeaway').first().innerText(),result);
   }
  }
  assert.deepEqual(errors,[]);
  console.log('Transcript, listening reconstruction, later return and saved topic evidence passed');
 }catch(e){console.log((await p.locator('body').innerText()).slice(0,800));throw e}
 finally{await ctx.close()}
}
async function storage(b){
 const ctx=await b.newContext({serviceWorkers:'block'});
 try{
  const page=await ctx.newPage();
  await page.goto('http://127.0.0.1:'+server.address().port+'/apps/web/');
  const result=await page.evaluate(async()=>{
   const {LocalStore}=await import('/build/packages/local-storage/index.js');
   const a=await LocalStore.open('test-account-one'),b=await LocalStore.open('test-account-two');
   const other=await LocalStore.open('test-account-one');
   const value={revision:0,journal:{visits:[],personal:[{scene:'coffee',example:'不用谢谢'}]}};
   await a.commit(0,value);
   let stale=false;
   try{await other.commit(0,{revision:0})}catch(e){stale=e.message.includes('Another tab')}
   const isolated=!await b.load(),saved=(await other.load()).journal.personal[0].example;
   a.close();b.close();other.close();
   return {stale,isolated,saved};
  });
  assert.deepEqual(result,{stale:true,isolated:true,saved:'不用谢谢'});
  console.log('IndexedDB isolation and stale writes passed');
 }finally{await ctx.close()}
}
async function accessibility(b){
 const ctx=await b.newContext({viewport:{width:320,height:568},serviceWorkers:'block',reducedMotion:'reduce'});
 const p=await ctx.newPage();p.setDefaultTimeout(6000);
 const tap=async name=>{await p.locator('[data-action="'+name+'"]').first().click();await p.waitForFunction(()=>!document.querySelector('#app[aria-busy=true]'))};
 const check=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
 try{
  await p.route('**/*.mp3',route=>route.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/apps/web/');
  await tap('onboard-skip');
  await p.addStyleTag({content:'html{font-size:125%}'});
  await check();await tap('browse-scenes');
  assert(await p.evaluate(()=>!!document.activeElement.closest('dialog')));
  await p.locator('[data-index="59"]').click();
  await p.getByRole('heading',{name:'Discuss growth'}).waitFor();
  await tap('scene-preview');
  await p.getByText('Audio unavailable.',{exact:false}).first().waitFor();
  await check();
  await tap('scene:pinyin');
  assert.match(await p.locator('small[lang=zh-Latn]').innerText(),/[āēōīūáéíóúàèìòùǐǎǒěǔ]/i);
  await check();
  assert.equal(await p.locator('.utterance').evaluate(el=>getComputedStyle(el).animationName),'none');
  await tap('scene:pick:unsure');await tap('scene:show');await check();
  await tap('scene:edit:growth');
  assert(await p.locator('textarea').evaluate(el=>el===document.activeElement));
  await p.setViewportSize({width:320,height:350});
  await p.locator('textarea').fill('学习中文');
  await p.locator('dialog [value=save]').click();
  await p.locator('.personal-line').waitFor();
  await p.setViewportSize({width:320,height:568});await check();
  await tap('scene:pause');await tap('scene:leave');
  await tap('go-proof');await p.locator('details.kept > summary').press('Enter');
  p.once('dialog',d=>d.accept());await tap('scene:delete:growth');
  assert.equal(await p.locator('.personal-line').count(),0);
  console.log('Audio fallback, 125% text, keyboard, dialog focus, reduced motion and deletion passed');
 }finally{await ctx.close()}
}
async function upgrade(b){
 generation=1;
 const ctx=await b.newContext({viewport:{width:390,height:844}});
 const p=await ctx.newPage();p.setDefaultTimeout(15000);
 ctx.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())});p.on('pageerror',e=>console.log(e.message));
 ctx.on('requestfailed',r=>console.log(r.failure().errorText,r.url()));
 const tap=async name=>{await p.locator('[data-action="'+name+'"]').first().click();await p.waitForFunction(()=>!document.querySelector('#app[aria-busy=true]'))};
 try{
  await p.goto('http://127.0.0.1:'+server.address().port+'/apps/web/');
  await p.evaluate(async()=>{const reg=await navigator.serviceWorker.register('./sw.js');return reg.scope});
  await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await tap('onboard-skip');await tap('scene-preview');
  await p.locator('.pick').first().waitFor();
  const options=await p.locator('.pick').allTextContents();
  generation=2;
  await p.evaluate(async()=>{
   const reg=await navigator.serviceWorker.ready;
   const claimed=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(true),{once:true}));
   await reg.update();return claimed;
  });
  assert.equal(await p.getAttribute('body','data-generation'),'1');
  assert.deepEqual(await p.locator('.pick').allTextContents(),options);
  await ctx.setOffline(true);await p.reload();
  assert.equal(await p.getAttribute('body','data-generation'),'2');
  await tap('scene:resume');
  assert.deepEqual(await p.locator('.pick').allTextContents(),options);
  await tap('scene:listen:coffee');
  await p.waitForFunction(()=>!document.querySelector('.sounds'));
  assert.equal(await p.locator('.utterance').count(),0);
  await tap('scene:pick:unsure');await tap('scene:show');await tap('scene:practice');
  await p.locator('.word-face').waitFor();
  console.log('Two shell generations, uninterrupted exchange, offline audio and practice passed');
 }finally{generation=0;await ctx.close()}
}
async function hostedBuild(b){
 hosted=true;
 const ctx=await b.newContext();
 try{
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://**',r=>r.abort());
  await p.goto('http://127.0.0.1:'+server.address().port+'/apps/web/');
  await p.waitForFunction(()=>navigator.serviceWorker.controller&&document.querySelector('#app').innerText.length>25);
  const urls=await p.evaluate(async()=>{const cache=await caches.open((await caches.keys()).find(k=>k.startsWith('pin-local-')));return (await cache.keys()).map(r=>r.url)});
  assert(urls.some(u=>u.endsWith('main.js')));
  assert(urls.every(u=>u.startsWith('http://127.0.0.1:')&&!u.includes('/auth/')));
  assert.deepEqual(errors,[]);
  const tap=async action=>p.locator('[data-action="'+action+'"]').first().click({timeout:7000});
  if(await p.locator('.exchange-flow').count())await tap('scene:signin');
  await tap('account-preview');
  await tap('scene:pick:unsure');await tap('scene:compare');await tap('scene:more');
  await tap('scene:follow-compare');await tap('scene:more');await tap('scene:follow-compare');
  assert.equal(await p.locator('.entry-editor,[data-action^="scene:edit"],[data-action="scene:practice"]').count(),0);
  await p.locator('[data-action="scene:signin"]').last().click();
  await p.locator('#account-form').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Hosted sample replay, sign-in return and cache with external requests blocked passed',urls.length);
 }finally{hosted=false;await ctx.close()}
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true});
 try{if(process.argv.includes('branching'))for(const width of [390,320])await branching(b,width);if(process.argv.includes('deeper'))for(const width of [390,320])await deeper(b,width);if(process.argv.includes('listening'))await listeningReturn(b);if(process.argv.includes('storage'))await storage(b);if(process.argv.includes('a11y'))await accessibility(b);if(process.argv.includes('hosted'))await hostedBuild(b);if(process.argv.includes('upgrade'))await upgrade(b);for(const size of sizes)if(!process.argv[2]||process.argv.slice(2).includes(String(size[0])))await inspect(b,size)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.closeAllConnections()||server.close());
