import {deviceVoice,recordingFor} from './mandarin-voice.js';
import {diagnose} from './pronunciation.js';
import {intent,nextReply} from './coach.js';
import {scenes,nextScene,type Attempt,type Mode} from '../../packages/learning-engine/speaking.js';
import {escapeText as esc,pronunciation} from './onboarding.js';
// Retain only the visible recorded prompt. Learner recordings stay separate.
function promptPlayer(){
 let key='',element:HTMLAudioElement|undefined;
 function release(){
  if(element){
   element.onended=null;element.onerror=null;element.pause();
   element.removeAttribute('src');element.load();
  }
  key='';element=undefined;
 }
 function prepare(src:string|undefined){
  if(key!==src||element?.error)release();
  if(src&&!element){
   element=new Audio();element.preload='auto';element.src=src;key=src;
  }
  return element;
 }
 return {prepare,release};
}
export type Reading={id:string;text:string;meaning:string};
type Params={plan:Mode[];readings:Reading[];log:readonly Attempt[];level?:string;pinyin:boolean;clip:(text:string)=>string|undefined;save:(mark:Attempt)=>Promise<boolean>};
const label={read:'Read aloud',reply:'Listen and respond',scene:'Conversation'};
export function openSpeaking(p:Params){
 void window.PinMandarinASR?.preload?.();
 const d=document.createElement('dialog');
 d.className='speech';d.setAttribute('aria-label','Speaking practice');
 document.body.append(d);d.showModal();
 let index=0,turn=0,scene=0,reading=p.readings[0],branch=0,log=[...p.log];
 let revealed=false,compared=false,support=false,played=false,waiting=false,recording=false;
 let mic:MediaStream|undefined,rec:MediaRecorder|undefined,audio:HTMLAudioElement|undefined,url='',ticket=0;
 let blob:Blob|undefined,analysis:AbortController|undefined,feedback='',suggestion:number|undefined;
 let report='';let timer=0,heard='',recognizer:{abort():void}|undefined;
 const mode=()=>p.plan[index];
 const promptAudio=promptPlayer();
 const model=()=>mode()==='read'?reading.text:turn?scenes[scene][3+branch as 3|4][1]:scenes[scene][1];
 const meaning=()=>mode()==='read'?reading.meaning:turn?scenes[scene][3+branch as 3|4][2]:scenes[scene][2];
 const button=(action:string,text:string,main=false)=>'<button type="button" data-say="'+action+'" class="'+(main?'primary':'secondary')+'">'+text+'</button>';
 const phrase=(text:string)=>'<span lang="zh-Hans">'+esc(text)+'</span>'+(p.pinyin?'<small>'+pronunciation(text,true)+'</small>':'');
 function stop(){
  analysis?.abort();ticket++;clearTimeout(timer);audio?.pause();audio=undefined;
  window.speechSynthesis?.cancel();recognizer?.abort();recognizer=undefined;
  if(rec?.state==='recording')rec.stop();
  mic?.getTracks().forEach(t=>t.stop());mic=undefined;rec=undefined;recording=false;waiting=false;
 }
 function clear(){report='';stop();promptAudio.release();if(url)URL.revokeObjectURL(url);url='';heard='';feedback='';suggestion=undefined;blob=undefined}
 function reset(){
  clear();turn=0;support=false;compared=false;revealed=false;played=false;
  scene=nextScene(log,p.level);
  reading=p.readings.find(r=>!log.slice(-5).some(a=>a.id===r.id))??p.readings[log.length%p.readings.length];
  draw();
 }
 function draw(note=''){
  if(!d.open)return;
  if(!note&&!recording&&!waiting)promptAudio.prepare(p.clip(model())??recordingFor(model()));
  const m=mode(),read=m==='read',visible=read||revealed||compared;
  const choices=turn?[scenes[scene][3+branch as 3|4][3]]:[scenes[scene][3][0],scenes[scene][4][0]];
  const focus=d.querySelector<HTMLButtonElement>(':focus')?.dataset.say;
  d.innerHTML='<header><small>'+label[m]+' · '+(index+1)+' / '+p.plan.length+'</small>'+button('exit','Close')+'</header>'+
   '<progress max="'+p.plan.length+'" value="'+(index+(turn?.5:0))+'"></progress>'+
   '<h2>'+(read?'Say it out loud':esc(scenes[scene][0]))+'</h2>'+
   (visible?'<article>'+phrase(model())+'<p>'+esc(meaning())+'</p></article>':'<div class="sound-wave" aria-hidden="true">'+[16,35,50,28,65,36,14,44,26,12].map(h=>'<i style="height:'+h+'px"></i>').join('')+'</div><p>Answer in Mandarin. More than one reply can work.</p>')+
   '<div role="status">'+esc(note)+'</div>'+
   (recording?button('stop','Stop recording',true):waiting?button('cancel','Cancel'):(
   button('play',played?'Listen again':'Play prompt',!visible&&!played)+
   (!visible?button('show','Show transcript'):'')+
   (visible||played?button('record',url?'Record again':'Record my voice',!url&&!compared)+(url?button('mine','Hear my recording')+button('assess',read?'Check my reading':'Understand my reply',!compared&&!heard):'')+
    (!compared?button('compare',read?'I read it aloud':'Compare my reply',!!heard&&suggestion===undefined):''):'')+
   (compared?'<section><b>'+(read?'Listen for tone and rhythm':turn?'One possible reply':m==='scene'?'Which is closest to your reply?':'Possible replies')+'</b>'+
    (!read?choices.map((x,i)=>m==='scene'&&!turn?button('branch'+i,phrase(x)):'<article>'+phrase(x)+'</article>').join(''):
     '<p>'+(url?'Play the prompt, then your recording.':'Play the prompt and repeat it aloud.')+' Try again if a syllable sounds different.</p>')+
    (m==='scene'&&!turn?button('retry','Try another reply'):button('easy','I said it comfortably',true)+button('hard','Bring this back'))+'</section>':'')+
    (heard?'<article>Heard · '+esc(heard)+'<p>'+esc(feedback)+'</p>'+report+(!read?'<details><summary>Correct the transcript</summary><input id="correct-words" aria-label="Your reply" maxlength="180" value="'+esc(heard)+'">'+button('correct','Use this reply')+'</details>':'')+(suggestion!==undefined&&m==='scene'&&!turn?button('branch'+suggestion,'Continue from my answer',true):'')+'</article>':'')+
    (read&&('SpeechRecognition' in window||'webkitSpeechRecognition' in window)?'<details><summary>Check a second reading</summary><p>Your browser may send this attempt to its speech service. Transcription cannot verify tones.</p>'+button('recognize','Use browser transcription')+'</details>':'')+
   button('skip','Skip this exercise')))+
   '<small>Self-check · Your recording is discarded when you leave this turn. Only practice ratings are saved.</small>';
  d.querySelector<HTMLButtonElement>('[data-say="'+(recording?'stop':focus)+'"]')?.focus({preventScroll:true});
 }
 async function play(mine=false){
  stop();const t=ticket,src=mine?url:(p.clip(model())??recordingFor(model()));
  const fail=()=>{if(ticket===t){revealed=true;support=true;draw('Audio unavailable. Read the prompt or skip.')}};
  const end=()=>{if(ticket===t){if(!mine)played=true;draw()}};
  try{
   draw(mine?'Playing your recording…':'Listening…');
   if(src){audio=mine?new Audio(src):promptAudio.prepare(src)!;if(audio.currentTime>0)audio.currentTime=0;audio.onended=end;audio.onerror=fail;await audio.play()}
   else{
    const u=deviceVoice(model(),.97);
    u.onend=end;u.onerror=fail;speechSynthesis.speak(u);
   }
  }catch{fail()}
 }
 async function record(){
  clear();const t=ticket;waiting=true;draw('Allow microphone access to record.');
  try{
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Recording unsupported');
   const stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(t!==ticket){stream.getTracks().forEach(x=>x.stop());return}
   stream.getAudioTracks().forEach(track=>track.onended=()=>{if(t===ticket){stop();draw('Microphone interrupted. Try again.')}});mic=stream;const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported?.(t));
   const recorder=rec=new MediaRecorder(stream,mimeType?{mimeType}:undefined),chunks:Blob[]=[];
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   recorder.onstop=()=>{
    stream.getTracks().forEach(x=>x.stop());if(t!==ticket)return;
    clearTimeout(timer);recording=false;waiting=false;
    if(chunks.length){blob=new Blob(chunks,{type:recorder.mimeType||chunks[0].type});url=URL.createObjectURL(blob)}
    draw(url?'Ready to replay.':'No audio captured. Try again.');
   };
   recorder.onerror=()=>{stop();draw('Could not record. Try saying it aloud.')};
   recorder.start();waiting=false;recording=true;draw('Recording · up to 30 seconds');
   timer=window.setTimeout(()=>{if(recorder.state==='recording')recorder.stop()},30000);
  }catch(e){if(t===ticket){stop();
   const name=(e as Error).name;
   draw(!window.isSecureContext?'Open Pīn over HTTPS.':name==='NotAllowedError'?'Allow microphone access in your browser settings.':name==='NotReadableError'?'Close any other app using the microphone and try again.':name==='NotFoundError'?'No microphone detected. Connect one.':'This browser cannot record here. Open in Chrome or Safari.');
  }}
 }
 async function assess(){
  if(!blob||!window.PinMandarinASR)return draw('Local speech analysis is unavailable. You can still replay your recording.');
  stop();const t=ticket;analysis=new AbortController();
  const signal=analysis.signal;
  waiting=true;draw('Checking your recording on this device…');
  try{
   const engine=window.PinMandarinASR;
   const a=await engine.transcribe(blob,{signal,details:true,onStatus:m=>{if(t===ticket)draw(m)}});
   if(t!==ticket)return;
   if(!a.text){waiting=false;draw('No clear words detected. Move closer and try again.');return}
   heard=a.text;
   if(mode()==='read'){
    const clip=p.clip(model())??recordingFor(model());
    const ref=clip?await engine.transcribe(await (await fetch(clip,{signal})).blob(),{signal,details:true,onStatus:()=>{}}).catch(()=>undefined):undefined;
    if(t!==ticket)return;
    const result=diagnose(model(),a,ref);feedback=result.note;report=result.html;
   }else{
    suggestion=turn?undefined:intent(scene,heard);
    feedback=turn?nextReply(scene,branch,heard):suggestion===undefined?'I could not confidently match that reply. Try again or choose the closest example.':'Closest example · '+scenes[scene][3+suggestion as 3|4][0];
   }
   compared=true;waiting=false;draw();d.querySelectorAll('article')[d.querySelectorAll('article').length-1]?.scrollIntoView({block:'nearest'});
  }catch{if(t===ticket){waiting=false;draw('Could not analyze this recording. Check the audio, then retry or use self-check.')}}
 }
 function transcribe(){
  stop();const t=ticket;
  type ASR={lang:string;start():void;abort():void;onresult:(e:{results:{transcript:string}[][]})=>void;onend:()=>void};
  const api=window as unknown as Record<string,new()=>ASR>;
  try{
   const a=recognizer=new (api.SpeechRecognition||api.webkitSpeechRecognition)();
   a.lang='zh-CN';heard='';waiting=true;draw('Listening to your second reading…');
   a.onresult=e=>{if(t===ticket)heard=e.results[0][0].transcript};
   a.onend=()=>{if(t===ticket){waiting=false;draw(heard?'':'No transcript available.')}};
   a.start();
  }catch{stop();draw('Transcription unavailable.')}
 }
 let saving=false;
 d.onclick=async e=>{
  const a=(e.target as Element).closest<HTMLButtonElement>('button')?.dataset.say;
  if(!a||saving)return;
  if(a==='exit'){d.close();return}
  if(a==='play'||a==='mine')return play(a==='mine');
  if(a==='correct'){
   const value=d.querySelector<HTMLInputElement>('#correct-words')?.value.trim();if(!value)return;
   heard=value;suggestion=turn?undefined:intent(scene,heard);
   feedback=turn?nextReply(scene,branch,value):suggestion===undefined?'Choose a similar reply, or try again.':'Closest example · '+scenes[scene][3+suggestion as 3|4][0];
   draw();return;
  }
  if(a==='record')return record();if(a==='assess')return assess();
  if(a==='stop'){if(rec?.state==='recording'){rec.stop();recording=false;waiting=true;draw('Saving recording…')}return}
  if(a==='recognize')return transcribe();
  stop();
  if(a==='show'){revealed=true;support=true}
  if(a==='compare')compared=true;
  if(a==='retry'){compared=false;support=true}
  if(a.startsWith('branch')){
   clear();branch=Number(a.at(-1));turn=1;compared=false;revealed=false;played=false;
   d.scrollTop=0;return play();
  }
  if(a==='easy'||a==='hard'||a==='skip'){
   if(a!=='skip'){
    const mark={id:mode()==='read'?reading.id:String(scene),at:new Date().toISOString(),mode:mode(),easy:a==='easy',support};
    saving=true;const saved=await p.save(mark);saving=false;
    if(!saved){draw('Could not save this rating. Try again.');return}
    log.push(mark);
   }
   if(++index>=p.plan.length){d.close();return}
   d.scrollTop=0;reset();return;
  }
  draw();
 };
 const hide=()=>{if(document.hidden){stop();draw('Paused. Tap to try again.')}};
 document.addEventListener('visibilitychange',hide);
 window.addEventListener('pagehide',clear);
 d.onclose=()=>{clear();document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',clear);d.remove()};
 reset();
}

