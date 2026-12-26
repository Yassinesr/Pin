// Run against the compiled app with Playwright available to Node.
const {chromium}=require(process.env.PIN_PLAYWRIGHT||'playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const assert=require('node:assert/strict');
const base=process.cwd();
const hosted=process.argv.includes('hosted');
const server=http.createServer((req,res)=>{
 let file=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(file.endsWith('/'))file+='index.html';
 if(!/^\/(apps\/web|build\/apps\/web|build\/packages\/learning-engine|build\/packages\/local-storage)\//.test(file)||file.includes('..')){res.writeHead(404);res.end();return}
 const full=path.join(base,hosted?'build/amplify-site':'',file);
 if(!fs.existsSync(full)){res.writeHead(404);res.end();return}
 const mime={html:'text/html',css:'text/css',js:'text/javascript',json:'application/json',webp:'image/webp',wasm:'application/wasm',mp3:'audio/mpeg',svg:'image/svg+xml',ttf:'font/ttf'};
 res.setHeader('Content-Type',mime[file.split('.').at(-1)]||'application/octet-stream');
 res.setHeader('cache-control','no-store');
 fs.createReadStream(full).pipe(res);
});

(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const home='http://127.0.0.1:'+server.address().port+'/apps/web/';
const errors=[];
const run=async (name,fn,opts={})=>{
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',...opts});p.setDefaultTimeout(10000);
 p.on('pageerror',err=>errors.push(name+':'+err.message));
 const btn=act=>p.locator('[data-action="'+act+'"]').first(),idle=()=>p.waitForFunction(()=>!document.querySelector('#app[aria-busy=true]'));
 const tap=async act=>{await btn(act).click();await idle()};
 const press=async (k,type='step')=>{await p.locator('[data-'+type+'="'+k+'"]').first().click();await idle()};
 const state=()=>p.evaluate(()=>new Promise(resolve=>{
 const req=indexedDB.open('pin-local-draft-v3');req.onsuccess=()=>{const db=req.result; const s=db.transaction('guest','readonly').objectStore('guest').get('snapshot');s.onsuccess=()=>{resolve(s.result);db.close()}}}));
 const enter=async()=>{await p.goto(home);await tap('onboard-skip')};
 const hide=async()=>p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
 const log=(...s)=>console.log(name,...s);
 try{await fn({p,btn,idle,tap,press,state,enter,hide,log});log('passed')}catch(e){log('FAILED',e.message.slice(0,330), (await p.locator('body').innerText()).slice(0,240));errors.push(name+' check incomplete')}finally{await p.close()}
};
try{

const init=async p=>p.addInitScript(()=>{
 window.testTracks=[];window.plays=0;
 const native=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
 navigator.mediaDevices.getUserMedia=async opts=>{const stream=await native(opts);window.testTracks.push(...stream.getTracks());return stream};
 HTMLMediaElement.prototype.play=function(){window.plays++;return Promise.reject(Error('failed test device'))};
 Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel(){},speak(u){window.plays++;u.onerror?.({error:'synthesis-failed'})}}});
});

if(hosted){
 await run('recover interrupted module and course downloads',async({p})=>{
  let interrupted=false,damaged=false;
  await p.route('https://**',route=>route.abort());
  await p.route('**/main.js',route=>{
   if(interrupted)return route.continue();
   interrupted=true;return route.abort('connectionreset');
  });
  await p.route('**/course-*.bin',route=>{
   if(damaged)return route.continue();
   damaged=true;return route.fulfill({status:200,body:'truncated'});
  });
  await p.goto(home);
  await p.locator('#app button').first().waitFor();
  assert(interrupted&&damaged);
  assert.equal(await p.locator('#app').count(),1);
 });
 await run('show a retry when the entry script stays offline',async({p})=>{
  await p.route(/main\.js(\?.*)?$/,route=>route.abort());
  await p.goto(home);
  await p.getByText(/could not download/).waitFor();
  assert(await p.getByRole('link',{name:'Try again'}).isVisible());
 });
 await run('hosted cold start and offline reload',async({p,log})=>{
  await p.route('https://**',route=>route.abort());
  await p.goto(home);
  await p.locator('#app button').first().waitFor();
  const metrics=await p.evaluate(()=>({
   ready:Math.round(performance.now()),
   downloads:performance.getEntriesByType('resource').filter(e=>/course-.*bin$|main.js$/.test(e.name)).map(e=>e.encodedBodySize)
  }));
  log(metrics);
  assert.equal(metrics.downloads.length,4);
  assert(metrics.downloads.every(bytes=>bytes>0));
  assert(metrics.downloads.reduce((sum,bytes)=>sum+bytes,0)<9000000);
  await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  await p.context().setOffline(true);
  await p.reload();
  await p.locator('#app button').first().waitFor();
 },{serviceWorkers:'allow'});
}else{
 const openContext=async(tap,press,mode)=>{
  await tap('go-explore');await tap('contexts');await press(mode);
 };
 const openStudio=async(p,tap,press)=>{
  await tap('go-explore');
  await p.locator('summary').filter({hasText:'Listen and speak'}).click();
  await tap('dialogue');await p.locator('#scenario').selectOption('0');await press('start','turn');
 };
 await run('failed playback and transcript give no listening marks',async({p,tap,press,enter,state})=>{
  await init(p);await enter();await openContext(tap,press,'listening');
  for(let i=0;i<6;i++){
   await press('play');
   await p.getByText(/Audio unavailable/).waitFor();
   assert(!await p.locator('#choices').isVisible());
   await press('hint');await press('choice0');
   await p.getByText(/no listening score/).waitFor();
   await press('next');
   if(i===4){await p.getByText('No scored turns').waitFor();await press('menu');await press('listening')}
  }
  assert.equal((await state()).preferences.contexts?.length??0,0);
 });
 await run('only completion unlocks listening and stale completion cannot unlock a new turn',async({p,tap,press,enter,state})=>{
  await init(p);await enter();
  await p.evaluate(()=>{
   HTMLMediaElement.prototype.play=function(){window.finish=()=>this.onended();return Promise.resolve()};
   speechSynthesis.speak=u=>{window.finish=()=>u.onend()};
  });
  await openContext(tap,press,'listening');await press('play');
  assert(!await p.locator('#choices').isVisible());
  await press('skip');await press('next');await p.evaluate(()=>window.finish());
  assert(!await p.locator('#choices').isVisible());
  await press('play');await p.evaluate(()=>window.finish());await press('choice0');
  await p.locator('[data-step=next]').waitFor();
  const marks=(await state()).preferences.contexts;
  assert.equal(marks.length,1);assert.equal(marks[0].help,false);
 });
 await run('quiet feedback and protected restore',async({p,tap,press,enter,state})=>{
  await init(p);await enter();await tap('sound-quiet');await openContext(tap,press,'sentence');await press('choice0');
  await p.locator('[data-step=next]').waitFor();
  assert.equal(await p.locator('[data-step=play]').count(),0);
  assert.equal(await p.evaluate(()=>window.plays),0);
  await press('close');await tap('go-settings');
  assert(await p.locator('#restore').isDisabled());await p.reload();await tap('go-settings');
  assert(await p.locator('#restore').isDisabled());
  assert.equal((await state()).preferences.contexts.length,1);
 });
 await run('empty journal and canceled restore',async({p,tap,enter,state})=>{
  await enter();await tap('go-settings');
  const download=p.waitForEvent('download');await tap('export');
  const file=await (await download).path();
  await tap('go-today');await tap('scene-preview');await tap('scene:pause');await tap('scene:leave');await tap('go-settings');
  const input=p.locator('#restore'),before=await state();assert(await input.isEnabled());
  for(let i=0;i<2;i++){
   const prompt=p.waitForEvent('dialog',{timeout:5000});
   await input.setInputFiles(file);
   const dialog=await prompt;assert.equal(dialog.type(),'confirm');await dialog.dismiss();
   assert.deepEqual(await state(),before);
  }
  const accepted=p.waitForEvent('dialog',{timeout:5000});
  await input.setInputFiles(file);await (await accepted).accept();
  await p.locator('[data-action=scene-preview]').first().waitFor();
  assert.equal((await state()).journal?.visits.length??0,0);
 });
 for(const studio of [false,true])for(const pending of [false,true]){
  await run((studio?'studio':'context')+(pending?' delayed grant':' active capture'),async({p,tap,press,enter,hide})=>{
   await init(p);await enter();
   if(studio)await openStudio(p,tap,press);else await openContext(tap,press,'speaking');
   if(pending)await p.evaluate(()=>{
    const get=navigator.mediaDevices.getUserMedia;
    navigator.mediaDevices.getUserMedia=async arg=>{await new Promise(r=>window.grant=r);return get(arg)};
   });
   const key=studio?'turn':'step';
   await press('record',key);
   if(!pending)await p.locator('[data-'+key+'=end]').waitFor();
   await hide();
   if(pending)await p.evaluate(()=>window.grant());
   await p.waitForFunction(()=>window.testTracks.length&&window.testTracks.every(t=>t.readyState==='ended'));
   await press('close',key);
  });
 }
 await run('requests to repeat leave two real replies available',async({p,tap,press,enter,state})=>{
  await init(p);await enter();await openStudio(p,tap,press);
  const send=async value=>{await p.locator('#reply').fill(value);await press('send','turn')};
  await send('我没听懂，请重复。');await send('我没听懂，请重复。');
  assert.equal(await p.locator('dialog progress').getAttribute('value'),'0');
  assert.equal((await state()).preferences.talk?.length??0,0);
  await send('我要一杯拿铁');await send('中杯就行');await press('yes','turn');
  await p.locator('dialog').waitFor({state:'hidden'});
  const [mark]=(await state()).preferences.talk;
  assert.equal(mark.turns,2);assert.equal(mark.spoken,0);assert(mark.help>=2);
 });
 await run('polite clarification and speed requests never finish Studio',async({p,tap,press,enter,state})=>{
  await init(p);await enter();await openStudio(p,tap,press);
  for(const line of ['请说慢一点。','你能再说一遍吗？','麻烦您再说一遍。']){
   await p.locator('#reply').fill(line);await press('send','turn');
   assert.equal(await p.locator('dialog progress').getAttribute('value'),'0');
   assert.equal((await state()).preferences.talk?.length??0,0);
   assert.match(await p.locator('dialog').innerText(),/您喝点什么/);
  }
  assert.match(await p.locator('dialog').innerText(),/我想喝/);
 });
 await run('skipped placement preserves estimate labels',async({p,tap,press,enter})=>{
  await enter();await tap('sound-quiet');await tap('go-explore');
  await p.locator('summary').filter({hasText:'Check my level'}).click();
  await tap('placement');await press('2','pick');
  for(let i=0;i<6;i++)await press('pass','pick');
  await press('save','pick');await tap('go-proof');
  await p.locator('summary').filter({hasText:'Practice by skill'}).click();
  const text=await p.locator('.capabilities').first().innerText();
  assert.equal(text.match(/Starting estimate/g)?.length,7);
 });
 const cafe=async(tap,enter)=>{
  await enter();await tap('sound-quiet');await tap('scene-preview');await tap('scene:pick:unsure');
  await tap('scene:compare');await tap('scene:more');
 };
 await run('due review preserves both models for a silent or ambiguous answer',async({p,tap,enter,press})=>{
  await p.clock.setFixedTime(new Date('2026-12-01T10:00:00Z'));
  await cafe(tap,enter);await p.locator('textarea').fill('我想在店里喝。');await tap('scene:follow-compare');
  await tap('scene:queue');await tap('scene:pause');await tap('scene:leave');
  await p.clock.setFixedTime(new Date('2026-12-03T10:00:00Z'));
  await p.reload();await tap('go-proof');
  for(const [answer,count] of [['',2],['麻烦给我个座位。',2],['我不想带走。',1],['我带走。',1]]){
   await tap('scene:review');
   assert.equal(await p.locator('dialog .utterance.own').count(),0);
   await p.locator('dialog textarea').fill(answer);await press('compare','review');
   const answers=p.locator('dialog .utterance.own');
   assert.equal(await answers.count(),count);
   if(count===2||answer!=='我带走。')assert.match((await answers.allInnerTexts()).join(' '),/在这儿喝/);
   if(count===2||answer==='我带走。')assert.match((await answers.allInnerTexts()).join(' '),/我带走/);
   assert(await p.locator('[data-review=yes]').isVisible());
   assert.equal(await p.locator('dialog [data-local-speech]').count(),0);
   await press('close','review');
  }
 });
 await run('late Mandarin voice unlocks normal and slow playback without replacing a draft',async({p,tap,enter,btn})=>{
  await init(p);
  await p.addInitScript(()=>{
   const local={lang:'zh-CN',localService:true},synth=window.speechSynthesis;
   const events=new EventTarget();
   synth.addEventListener=events.addEventListener.bind(events);
   synth.removeEventListener=events.removeEventListener.bind(events);
   window.lines=[];
   synth.speak=u=>{window.lines.push([u.text,u.rate,u.voice===local]);u.onend()};
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
   window.readyVoice=()=>{synth.getVoices=()=>[local];events.dispatchEvent(new Event('voiceschanged'))};
  });
  await enter();await tap('scene-preview');await tap('scene:pick:unsure');await tap('scene:compare');await tap('scene:more');
  await p.locator('textarea').fill('private');
  assert(!await btn('scene:device-question').isVisible());
  await p.evaluate(()=>window.readyVoice());
  await tap('scene:device-question');await tap('scene:device-slow');
  assert.equal(await p.locator('textarea').inputValue(),'private');
  assert.deepEqual(await p.evaluate(()=>window.lines),[['在这儿喝还是带走？',1,true],['在这儿喝还是带走？',.75,true]]);
  await tap('scene:follow-compare');await tap('scene:device-second');
  assert.deepEqual(await p.evaluate(()=>window.lines.at(-1)),['在这儿喝。',1,true]);
  assert.equal(await p.locator('.reply-paths [aria-pressed=true]').count(),0);
 });
 await run('neutral choice survives reload and recall hides the saved answer',async({p,tap,enter})=>{
  await cafe(tap,enter);await p.locator('textarea').fill('可以在这儿喝吗？');await tap('scene:follow-compare');
  await p.reload();await tap('scene:resume');
  assert.equal(await p.locator('.reply-paths [aria-pressed=true]').count(),0);
  await tap('scene:alternate-next');await p.locator('textarea').fill('我想坐外面。');await tap('scene:follow-compare');
  await tap('scene:alternate:coffee');await p.locator('dialog [value=save]').click();await p.locator('.personal-line').waitFor();
  await tap('scene:queue');await tap('scene:pause');await tap('scene:leave');await tap('go-proof');
  assert(!((await p.locator('main').innerText()).includes('我想坐外面')));
  await p.locator('details.kept summary').first().click();
  assert((await p.locator('main').innerText()).includes('我想坐外面'));
 });
 await run('practice includes requested help on both follow-ups',async({p,tap,btn,enter})=>{
  await cafe(tap,enter);await tap('scene:follow-help');await tap('scene:follow-compare');await tap('scene:more');
  await tap('scene:follow-help');await tap('scene:follow-compare');await tap('scene:practice');
  if(await btn('intro-next').count())await tap('intro-next');
  await p.locator('input[type=radio]').first().check();await tap('confirm');
  assert(await btn('jump-to-replies').isVisible());
  assert(await btn('jump-to-replies').evaluate(b=>b.getBoundingClientRect().bottom<=innerHeight));
  await tap('jump-to-replies');
  assert(await p.evaluate(()=>document.activeElement===document.querySelector('.scene-drills summary')));
  assert(await p.evaluate(()=>document.querySelector('.actions').getBoundingClientRect().top>=document.querySelector('.scene-drills').getBoundingClientRect().bottom));
  const cards=p.locator('.scene-drills details');assert.equal(await cards.count(),2);
  await cards.first().locator('summary').click();assert.match(await cards.first().innerText(),/在这儿喝/);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 },{viewport:{width:320,height:660}});
}
assert.deepEqual(errors,[]);
}finally{console.log('Errors',errors);await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
