import {turn,type Round} from '../../packages/learning-engine/continuations.js';
import {personal,type Entry} from '../../packages/learning-engine/encounters.js';
import type {Snapshot} from '../../packages/learning-engine/session.js';
import {escapeText,pronunciation} from './onboarding.js';
import {icon} from './symbols.js';

type Clip=(text:string)=>string|undefined;
const button=(action:string,label:string,kind='light')=>'<button type="button" class="'+kind+'" data-action="scene:'+action+'">'+label+'</button>';
const punctuate=(x:string,mark:string)=>x==='不用了谢谢'?'不用了，谢谢。':/[。？！]$/.test(x)?x:x+mark;
const field=(round:Round)=>round===2?'second':'third';
function mine(state:Snapshot,id:string,round:Round){
 const key=field(round),text=personal(state,id)?.[key];
 return (text?'<p class="personal-line">My reply · <span lang="zh-Hans">'+escapeText(text)+'</span></p>':'')+
  button(key+':'+id,text?'Edit my reply':'Write my own reply');
}
export function followUp(state:Snapshot,v:Entry,preview:boolean,clip:Clip){
 const {round,compared,help,variation}=v.continuation!;
 const [question,meaning,answer,translation]=turn(v.scene,round,variation);
 const py=state.preferences?.pinyin!==false;
 const quiet=v.mode==='quiet',spoken=v.mode==='speak';
 const audio=!quiet&&clip(question);
 const show=!audio||compared||help;
 const remembered=personal(state,v.scene)?.[field(round)];
 const cue=remembered?'Try recalling your own reply':spoken?'Say your reply aloud':'Think of a reply';
 const tools=(audio?button('follow-listen:'+v.scene,icon('listen')+'Replay')+button('follow-slow:'+v.scene,'Slow · 0.75×'):'')+
  (!help&&!compared?button('follow-help',show?'Show meaning':'Read the question'):'');
 const questionLine='<div class="utterance"><span lang="zh-Hans">'+punctuate(question,'？')+'</span>'+
  pronunciation(question,py)+(help||compared?'<p>'+meaning+'</p>':'')+'</div>';
 const answerLine='<div class="utterance own"><span lang="zh-Hans">'+punctuate(answer,'。')+'</span>'+
  pronunciation(answer,py)+'<p>'+translation+'</p></div>';
 const later=round===2?button('more','Next question','primary'):'';
 const finish=preview?(later?'':button('signin','Continue to sign in','primary')):
  button('practice','Practice the opening exchange',later?'light':'primary');
 return '<small class="follow-label">Question '+round+' of 3 · '+(variation?'New wording · ':'')+'Draft practice</small>'+
  '<h1 tabindex="-1">'+(compared?'One way to reply':'Keep talking')+'</h1>'+
  (show?questionLine:'<p>Listen to the next question.</p>')+
  (tools?'<div class="phrase-tools">'+tools+'</div>':'')+
  (compared?answerLine+(!quiet&&clip(answer)?button('follow-voice:'+v.scene,icon('play')+'Hear reply'):'')+
    (!preview?mine(state,v.scene,round):'')+later+finish+(preview&&round===3?button('again','Try again'):''):
   '<p class="intention">'+cue+'.</p>'+button('follow-compare','Compare with an example','primary')+
    (preview?'':button('practice','Go to practice')));
}
export function savedReplies(state:Snapshot,id:string){
 const p=personal(state,id);
 return ([2,3] as const).map(n=>{
  if(!p?.[field(n)])return '';
  const [q,en]=turn(id,n);
  return '<div class="saved-reply"><span lang="zh-Hans">'+punctuate(q,'？')+'</span><small>'+en+'</small>'+mine(state,id,n)+'</div>';
 }).join('');
}
