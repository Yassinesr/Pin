import {deviceVoice,recordingFor} from './mandarin-voice.js';
import {gapFeedback} from './gap-feedback.js';
import {orderFeedback} from './order-feedback.js';
import {bank,words,modes,framesById,chooseContextItem,type Mark,type Skill} from '../../packages/learning-engine/contexts.js';
import {bands} from '../../packages/learning-engine/course.js';
import {escapeText as esc,pronunciation} from './onboarding.js';
export function credit(i:number){
 const [, ,a,b,c,d]=bank.pairs[i];
 const link=(id:string,name:string)=>'<a target="_blank" rel="noopener noreferrer" href="https://tatoeba.org/en/sentences/show/'+id+'">'+esc(name)+' #'+id+'</a>';
 return '<small>Adapted from Tatoeba · '+link(c,d)+' &amp; '+link(a,b)+' · <a target="_blank" rel="noopener noreferrer" href="https://creativecommons.org/licenses/by/2.0/fr/">CC BY 2.0 FR</a></small>';
}
const button=(key:string,label:string,primary=false)=>'<button data-step="'+key+'" class="'+(primary?'primary':'secondary')+'">'+esc(label)+'</button>';
const names=['Read for meaning','Listen for meaning','Build a sentence','Fill the gap','Respond aloud'];
const audioUrl=(i:number)=>{const src=document.getElementById('snd-'+i)?.textContent;return src?'data:audio/mpeg;base64,'+src:''};
export function contexts(p:{level:(k:string)=>number;save:(m:Mark)=>Promise<boolean>;log:()=>readonly Mark[];known:Set<string>;pinyin:boolean;quiet:boolean;focus:string}){
 const d=document.createElement('dialog');d.className='speech contexts';d.setAttribute('aria-label','In context');document.body.append(d);d.showModal();
 let player:HTMLAudioElement|undefined,step=0,score=0,scored=0,auto=false,epoch=0,playback=0;
 function silence(){playback++;player?.pause();player=undefined;window.speechSynthesis?.cancel()}
 let stream:MediaStream|undefined,rec:MediaRecorder|undefined,url='';
 function stop(){
  epoch++;silence();
  if(rec?.state==='recording')rec.stop();
  stream?.getTracks().forEach(t=>t.stop());rec=undefined;
  if(url)URL.revokeObjectURL(url);url='';
 }
 function interrupt(){
  stop();
  const mic=d.querySelector('#mic');
  if(mic)mic.innerHTML=button('record','Record my reply');
 }
 const hide=()=>{if(document.hidden)interrupt()};
 document.addEventListener('visibilitychange',hide);
 window.addEventListener('pagehide',interrupt);
 d.onclose=()=>{stop();document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',interrupt);d.remove()};
 const py=(s:string)=>pronunciation(s,p.pinyin);
 function screen(title:string,body:string){
  d.innerHTML='<header><b>'+esc(title)+'</b>'+button('close','Close')+'</header>'+body+'<p role="status"></p>';d.scrollTop=0;
 }
 const message=(v:string)=>d.querySelector('[role=status]')!.textContent=v;
 function play(id:number,text:string,completed?:()=>void){
  if(p.quiet||document.hidden)return;
  silence();
  const ticket=playback;
  const done=(ok:boolean)=>{
   if(ticket!==playback||!d.open||document.hidden)return;
   playback++;
   message(ok?'Playback finished.':'Audio unavailable. Try again or use the transcript.');
   if(ok)completed?.();
  };
  message('Playing…');
  const src=recordingFor(text)??audioUrl(id);
  try{
   if(src){
    const a=player=new Audio(src);
    a.onended=()=>done(true);a.onerror=()=>done(false);
    void a.play().catch(()=>done(false));
   }else if(window.speechSynthesis){
    const voice=deviceVoice(text);
    voice.onend=()=>done(true);voice.onerror=()=>done(false);speechSynthesis.speak(voice);
   }else done(false);
  }catch{done(false)}
 }
 const allowed=modes.filter(k=>!p.quiet||!['listening','speaking'].includes(k));
 function recommend(){
  const recent=p.log().slice(-20);
  return [...allowed].sort((a,b)=>weight(a)-weight(b))[0];
  function weight(k:Skill){
   const attempts=recent.filter(x=>x.skill===k);
   return p.level(k)*.55+attempts.reduce((n,x)=>n+(x.correct&&!x.help?1:.25),0)+(recent.at(-1)?.skill===k?3:0)
    -(k==='construction'&&p.level('sentence')>p.level(k)?1:0);
  }
 }
 function menu(){
  stop();step=score=scored=0;auto=false;
  screen('In context','<h2>Use what you know</h2><p>Five turns, adjusted after each answer.</p>'+button('auto','Start five turns',true)+
   allowed.map(k=>button(k,names[modes.indexOf(k)]+' · '+bands[p.level(k)])).join('')+
   '<details><summary>Browse the collection</summary><select aria-label="Collection"><option>Sentences</option><option>Grammar</option><option>Situations</option></select><input placeholder="Find Chinese or English" aria-label="Find examples"><div id="results"></div></details>'+
   '<small>Supplementary examples · Community translations from Tatoeba via ManyThings, simplified and segmented. Grammar labels are automatic. Synthetic audio · AISHELL-3 via icefall. Speaking is a self-check.</small>');
  const select=d.querySelector('select')!,input=d.querySelector('input')!;
  function results(start=0){
   const q=input.value.trim().toLowerCase(),n=select.selectedIndex;
   const rows=[bank.pairs,bank.frames,bank.roles][n];
   let html='',count=0;
   for(let i=start;i<rows.length;i++){
    const text=n===1?bank.frames[i][1]:rows[i].slice(0,2).join(' · ');
    if(n===2&&p.quiet)continue;
    if(!text.toLowerCase().includes(q))continue;
    if(count++===15){html+=button('more'+i,'More results');break}
    html+=button('pick'+n+'-'+i,n===0?rows[i][0]:text);
   }
   d.querySelector('#results')!.innerHTML=html||'No matches';
  }
  select.onchange=input.oninput=()=>results();results();
  d.onclick=e=>{
   const a=(e.target as HTMLElement).dataset.step;if(!a)return;
   if(a==='close')return d.close();
   if(a.startsWith('more'))return results(+a.slice(4));
   if(a.startsWith('pick')){
    const [n,i]=a.slice(4).split('-').map(Number);
    return turn(n===0?'sentence':n===1?'grammar':'speaking',n===1?bank.frames[i][2][0]:i,n===1?i:undefined);
   }
   auto=a==='auto';turn(auto?recommend():a as Skill);
  };
 }
 function turn(skill:Skill,pick?:number,frame?:number){
  stop();
  const role=skill==='speaking',listen=skill==='listening',build=skill==='construction',gap=skill==='grammar';
  if(role)void window.PinMandarinASR?.preload?.();
  const id=pick??chooseContextItem(skill,p.level(skill),p.log(),p.known,Date.now(),step===0?p.focus:'');
  const band=role?Math.floor(id%10*.4):Math.floor(id/3750);
  const [zh,en]=role?bank.roles[id].slice(1):bank.pairs[id];
  const clip=role?17000+2*id:id;
  const f=gap?bank.frames[frame??framesById.get(id)![step%framesById.get(id)!.length]]:undefined;
  const correct=f?.[0]??en;
  const tiles=words(id),picked:number[]=[];
  let help=pick!==undefined,heard=0,finished=false,started=performance.now();
  const options=[correct];
  for(let j=1;options.length<4&&j<1100;j++){
   const v=f?bank.frames[(j*31+id)%bank.frames.length][0]:bank.pairs[(id+37*j)%bank.pairs.length][1];
   if(!options.includes(v))options.push(v);
  }
  function shuffle<T>(a:T[]){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[j],a[i]]=[a[i],a[j]]}return a}
  shuffle(options);
  const order=shuffle(tiles.map((_,i)=>i));
  function tileHtml(){return '<article lang="zh-Hans">'+(picked.map(i=>tiles[i]).join('')||'…')+'</article><div class="chips">'+order.filter(i=>!picked.includes(i)).map(i=>button('tile'+i,tiles[i])).join('')+'</div>'+ (picked.length?button('undo','Undo'):'')+(picked.length===tiles.length?button('check','Check order',true):'')}
  const line=(s:string)=>'<b lang="zh-Hans">'+esc(s)+'</b>'+py(s);
  const prompt=role?bank.roles[id][0]:names[modes.indexOf(skill)];
  screen(bands[band]+' · '+(step+1)+' / 5','<progress max="5" value="'+step+'"></progress><h2>'+prompt+'</h2>'+
   (role||listen?button('play','Hear the prompt',true):build?'<article>'+esc(en)+'</article>':gap?'<article><b lang="zh-Hans">'+zh.replace(correct,'＿＿')+'</b>'+esc(en)+'</article>':'<article>'+line(zh)+'</article>')+
   '<div id="hint"></div>'+button('hint',listen||role?'Show transcript':'Give me a hint')+
   (role?'<p>Answer in your own words. Compare with one possible reply.</p><div id="mic">'+button('record','Record my reply')+'</div>'+button('compare','Compare my reply'):build?'<div id="tiles">'+tileHtml()+'</div>':'<div id="choices" '+(listen?'hidden':'')+'>'+options.map((v,i)=>button('choice'+i,v)).join('')+'</div>')+button('skip','Not sure')+button('menu','Change activity'));
  async function finish(pass:boolean,skip=false){
   if(finished)return;finished=true;
   silence();
   if(role&&!heard)help=true;
   const unscored=skip||listen&&!heard;
   const mark={skill,id,band,correct:pass,help:help||skip,at:new Date().toISOString(),ms:Math.min(600000,Math.round(performance.now()-started))};
   d.querySelectorAll('button').forEach(b=>b.disabled=true);
   const saved=unscored?false:await p.save(mark);
   if(!d.open)return;
   step++;if(saved){scored++;if(pass&&!mark.help)score++}
   const review=build&&!pass&&!skip;
   const correction=gap&&!pass&&!skip?gapFeedback(zh.replace(correct,'＿＿'),correct,p.pinyin):'';
   screen(prompt,(correction?'<article>'+correction+'<p>'+esc(en)+'</p><p>'+esc(f![1])+'</p></article>':review?orderFeedback(picked.map(i=>tiles[i]),[tiles])+'<article>'+py(zh)+'<p>'+esc(en)+'</p></article>':'<h2>'+(skip?'Take another look':role?'Speaking self-check':pass?'That’s right':'Compare with the example')+'</h2><article>'+line(zh)+(role?line(en):'<p>'+esc(en)+'</p>')+(f?'<p>'+esc(f[1])+'</p>':'')+'</article>')+
    (role?'':credit(id))+(skip?'<small>Skipped · no score recorded</small>':unscored?'<small>Transcript only · no listening score</small>':!saved?'<small>Could not save this answer.</small>':'')+
    button('next',step===5?'See summary':'Next',true)+(p.quiet?'':button('play','Hear the sentence'))+(role?button('reply','Hear the reply'):'')+button('menu','Change activity'));
  }
  d.onclick=async e=>{
   const a=(e.target as HTMLElement).dataset.step;if(!a)return;
   if(a==='close')return d.close();
   if(a==='menu')return menu();
   if(a==='next'){
    if(step===5){stop();screen('Session complete','<h2>'+(scored?score+' of '+scored+' without help':'No scored turns')+'</h2><p>Includes saved speaking self-checks. Skipped turns and transcript-only listening are unscored.</p>'+button('menu','Back to practice',true));return}
    return turn(auto?recommend():skill);
   }
   if(a==='play'){
    if(rec?.state==='recording')return message('Stop recording first.');
    if(listen&&!finished&&heard)help=true;
    play(clip,zh,()=>{
     if(finished)return;
     heard++;
     if(listen)d.querySelector<HTMLElement>('#choices')!.hidden=false;
    });return;
   }
   if(a==='reply')return play(clip+1,en);
   if(finished)return;
   if(a==='skip'){stop();return finish(false,true)}
   if(a==='hint'){help=true;d.querySelector('#hint')!.innerHTML=role||listen?line(zh):f?esc(f[1].replace(' · ',' — ').replace(f[0],'＿＿')):build?line(tiles[0]):esc(en.split(' ').slice(0,2).join(' '))+'…';if(listen)d.querySelector<HTMLElement>('#choices')!.hidden=false;return}
   if(a.startsWith('choice')&&(!listen||heard||help))return finish(options[+a.slice(6)]===correct);
   if(a==='check')return finish(picked.map(i=>tiles[i]).join('')===tiles.join(''));
   if(a==='undo'||a.startsWith('tile')){if(a==='undo')picked.pop();else picked.push(+a.slice(4));d.querySelector('#tiles')!.innerHTML=tileHtml();return}
   if(a==='compare'){
    if(rec?.state==='recording'){message('Stop recording first.');return}
    d.querySelector('#hint')!.innerHTML=line(zh)+line(en)+button('reply','Hear the reply')+button('easy','I could answer')+button('hard','I needed help');return
   }
   if(a==='easy'||a==='hard'){stop();return finish(a==='easy')}
   if(a==='mine'){player?.pause();player=new Audio(url);void player.play();return}
   if(a==='end'){rec?.stop();return}
   if(a==='record'){
    if(document.hidden)return;
    const version=++epoch;
    const mic=d.querySelector('#mic')!;mic.textContent='Waiting for microphone…';silence();
    try{
     const input=await navigator.mediaDevices.getUserMedia({audio:true});
     if(epoch!==version||!d.open||document.hidden||finished){input.getTracks().forEach(t=>t.stop());return}
     stream=input;const recorder=rec=new MediaRecorder(input),parts:Blob[]=[];
     recorder.ondataavailable=e=>parts.push(e.data);
     recorder.onstop=()=>{input.getTracks().forEach(t=>t.stop());if(epoch!==version||!d.open)return;
      if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(new Blob(parts,{type:recorder.mimeType}));mic.innerHTML=button('mine','Play my reply')+button('record','Try again')};
     recorder.start();mic.innerHTML=button('end','Stop recording',true);
     setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},30000);
    }catch{if(epoch!==version)return;stream?.getTracks().forEach(t=>t.stop());mic.innerHTML='Check microphone access or answer aloud without recording.'+button('record','Retry')}
   }
  };
 }
 menu();
}
export function freehand(h:string){
 const d=document.createElement('dialog');d.className='speech';document.body.append(d);
 d.innerHTML='<header><b>Freehand</b>'+button('close','Close')+'</header><p>Copy the character, hide the model, then try from memory. Stroke order is ungraded.</p><article style="font-size:5rem" lang="zh-Hans">'+esc(h)+'</article><canvas aria-label="Draw here" width="600" height="600" style="touch-action:none;width:100%;border:1px dashed currentColor"></canvas>'+button('hide','Hide model')+button('clear','Clear');
 d.onclose=()=>d.remove();d.showModal();
 const canvas=d.querySelector('canvas')!,ctx=canvas.getContext('2d')!,model=d.querySelector('article')!;
 ctx.lineWidth=12;ctx.strokeStyle=getComputedStyle(d).color;ctx.lineCap='round';
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(e.offsetX*600/canvas.clientWidth,e.offsetY*600/canvas.clientHeight)};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){ctx.lineTo(e.offsetX*600/canvas.clientWidth,e.offsetY*600/canvas.clientHeight);ctx.stroke()}};
 d.onclick=e=>{const b=e.target as HTMLElement;
 switch(b.dataset.step){case 'close':d.close();break;case 'hide':model.hidden=!model.hidden;b.textContent=model.hidden?'Show model':'Hide model';break;case 'clear':ctx.clearRect(0,0,600,600)}};
}
