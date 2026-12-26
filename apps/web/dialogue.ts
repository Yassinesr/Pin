import {deviceVoice,recordingFor} from './mandarin-voice.js';
import {bank} from '../../packages/learning-engine/contexts.js';
import {localTip,level,suggest,respond,requestsRepeat,stages,lengthFor,cue,type Exchange,type Talk} from '../../packages/learning-engine/dialogue.js';
import {escapeText as esc,pronunciation} from './onboarding.js';
import {quality} from './pronunciation.js';
type Remote=(id:number,n:number,h:Exchange[],signal:AbortSignal)=>Promise<{reply:string;tip:string;resolved:boolean}>;
const button=(k:string,t:string,b=false)=>'<button data-turn="'+k+'" class="'+(b?'primary':'secondary')+'">'+esc(t)+'</button>';
export function dialogue(log:readonly Talk[],base:number,py:boolean,save:(a:Talk)=>Promise<boolean>,remote?:Remote){
 void window.PinMandarinASR?.preload?.();
 const followAudio:string[]=JSON.parse(document.getElementById('follow-index')?.textContent??'[]');
 const d=document.createElement('dialog');d.className='speech contexts';d.setAttribute('aria-label','Conversation studio');document.body.append(d);d.showModal();
 let n=level(log,base),id=suggest(log,n,Date.now()),q='',answer='',heard='',hint=0,help=0,spoken=0,online=false,tip='',resolved=false;
 const history:Exchange[]=[];
 let stream:MediaStream|undefined,rec:MediaRecorder|undefined,audio:HTMLAudioElement|undefined,ctx:AudioContext|undefined;
 let pending=false,repeats=0,ticket=0,url='',abort=new AbortController(),timer=0;
 function stop(){
  pending=false;ticket++;abort.abort();abort=new AbortController();clearTimeout(timer);
  audio?.pause();window.speechSynthesis?.cancel();
  if(rec?.state==='recording')rec.stop();rec=undefined;
  stream?.getTracks().forEach(t=>t.stop());stream=undefined;
  void ctx?.close();ctx=undefined;
 }
 function clear(){stop();if(url)URL.revokeObjectURL(url);url='';answer=heard='';hint=0}
 const close=()=>{clear();history.length=0;window.removeEventListener('pagehide',interrupt);document.removeEventListener('visibilitychange',hidden)};
 const interrupt=()=>{if(stream||pending){stop();draw('Recording interrupted. Please retry.')}};
 const hidden=()=>{if(document.hidden)interrupt()};
 window.addEventListener('pagehide',interrupt);
 document.addEventListener('visibilitychange',hidden);d.onclose=()=>{close();d.remove()};
 function screen(title:string,body:string){
  d.innerHTML='<header><b>'+esc(title)+'</b>'+button('close','Close')+'</header>'+body+'<small role="status"></small>';d.scrollTop=0;
 }
 const status=(s:string)=>{const node=d.querySelector('[role=status]');if(node)node.textContent=s};
 function menu(){
  screen('Conversation studio','<h2>Speak in your own words</h2><label>Difficulty<select id="tier">'+stages.map((v,i)=>'<option value="'+i+'" '+(n===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label><label>Situation<select id="scenario">'+bank.roles.map(([place],i)=>'<option value="'+i+'" '+(i===id?'selected':'')+'>'+place+' · '+(1+i%10)+'</option>').join('')+'</select></label>'+
   (remote?'<label><input style="width:auto;display:inline" type="checkbox" id="online"> Use online coaching</label><small>Sends this session’s confirmed text to the cloud coach. No recordings are sent. Leave personal details out.</small>':'')+
   '<small>Offline mode uses guided follow-ups. Recordings stay on this device and are discarded after each turn.</small>'+button('start','Begin · '+lengthFor(n)+' turns',true));
  d.querySelector<HTMLSelectElement>('#tier')!.onchange=e=>{n=+(e.target as HTMLSelectElement).value;id=suggest(log,n,Date.now());menu()};
 }
 function draw(message=''){
  const [place,,example]=bank.roles[id],i=history.length;
  const [word,start]=cue(q);
  screen(place+' · '+(i+1)+' / '+lengthFor(n),'<progress max="'+lengthFor(n)+'" value="'+i+'"></progress><h2>'+(i?'Keep talking':'Listen and reply')+'</h2>'+
   (tip?'<p>'+esc(tip)+'</p>':'')+button('play','Listen')+
   (hint>=2?'<article><b lang="zh-Hans">'+esc(q)+'</b>'+(hint>=3?pronunciation(q,py):'')+(hint>=4?'<p>'+word+'</p>':'')+(hint>=5?'<p>'+start+'</p>':'')+(hint>=6?'<b lang="zh-Hans">'+esc(i?'我还没想好，可以给我一点时间吗？':example)+'</b>'+pronunciation(i?'我还没想好，可以给我一点时间吗？':example,py):'')+'</article>':'')+
   (hint<6?button('help',['Slow down','Show transcript',py?'Show pinyin':'Useful words','Useful words','Sentence starter','Example answer'][hint]):'')+
   button('record',url?'Record again':'Record reply',true)+(url?button('mine','Replay my answer'):'')+
   '<label>Confirm or type your reply<input id="reply" lang="zh-Hans" maxlength="180" autocomplete="off" value="'+esc(answer)+'"></label>'+button('send','Send reply',!!answer)+
   (i?'<details><summary>Earlier turns</summary>'+history.map(h=>'<p>'+esc(h.q)+'</p><b>'+esc(h.a)+'</b>').join('')+'</details>':''));
  status(message);
 }
 function play(slow=false){
  stop();const el=history.length?document.querySelector<HTMLElement>('#follow-'+followAudio.indexOf(q)):document.getElementById('snd-'+(17000+id*2));
  const playback=ticket;
  const fail=()=>{if(!d.open||ticket!==playback)return;if(hint<2){hint=2;help=Math.max(2,help);draw('Voice unavailable. Read the question instead.')}};
  const src=recordingFor(q)??(el?'data:audio/mpeg;base64,'+el.textContent:undefined);
  if(src){audio=new Audio(src);audio.playbackRate=slow?.7:[.82,.88,.94,1,1.04,1.08][n];void audio.play().catch(fail)}
  else if(window.speechSynthesis){const u=deviceVoice(q,slow?.72:.94+.02*n);u.onerror=e=>{if(e.error!=='interrupted'&&e.error!=='canceled')fail()};speechSynthesis.speak(u)}
  else fail();
 }
 async function record(){
  if(document.hidden)return;
  stop();const t=ticket;
  pending=true;
  screen('Your reply','<p>Waiting for the microphone…</p>'+button('cancel','Cancel'));
  try{
   const input=await navigator.mediaDevices.getUserMedia({audio:true});
   if(t!==ticket||!d.open||document.hidden){input.getTracks().forEach(x=>x.stop());return}
   pending=false;stream=input;
   const r=rec=new MediaRecorder(input),parts:Blob[]=[];
   r.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
   const fail=()=>{if(t===ticket){stop();draw('Recording interrupted. Try again or type a reply.')}};
   input.getAudioTracks().forEach(x=>x.onended=fail);r.onerror=fail;
   r.onstop=async()=>{
    input.getTracks().forEach(x=>x.stop());if(t!==ticket)return;clearTimeout(timer);stream=undefined;void ctx?.close();ctx=undefined;
    const blob=new Blob(parts,{type:r.mimeType});if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(blob);answer=heard='';
    screen('On-device transcription',button('cancel','Cancel'));
    try{
     const result=await window.PinMandarinASR!.transcribe(blob,{details:true,onStatus:s=>{if(t===ticket)status(s)},signal:abort.signal});
     if(t!==ticket)return;
     const issue=quality(result.samples);
     if(issue||!result.text)return draw(issue||'No clear words detected. Try again.');
     answer=heard=result.text.slice(0,180);draw('Check what I heard before sending.');
    }catch{if(t===ticket)draw('Could not transcribe. Replay or type your reply.')}
   };
   r.start();screen('Recording','<canvas width="320" height="64" style="width:100%" aria-label="Microphone waveform"></canvas>'+button('end','Stop recording',true)+button('cancel','Cancel'));
   timer=window.setTimeout(()=>{if(r.state==='recording')r.stop()},30000);
   try{
    ctx=new AudioContext();const meter=ctx.createAnalyser();meter.fftSize=512;ctx.createMediaStreamSource(input).connect(meter);
    const data=new Uint8Array(512),pen=d.querySelector('canvas')!.getContext('2d')!;
    const wave=()=>{if(t!==ticket||r.state!=='recording')return;meter.getByteTimeDomainData(data);pen.clearRect(0,0,320,64);pen.strokeStyle='#cd841c';pen.beginPath();data.forEach((v,i)=>pen.lineTo(i*320/512,32+(v-128)*.7));pen.stroke();requestAnimationFrame(wave)};wave();
   }catch{status('Recording without waveform.')}
  }catch{if(t===ticket){stop();draw('Check microphone permissions or type your answer.')}}
 }
 async function send(){
  if(!/[\u3400-\u9fff]/.test(answer))return status('Try a reply in Chinese.');
  if(requestsRepeat(answer)){
   const prior=hint;
   clear();repeats++;
   hint=Math.max(prior,repeats===1?2:5);help=Math.max(help,hint);
   draw(repeats===1?'Same question, more slowly. This did not use a turn.':'Try the starter or show an example. You can close without saving.');
   play(true);
   return;
  }
  repeats=0;
  if(heard&&heard===answer)spoken++;
  history.push({q,a:answer});clear();const t=ticket;
  screen('Thinking…','<p>Preparing your next turn</p>');
  tip=localTip(history);q=respond(id,n,history);
  if(online&&remote){
   try{const result=await remote(id,n,history,abort.signal);if(t!==ticket)return;
    q=result.reply;tip=result.tip;resolved=result.resolved;
   }catch{if(t!==ticket)return;online=false;tip='Online coach unavailable. Continuing with guided prompts.'}
  }
  if(history.length>=lengthFor(n)||resolved&&history.length>=2){
   screen('Conversation review','<h2>'+history.length+' replies</h2><p>'+spoken+' spoken transcripts confirmed unchanged.</p>'+(tip?'<p>'+esc(tip)+'</p>':'')+
    (online?'<p>'+esc(q)+'</p>':'')+history.map(h=>'<article>'+esc(h.q)+'<br><b>'+esc(h.a)+'</b></article>').join('')+'<p>Could you express your meaning?</p>'+button('yes','Yes, comfortably',true)+button('no','Practice again later'));return;
  }
  draw();play();
 }
 d.oninput=e=>{const el=e.target as HTMLInputElement;if(el.id==='reply')answer=el.value.trim()};
 d.onclick=async e=>{
  const a=(e.target as HTMLElement).dataset.turn;
  switch(a){
   case 'close':d.close();break;
   case 'start':id=+d.querySelector<HTMLSelectElement>('#scenario')!.value;online=!!d.querySelector<HTMLInputElement>('#online')?.checked;q=bank.roles[id][1]+'？';draw();play();break;
   case 'play':play();break;
   case 'help':
    hint+=hint===2&&!py?2:1;
    help=Math.max(help,hint);draw();if(hint===1)play(true);break;
   case 'record':await record();break;
   case 'cancel':stop();draw();break;
   case 'mine':stop();audio=new Audio(url);void audio.play().catch(()=>status('Replay unavailable.'));break;
   case 'end':if(rec?.state==='recording')rec.stop();break;
   case 'send':await send();break;
   case 'yes':case 'no':{
    const mark={id,level:n,turns:history.length,help,easy:a==='yes',spoken,at:new Date().toISOString()};
    screen('Saving…','');
    if(await save(mark))d.close();else screen('Could not save',button('yes','Retry as comfortable')+button('no','Retry as difficult'));
   }
  }
 };
 menu();
}
