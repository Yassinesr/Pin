// Only catalog text is eligible for synthesis. Never rely on a default voice.
export function localMandarin(voices:readonly SpeechSynthesisVoice[]){
 return voices.find(v=>v.localService===true&&/^(zh[-_](CN|Hans(?:[-_]CN)?)|cmn[-_](?:Hans[-_])?CN)$/i.test(v.lang));
}
export function localVoice(){
 try{return localMandarin(globalThis.speechSynthesis?.getVoices()??[])}catch{return undefined}
}
// The voice list is often empty on initial render. Reveal controls in place
// so a late voiceschanged event never destroys a draft or interrupts capture.
export function deviceControls(controls:string,guidance=false){
 const ready=!!localVoice();
 return '<span data-local-speech'+(ready?'':' hidden')+'>'+controls+'</span>'+
  (guidance?'<small data-no-speech'+(ready?' hidden':'')+'>Text practice · Install an offline Mandarin (China) voice on your device to hear unrecorded lines.</small>':'');
}
export function watchVoices(root:HTMLElement){
 const refresh=()=>{
  const ready=!!localVoice();
  root.querySelectorAll<HTMLElement>('[data-local-speech]').forEach(node=>node.hidden=!ready);
  root.querySelectorAll<HTMLElement>('[data-no-speech]').forEach(node=>node.hidden=ready);
 };
 const synth=globalThis.speechSynthesis;
 synth?.addEventListener?.('voiceschanged',refresh);
 return ()=>synth?.removeEventListener?.('voiceschanged',refresh);
}
export function replyMedia(root:HTMLElement){
 let speech:SpeechSynthesisUtterance|undefined, stream:MediaStream|undefined, recorder:MediaRecorder|undefined;
 let version=0,url='',timer:number|undefined,waiting=false;
 let playback:HTMLAudioElement|undefined;
 const select=(key:string)=>root.querySelector<HTMLButtonElement>('[data-action="scene:'+key+'"]');
 const notice=(message:string)=>{
  const status=root.querySelector('[data-audio-status]');
  if(status)status.textContent=message;
 };
 function draw(){
  const button=select('record');
  if(button)button.setAttribute('aria-pressed',String(!!recorder));
  if(button)button.textContent=waiting?'Cancel microphone request':recorder?'Stop recording':url?'Record again':'Record my reply';
  for(const key of ['hear-mine','discard-clip']){
   const el=select(key);
   if(el)el.hidden=!url;
  }
 }
 function stop(){
  if(speech){speech=undefined;globalThis.speechSynthesis.cancel()}
  if(playback){playback.pause();playback=undefined}
 }
 function release(){
  if(waiting)version++;
  clearTimeout(timer);
  const current=recorder;
  recorder=undefined;
  if(current?.state==='recording')current.stop();
  stream?.getTracks().forEach(track=>track.stop());
  stream=undefined;
  waiting=false;
  draw();
 }
 function discard(){
  const active=!!(waiting||recorder||url||speech);
  version++;stop();release();
  if(active)notice('');
  if(url)URL.revokeObjectURL(url);
  url='';draw();
 }
 function speak(text:string,report=notice,rate=1){
  stop();
  const voice=localVoice();
  if(!voice){report('Mandarin device voice unavailable. You can read the line instead.');return}
  try{
   const u=new SpeechSynthesisUtterance(text);
   u.lang=voice.lang;u.voice=voice;u.rate=rate;speech=u;
   const finish=(ok:boolean)=>{
    if(speech!==u)return;
    speech=undefined;
    report(ok?'Device voice finished.':'Device voice unavailable. Read the line instead.');
   };
   u.onend=()=>finish(true);u.onerror=()=>finish(false);
   report('Playing a synthesized device voice…');
   globalThis.speechSynthesis.speak(u);
  }catch{speech=undefined;report('Device voice unavailable. Read the line instead.')}
 }
 async function record(){
  if(waiting){discard();notice('Request canceled.');return}
  if(recorder){release();notice('Preparing playback…');return}
  discard();
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){
   notice('Recording unavailable. You can still say your reply aloud.');return;
  }
  const token=version;
  waiting=true;draw();notice('Waiting for microphone access…');
  try{
   const input=await navigator.mediaDevices.getUserMedia({audio:true});
   if(token!==version||!select('record')||document.hidden){input.getTracks().forEach(t=>t.stop());return}
   stream=input;waiting=false;
   const mic=recorder=new MediaRecorder(input);
   const chunks:Blob[]=[];
   mic.ondataavailable=e=>{if(e.data.size&&token===version)chunks.push(e.data)};
   mic.onerror=()=>{if(token===version){discard();notice('Recording stopped. Try again or continue without it.')}};
   mic.onstop=()=>{
    if(token!==version)return;
    release();
    if(!chunks.length){notice('No audio captured. Try again.');return}
    url=URL.createObjectURL(new Blob(chunks,{type:mic.mimeType||chunks[0].type}));
    draw();notice('Ready to listen. This clip stays on this screen.');
   };
   mic.start();draw();notice('Recording · up to 20 seconds');
   timer=window.setTimeout(()=>{if(token===version)release()},20000);
  }catch{if(token===version){discard();notice('Microphone unavailable. Continue aloud or type a reply.')}}
 }
 function listen(){
  if(!url)return;
  const a=playback=new Audio(url);
  const done=(ok:boolean)=>{if(a===playback){playback=undefined;notice(ok?'Playback finished.':'Could not play this recording.')}};
  a.onended=()=>done(true);a.onerror=()=>done(false);
  notice('Playing your reply…');void a.play().catch(()=>done(false));
 }
 return {speak,record,listen,stop,discard,draw,release};
}
