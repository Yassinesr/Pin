import {tips} from '../../packages/learning-engine/branches.js';
import {deviceControls} from './reply-media.js';
export {localMandarin} from './reply-media.js';
import {turn,wording,replyField,type Round} from '../../packages/learning-engine/continuations.js';
import {personal,hasReply,type Entry} from '../../packages/learning-engine/encounters.js';
import type {Snapshot} from '../../packages/learning-engine/session.js';
import {escapeText,pronunciation} from './onboarding.js';
import {icon} from './symbols.js';

// Only compare wording. A different answer can be just as appropriate.
export function compareWording(guess:string,model:string){
 return !wording(guess)?'empty':wording(guess)===wording(model)?'same':'different';
}
export function replyInput(spoken:boolean,compared:boolean){
 const text=compared?'<div class="response-copy" hidden><small>Your attempt</small><p lang="zh-Hans"></p><small data-comparison></small></div>':
  '<label class="response-input">Your reply <small>Optional</small><textarea lang="zh-Hans" rows="2" maxlength="240" autocomplete="off" spellcheck="false" placeholder="Type in Mandarin"></textarea></label>';
 if(!spoken)return text;
 return text+'<div class="phrase-tools recorder">'+
  (compared?'':button('record','Record my reply'))+
  '<button type="button" class="light" data-action="scene:hear-mine" hidden>Play my reply</button>'+
  '<button type="button" class="light" data-action="scene:discard-clip" hidden>Delete clip</button></div>'+
  (compared?'':'<small>20 seconds max. Audio stays here until you leave this question.</small>');
}
type Clip=(text:string)=>string|undefined;
const button=(action:string,label:string,kind='light')=>'<button type="button" class="'+kind+'" data-action="scene:'+action+'">'+label+'</button>';
export const punctuate=(x:string,mark:string)=>x==='不用了谢谢'?'不用了，谢谢。':/[。？！]$/.test(x)?x:x+mark;
function mine(state:Snapshot,id:string,round:Round,branch=false){
 const key=replyField(round,branch),text=personal(state,id)?.[key];
 return (text?'<p class="personal-line">My reply · <span lang="zh-Hans">'+escapeText(text)+'</span></p>':'')+
  button(key+':'+id,text?'Edit my reply':'Write my own reply');
}
// The selected example drives the next question. A spoken or unfamiliar
// answer needs no transcript and the learner can always change the selection.
function paths(scene:string,py:boolean,help:boolean,branch=false,undecided=false){
 const option=(alt:boolean)=>{
  const line=turn(scene,2,false,alt);
  const selected=!undecided&&branch===alt;
  const action=undecided?(alt?'alternate-next':'more'):'switch';
  return '<button type="button" aria-pressed="'+selected+'" '+(selected?'class="utterance own" disabled':'data-action="scene:'+action+'"')+'>'+
   (undecided?'<small>Continue with</small>':selected?icon('check'):'')+'<span lang="zh-Hans">'+punctuate(line[2],'。')+'</span>'+pronunciation(line[2],py)+'<small>'+line[3]+'</small></button>';
 };
 return '<fieldset class="reply-paths"><legend>Choose a reply to continue</legend><div>'+option(false)+option(true)+'</div></fieldset>'+
  '<details class="reply-guide"'+(help?' open':'')+'><summary>How these replies differ</summary><p>'+
  escapeText(tips[scene]).replace(/[\p{Script=Han}]+/gu,'<span lang="zh-Hans">$&</span>')+'</p></details>';
}
export function followUp(state:Snapshot,v:Entry,preview:boolean,clip:Clip){
 const {round,compared,help,variation,branch,undecided}=v.continuation!;
 const [question,meaning,answer,translation]=turn(v.scene,round,variation,branch);
 const py=state.preferences?.pinyin!==false;
 const quiet=v.mode==='quiet',spoken=v.mode==='speak';
 const audio=!quiet&&clip(question);
 const show=!audio||compared||help;
 const device=(reply:boolean)=>quiet?'':deviceControls(
  button(reply?'device-reply':'device-question',icon('listen')+'Device voice · '+(reply?'reply':'question'))+
  (reply?'':button('device-slow','Slow · 0.75×')),!reply);
 const pathAudio=()=>{
  if(quiet)return '';
  if(!undecided)return clip(answer)?button('follow-voice:'+v.scene,icon('play')+'Hear reply'):device(true);
  return '<div class="phrase-tools">'+[false,true].map(alt=>{
   const line=turn(v.scene,2,false,alt)[2],label=alt?'second example':'first example';
   const suffix=alt?'second':'first';
   return clip(line)?button('follow-'+suffix+':'+v.scene,'Hear '+label):
    deviceControls(button('device-'+suffix,'Device voice · '+label));
  }).join('')+'</div>';
 };
 const queued=hasReply(state,v.scene,v.continuation!);
 const review=button('queue',queued?'In My Chinese · Remove from review':'Review tomorrow');
 const remembered=personal(state,v.scene)?.[replyField(round,branch)];
 const cue=remembered?'Try recalling your own reply':spoken?'Say your reply aloud':'Think of a reply';
 const tools=(audio?button('follow-listen:'+v.scene,icon('listen')+'Replay')+button('follow-slow:'+v.scene,'Slow · 0.75×'):device(false))+
  (!help&&!compared?button('follow-help',show?'Show meaning':'Read the question'):'');
 const questionLine='<div class="utterance"><span lang="zh-Hans">'+punctuate(question,'？')+'</span>'+
  pronunciation(question,py)+(help||compared?'<p>'+meaning+'</p>':'')+'</div>';
 const answerLine='<div class="utterance own"><span lang="zh-Hans">'+punctuate(answer,'。')+'</span>'+
  pronunciation(answer,py)+'<p>'+translation+'</p></div>';
 const later=round===2?button('more','Next question','primary'):'';
 const retry=button('retry',help?'Try once without help':'Try this question again');
 const guide=help&&!compared?'<details class="reply-guide"><summary>Give me a reply idea</summary><p>'+translation+'</p>'+
  (round===2?'<p>'+turn(v.scene,2,false,true)[3]+'</p>':'')+'</details>':'';
 const finish=preview?(later?'':button('signin','Continue to sign in','primary')):
  button('practice','Practice the opening exchange',later?'light':'primary');
 return '<small class="follow-label">Question '+round+' of 3 · '+(variation?'New wording · ':'')+'Draft practice</small>'+
  '<h1 tabindex="-1">'+(compared?round===2?'Compare replies':'One way to reply':'Keep talking')+'</h1>'+
  (show?questionLine:'<p>Listen to the next question.</p>')+
  (tools?'<div class="phrase-tools">'+tools+'</div>':'')+
  (compared?replyInput(spoken&&!preview,true)+(round===2?paths(v.scene,py,help,branch,undecided):answerLine)+pathAudio()+
    (!preview?'<div class="reply-options">'+mine(state,v.scene,round,branch)+review+'</div>':'')+(undecided?'':later)+retry+finish+(preview&&round===3?button('again','Try again'):''):
   guide+'<p class="intention">'+cue+'.</p>'+replyInput(spoken&&!preview,false)+button('follow-compare','Compare with an example','primary')+
    (preview?'':button('practice','Go to practice')));
}
export function savedReplies(state:Snapshot,id:string){
 const p=personal(state,id);
 return ([[2,false],[3,false],[3,true]] as const).map(([n,branch])=>{
  if(!p?.[replyField(n,branch)])return '';
  const [q,en]=turn(id,n,false,branch);
  return '<div class="saved-reply"><span lang="zh-Hans">'+punctuate(q,'？')+'</span><small>'+en+'</small>'+mine(state,id,n,branch)+'</div>';
 }).join('');
}
