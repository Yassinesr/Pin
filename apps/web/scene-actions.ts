import {reviewDialog} from './reply-review.js';
import {replyMedia,watchVoices} from './reply-media.js';
import {compareWording} from './follow-up.js';
import {turn,replyField,matchesBranch} from '../../packages/learning-engine/continuations.js';
import {active,replyDrills,continueScene,hasReply,queueReply,removeReply,beginScene,endScene,editPersonal,personal,related,strengthen,updateEntry,type Entry} from '../../packages/learning-engine/encounters.js';
import {initial,type Snapshot} from '../../packages/learning-engine/session.js';
import type {Release} from '../../packages/learning-engine/content.js';
import {sceneById} from './scene-library.js';
import {chooseTopic,encounterView,personalEditor} from './encounter.js';

type Host={
 root:HTMLElement;live:HTMLElement;release:Release;
 state:()=>Snapshot;commit:(fn:()=>Snapshot,redraw?:boolean,focus?:string)=>Promise<void>;
 navigate:(page:string,paused:boolean)=>void;render:()=>void;clip:(text:string)=>string|undefined;
};
const now=()=>new Date().toISOString();
export function sceneActions(h:Host){
 const media=replyMedia(h.root),unwatch=watchVoices(h.root);
 let attempt='';
 function clearAttempt(){attempt='';media.discard()}
 function restoreAttempt(){
  const state=h.state(),v=active(state),c=v?.continuation;
  if(!v||v.phase!=='example'||!c)return;
  const input=h.root.querySelector<HTMLTextAreaElement>('.response-input textarea');
  if(input)input.value=attempt;
  const box=h.root.querySelector<HTMLElement>('.response-copy');
  if(box&&attempt){
   const model=turn(v.scene,c.round,c.variation,c.branch)[2];
   const own=personal(state,v.scene)?.[replyField(c.round,c.branch)];
   const same=compareWording(attempt,model);
   box.hidden=false;
   box.querySelector('p')!.textContent=attempt;
   box.querySelector('[data-comparison]')!.textContent=same==='same'?'Same wording as the example.':
    own&&compareWording(attempt,own)==='same'?'Same wording as your saved reply.':
    c.round===2&&c.branch&&matchesBranch(v.scene,attempt)?'Your wording fits the selected reply. You can switch below.':
    c.round===2?'Choose the closest example below. Other replies can work too.':
    'Compare the meaning with the example. Other replies can work too.';
  }
  media.draw();
 }
 let player:HTMLAudioElement|undefined;
 function stop(){
  media.stop();
  if(player){player.pause();player=undefined}
  h.root.querySelectorAll('.sounds').forEach(el=>el.classList.remove('sounds'));
 }
 function play(id:string,action='listen'){
  stop();
  const s=h.state(),v=active(s),scene=sceneById(id)!;
  if(s.preferences?.sound==='quiet'||v?.mode==='quiet')return;
  const extra=action.startsWith('follow-')&&v?.phase==='example'&&v.continuation;
  const option=action==='follow-first'||action==='follow-second';
  if(option&&(!extra||!extra.undecided))return;
  const reply=action==='voice'||action==='follow-voice'||option,slow=action==='slow'||action==='follow-slow';
  const lines=extra&&turn(id,extra.round,extra.variation,option?action==='follow-second':extra.branch);
  const src=h.clip(lines?lines[reply?2:0]:reply?scene.reply:scene.prompt);
  const el=h.root.querySelector<HTMLElement>('[data-action="scene:'+action+':'+id+'"]');
  const status=h.root.querySelector('[data-audio-status]')??h.live;
  const done=(success:boolean)=>{
   stop();
   status.textContent=success?'Playback finished.':'Audio unavailable. You can read the line instead.';
   if(extra&&!success&&!reply&&!extra.compared&&!extra.help&&active(h.state())?.continuation===extra){
    const input=h.root.querySelector<HTMLTextAreaElement>('.response-input textarea');
    if(input)attempt=input.value.trim();
    void h.commit(()=>continueScene(h.state(),'support')).then(()=>{
     const current=active(h.state());
     if(current?.id===v.id&&current.continuation?.round===extra.round)restoreAttempt();
    });
    return;
   }
   if(!v||v.scene!==id||v.id!==active(h.state())?.id||reply||!['hear','return'].includes(v.phase))return;
   if(v.phase==='return'&&success)return;
   const patch=v.phase==='return'?{returnHelp:true}:success?{plays:v.plays+1,slow:v.slow||slow}:{unavailable:true,transcript:true};
   void h.commit(()=>updateEntry(h.state(),patch),true,'scene:'+action+':'+id);
  };
  if(!src){done(false);return}
  const a=player=new Audio(src);
  a.playbackRate=slow?.75:1;
  el?.classList.add('sounds');status.textContent='Playing…';
  a.onended=()=>{if(a===player)done(true)};
  a.onerror=()=>{if(a===player)done(false)};
  a.play().catch(()=>{if(a===player)done(false)});
 }
 function playNext(){
  const v=active(h.state());
  if(v?.phase!=='example'||!v.continuation||v.continuation.compared||v.continuation.help)return;
  if(h.clip(turn(v.scene,v.continuation.round,v.continuation.variation,v.continuation.branch)[0]))play(v.scene,'follow-listen');
 }
 async function begin(id:string,source?:string){
  stop();h.navigate('today',false);
  await h.commit(()=>beginScene(h.state(),crypto.randomUUID(),id,now(),source));
  if(active(h.state())?.scene===id)play(id);
 }
 async function act(raw:string){
  stop();
  const [action,arg]=raw.split(':');
  const s=h.state(),v=active(s),scene=sceneById(arg);
  const c=v?.continuation;
  if(action==='drill'){
   if(!v||v.phase!=='practice'||v.mode==='quiet'||s.preferences?.sound==='quiet'||!s.run?.feedback||s.run.cursor!==0)return;
   const [index,part]=arg.split('-'),drill=replyDrills(v)[Number(index)];
   const text=drill&&(part==='q'?drill.prompt[0]:part==='a'?drill.prompt[2]:drill.alternative?.[2]);
   const status=h.root.querySelector<HTMLElement>('.scene-drills [role=status]');
   if(!text||!status)return;
   const src=h.clip(text);
   if(!src){media.speak(text,msg=>status.textContent=msg);return}
   const audio=player=new Audio(src);
   const report=(msg:string)=>{if(player===audio)status.textContent=msg};
   audio.onended=()=>report('Playback finished.');
   const fail=()=>report('Audio unavailable. Read the text instead.');
   audio.onerror=fail;
   report('Playing…');void audio.play().catch(fail);
   return;
  }
  if(v?.phase==='example'&&c){
   const input=h.root.querySelector<HTMLTextAreaElement>('.response-input textarea');
   if(input)attempt=input.value.trim();
   if(action==='record'&&v.mode==='speak'&&!c.compared){await media.record();return}
   if(action==='hear-mine'){media.listen();return}
   if(action==='discard-clip'){media.discard();h.live.textContent='Recording deleted.';return}
   if(['pause','practice','more','alternate-next','again','signin','retry'].includes(action))clearAttempt();
   else media.release();
   const option=action==='device-first'||action==='device-second';
   if(option&&!c.undecided)return;
   if(option||action==='device-question'||action==='device-reply'||action==='device-slow'){
    const reply=option||action==='device-reply';
    const text=turn(v.scene,c.round,c.variation,option?action==='device-second':c.branch)[reply?2:0];
    if(v.mode!=='quiet'&&s.preferences?.sound!=='quiet'&&(!reply||c.compared)&&!h.clip(text))media.speak(text,undefined,action==='device-slow'?.75:1);
    return;
   }
  }
  if(action==='review'){
   reviewDialog(h,media,stop);
   return;
  }
  if(action==='queue'&&v&&c?.compared&&v.phase==='example'){
   const exists=hasReply(s,v.scene,c);
   await h.commit(()=>exists?removeReply(s,v.scene,c.round,c.branch):queueReply(s,now()),true,'scene:queue');
   restoreAttempt();return;
  }
  if(action==='pause'){h.navigate('today',true);h.render();return}
  if(action==='resume'){h.navigate('today',false);h.render();playNext();return}
  if(action==='leave'&&v&&!s.run){
   h.navigate('today',true);
   await h.commit(()=>({...s,journal:{...s.journal!,active:undefined}}));return;
  }
  if(action==='finish'||action==='journal'){
   h.navigate(action==='journal'?'proof':'today',true);await h.commit(()=>endScene(s,now()));return;
  }
  if(scene){
   const p=personal(s,arg);
   const open=()=>{
    const details=h.root.querySelector<HTMLDetailsElement>('[data-kept="'+arg+'"]');
    if(details){details.open=true;details.querySelector('summary')?.focus()}
   };
   const save=async(patch:Parameters<typeof editPersonal>[2])=>{
    if(s!==h.state())return;
    await h.commit(()=>editPersonal(s,arg,patch,now()),true,'scene:'+raw);
    restoreAttempt();open();
   };
   switch(action){
    case 'follow-first':case 'follow-second':
    case 'follow-listen':case 'follow-slow':case 'follow-voice':
    case 'listen':case 'slow':case 'voice':play(arg,action);return;
    case 'second':case 'third':case 'alternate':
     personalEditor(s,scene,false,value=>void save({[action]:value||undefined}),action==='second'?2:3,
      v?.scene===arg&&v.phase==='example'&&c?.compared&&replyField(c.round,c.branch)===action?attempt:'',action==='alternate');
     return;
    case 'open':open();return;
    case 'save':await save({saved:!p?.saved});return;
    case 'note':case 'edit':personalEditor(s,scene,action==='note',value=>void save(action==='note'?{note:value||undefined}:{example:value||undefined}));return;
    case 'delete':if(window.confirm('Remove the saved expression, personal replies and challenge notes? Your practice history stays.'))await save(null);return;
    case 'accepted':case 'later':case 'attempted':case 'used':await save({challenge:action});return;
    case 'skip':await save({challenge:undefined});return;
    case 'repeat':await begin(arg);return;
    case 'related':{
     const next=related(s,scene);
     if(next){
      if(v)await h.commit(()=>endScene(s,now()),false);
      await begin(next.id,arg);
     }
     return;
    }
   }
  }
  if(!v)return;
  const update=(patch:Partial<Entry>)=>h.commit(()=>updateEntry(s,patch));
  switch(action){
   case 'more':case 'alternate-next':
    await h.commit(()=>continueScene(c?.undecided?continueScene(s,action==='more'?'original':'switch'):s,'more'));
    playNext();break;
   case 'follow-help':await h.commit(()=>continueScene(s,'support'));restoreAttempt();break;
   case 'follow-compare':await h.commit(()=>continueScene(s,'compare',attempt));restoreAttempt();break;
   case 'switch':
    await h.commit(()=>continueScene(s,'switch'),true,'scene:switch');restoreAttempt();
    h.root.querySelector<HTMLElement>('.reply-paths [aria-pressed=true]')?.scrollIntoView({block:'nearest'});
    h.live.textContent='Next question follows '+turn(v.scene,2,false,active(h.state())?.continuation?.branch)[3];
    break;
   case 'retry':await h.commit(()=>continueScene(s,'retry'));playNext();break;
   case 'pick':await update(chooseTopic(v,arg));break;
   case 'hint':await update({hint:true});break;
   case 'transcript':await update({transcript:true});break;
   case 'help':await update({replyHelp:true});break;
   case 'pinyin':await update({pinyin:true});break;
   case 'meaning':await update({meaning:true});break;
   case 'compare':case 'show':await update({phase:'example',response:action==='show'?'shown':v.mode==='speak'?'spoken':'thought'});break;
   case 'practice':await h.commit(()=>strengthen(s,h.release,now()));break;
   case 'return-help':await update({returnHelp:true});break;
   case 'reflect':await update({phase:'reflection'});break;
   case 'show-again':await update({phase:'ending',rating:'shown'});break;
   case 'remembered':case 'learning':await update({phase:'ending',rating:action});break;
  }
 }
 const suspend=()=>{stop();clearAttempt();document.querySelector<HTMLDialogElement>('dialog.reply-review[open]')?.close()};
 // A background tab keeps its current text. Never keep the microphone or a clip live.
 const hidden=()=>{if(document.hidden){stop();media.discard()}};
 window.addEventListener('pagehide',suspend);
 document.addEventListener('visibilitychange',hidden);
 function dispose(){
  unwatch();suspend();window.removeEventListener('pagehide',suspend);
  document.removeEventListener('visibilitychange',hidden);
 }
 return {act,stop,begin,play,suspend,dispose};
}

// The unauthenticated sample shares the learning UI but cannot write to a
// learner profile. Only signing in opens an account-scoped store.
export function previewScene(root:HTMLElement,live:HTMLElement,release:Release,clip:Host['clip'],exit:()=>void){
 let state=initial(release);
 const render=()=>{
  root.innerHTML=encounterView(state,true,clip);
  root.querySelector('h1')?.focus({preventScroll:true});
 };
 const preview=sceneActions({root,live,release,clip,state:()=>state,navigate:()=>{},render,
  commit:async fn=>{state=fn();render()}});
 const start=()=>{state=initial(release);void preview.begin('coffee')};
 function click(ev:MouseEvent){
  const key=(ev.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')?.dataset.action;
  if(!key?.startsWith('scene:'))return;
  ev.stopImmediatePropagation();
  preview.stop();
  if(key==='scene:signin'){root.removeEventListener('click',click,true);preview.dispose();exit()}
  else if(key==='scene:again'){preview.suspend();start()}
  else void preview.act(key.slice(6));
 }
 root.addEventListener('click',click,true);
 start();
}
