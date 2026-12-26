import {replyField} from '../../packages/learning-engine/continuations.js';
import {personal,rateReply,removeReply,replyDue,replyQueue,reviewExamples} from '../../packages/learning-engine/encounters.js';
import type {Snapshot} from '../../packages/learning-engine/session.js';
import {sceneById} from './scene-library.js';
import {escapeText,pronunciation} from './onboarding.js';
import {compareWording,punctuate,replyInput} from './follow-up.js';
import {deviceControls,watchVoices,type replyMedia} from './reply-media.js';

type Host={
 state:()=>Snapshot;commit:(fn:()=>Snapshot,redraw?:boolean,focus?:string)=>Promise<void>;
 clip:(text:string)=>string|undefined;
};
const button=(key:string,text:string,kind='light')=>'<button class="'+kind+'" type="button" data-review="'+key+'">'+text+'</button>';
export function reviewDialog(h:Host,media:ReturnType<typeof replyMedia>,stop:()=>void){
 const state=h.state(),queue=replyQueue(state);
 if(!queue.length)return;
 const dialog=document.createElement('dialog');
 dialog.className='entry-editor reply-review';
 dialog.setAttribute('aria-labelledby','review-title');
 const py=state.preferences?.pinyin!==false,quiet=state.preferences?.sound==='quiet';
 let index=0,shown=false,guess='',player:HTMLAudioElement|undefined;
 const silence=()=>{stop();player?.pause();player=undefined};
 const report=(message:string)=>{dialog.querySelector('[role=status]')!.textContent=message};
 const hear=(text:string,key:string)=>{
  const label=key==='other'?'second reply':key;
  return quiet?'':h.clip(text)?button(key,'Hear '+label):deviceControls(button(key,'Device voice · '+label),key==='question');
 };
 const examples=()=>reviewExamples(queue[index],guess);
 function display(){
  const ref=queue[index],due=replyDue(ref)<=Date.now();
  const options=examples(),[q,meaning,answer]=options[0];
  const own=personal(state,ref.scene)?.[replyField(ref.round,ref.branch)];
  const compare=guess?'<div class="response-copy"><small>Your attempt</small><p lang="zh-Hans">'+escapeText(guess)+'</p><small>'+
   (compareWording(guess,answer)==='same'?'Same wording as the example.':own&&compareWording(guess,own)==='same'?'Same wording as your saved reply.':'Compare the meaning. Other replies can work too.')+'</small></div>':'';
  const result=compare+(options.length>1?'<p>Two possible replies. Compare with the one you meant.</p>':'')+
   options.map(([, ,text,en],i)=>'<div class="utterance own"><span lang="zh-Hans">'+punctuate(text,'。')+'</span>'+
    pronunciation(text,py)+'<p>'+escapeText(en)+'</p></div>'+hear(text,i?'other':'reply')).join('')+
   (own?'<p class="personal-line">My saved reply · <span lang="zh-Hans">'+escapeText(own)+'</span></p>':'')+
   (due?'<p>How did recall feel? This is ungraded.</p>'+button('yes',['I remembered · Try in 3 days','I remembered · Try in 7 days','I remembered · Finish review'][ref.step??0],'primary')+button('again','Try again tomorrow'):
    '<p>Early practice keeps your review date.</p>');
  dialog.innerHTML='<header><h2 id="review-title" tabindex="-1">'+sceneById(ref.scene)!.title+'</h2>'+button('close','Close')+'</header>'+
   '<small>Question '+ref.round+' · '+(due?'Due now':'Due '+new Date(replyDue(ref)).toLocaleDateString('en',{month:'short',day:'numeric'}))+' · '+(index+1)+' of '+queue.length+'</small>'+
   '<div class="utterance"><span lang="zh-Hans">'+punctuate(q,'？')+'</span>'+pronunciation(q,py)+(shown?'<p>'+meaning+'</p>':'')+'</div>'+
   hear(q,'question')+'<p role="status"></p>'+
   (shown?result:'<p>Try replying from memory.</p>'+replyInput(false,false)+button('compare','Compare with an example','primary'))+
   '<footer>'+button('remove','Remove from review')+(queue.length>1?button('next','Next question'):'')+'</footer>';
  dialog.scrollTop=0;
  if(dialog.open)dialog.querySelector<HTMLElement>('h2')?.focus();
 }
 dialog.onclick=async e=>{
  const key=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-review]')?.dataset.review;
  if(!key)return;
  silence();
  if(key==='close'){dialog.close();return}
  if(state!==h.state()){report('Your progress changed. Close this question and reopen review.');return}
  const ref=queue[index];
  if(key==='question'||key==='reply'||key==='other'){
   if(quiet||key!=='question'&&!shown)return;
   const text=examples()[key==='other'?1:0]?.[key==='question'?0:2];
   if(!text)return;
   const src=h.clip(text);
   if(!src){media.speak(text,report);return}
   const audio=player=new Audio(src);
   const error=()=>{if(player===audio)report('Audio unavailable. Read the line instead.')};
   audio.onerror=error;
   audio.onended=()=>{if(player===audio)report('Playback finished.')};
   report('Playing…');void audio.play().catch(error);return;
  }
  if(key==='next'){index=(index+1)%queue.length;shown=false;guess='';display();return}
  if(key==='compare'){guess=dialog.querySelector('textarea')!.value.trim();shown=true;display();return}
  if(key==='remove'||shown&&(key==='yes'||key==='again')){
   const next=queue.filter(x=>x!==ref&&replyDue(x)<=Date.now()).length;
   const fromToday=!!document.querySelector('.today [data-action="scene:review"]');
   if(dialog.hasAttribute('aria-busy'))return;
   dialog.setAttribute('aria-busy','true');
   await h.commit(()=>key==='remove'?removeReply(state,ref.scene,ref.round,ref.branch):rateReply(state,ref,key==='yes',new Date().toISOString()),true,
    (fromToday?next:queue.length>1)?'scene:review':undefined);
   dialog.removeAttribute('aria-busy');
   if(h.state()===state){report('Review was not saved. Try again or reopen the app.');return}
   dialog.close();
   const target=document.querySelector<HTMLElement>('[data-action="scene:review"]')??document.querySelector<HTMLElement>('main h1');
   target?.focus();
  }
 };
 const hidden=()=>{if(document.hidden)silence()};
 document.addEventListener('visibilitychange',hidden);
 const unwatch=watchVoices(dialog);
 dialog.onclose=()=>{unwatch();document.removeEventListener('visibilitychange',hidden);silence();dialog.remove()};
 display();document.body.append(dialog);dialog.showModal();
}
