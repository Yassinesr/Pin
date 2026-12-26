import {rehearsalDue} from './rehearsal.js';
import {turn,matchesBranch,matchesOriginal,type Round,type Continuation} from './continuations.js';
import {sceneById,scenes,type Scene} from './scene-library.js';
import {sceneTargets} from './scene-plan.js';
import {cards,closeReview,startMix,type Snapshot} from './session.js';
import {cardKey} from './scheduler.js';
import {baseLevel} from './placement.js';
import {changePreferences,localDate} from './preferences.js';
import type {Release} from './content.js';
import type {Sound} from './speaking.js';

export type Phase='hear'|'reply'|'example'|'practice'|'return'|'reflection'|'ending';
export type Entry={
 id:string; scene:string; at:string; mode:Sound; phase:Phase;
 continuation?:Continuation; completedAt?:string; replyHelp?:boolean; listeningPractice?:boolean; plays:number; slow:boolean; transcript:boolean; pinyin:boolean; meaning:boolean; hint:boolean;
 unavailable:boolean; attempts:number; first?:'match'|'miss'|'unsure';
 response?:'thought'|'spoken'|'shown'; returnHelp:boolean;
 rating?:'remembered'|'learning'|'shown'; previous?:string; variationOf?:string;
};
export type Personal={scene:string; saved?:boolean; example?:string; second?:string; third?:string; alternate?:string; challenge?:'later'|'accepted'|'attempted'|'used'; note?:string; updated:string};
export type ReplyReview={scene:string;round:Round;at:string;variation?:boolean;branch?:true;step?:number};
export type Journal={active?:Entry;replies?:ReplyReview[]; visits:Entry[]; personal:Personal[]};
export const journal=(s:Snapshot):Journal=>s.journal??{visits:[],personal:[]};
export const active=(s:Snapshot)=>s.journal?.active;
export const personal=(s:Snapshot,id:string)=>s.journal?.personal.find(p=>p.scene===id);
export function editPersonal(s:Snapshot,scene:string,patch:Partial<Pick<Personal,'saved'|'example'|'second'|'third'|'alternate'|'challenge'|'note'>>|null,updated:string):Snapshot{
 const j=journal(s),other=j.personal.filter(p=>p.scene!==scene);
 const data={...personal(s,scene),...patch,scene,updated};
 return {...s,journal:{...j,personal:patch&&(data.saved||data.example||data.second||data.third||data.alternate||data.challenge||data.note)?[data,...other]:other}};
}
export function related(s:Snapshot,scene:Scene){
 const past=journal(s).visits;
 const choices=scenes.filter(x=>x.id!==scene.id&&x.pattern===scene.pattern);
 if(!choices.length)return scenes.find(x=>x.id!==scene.id&&x.art===scene.art);
 const rank=(x:Scene)=>past.map(a=>a.scene).lastIndexOf(x.id);
 return choices.sort((a,b)=>rank(a)-rank(b)||Number(b.reply===scene.reply)-Number(a.reply===scene.reply)||Math.abs(a.band-scene.band)-Math.abs(b.band-scene.band))[0];
}
export const cleanHearing=(v:Entry)=>v.mode!=='quiet'&&v.plays===1&&!v.slow&&!v.transcript&&!v.hint&&!v.meaning&&!v.pinyin&&!v.unavailable&&v.first==='match';
const neededHelp=(v:Entry)=>v.first!=='match'||v.response==='shown'||v.rating==='learning'||
 v.rating==='shown'||v.replyHelp||v.continuation?.help||v.continuation?.secondHelp;

// A due word can be reviewed in a different scene's mix. Cap automatic
// repetition of the situation, without changing card dates or pinned choices.
export function rotateScene(s:Snapshot){
 const visits=journal(s).visits,last=visits.at(-1),previous=visits.at(-2);
 if(!last||!previous||s.preferences?.sceneId||active(s))return;
 if(previous.scene!==last.scene&&!(neededHelp(previous)&&neededHelp(last)))return;
 if(last.unavailable&&!neededHelp(last))return;
 return sceneById(last.scene);
}
function nearbyScene(s:Snapshot,source:Scene){
 const band=baseLevel(s),topics=s.preferences?.topics??[];
 const visits=journal(s).visits,lastSeen=new Map(visits.map((v,i)=>[v.scene,i]));
 const recent=new Set(visits.slice(-3).map(v=>v.scene));
 const candidates=scenes.filter(x=>!recent.has(x.id)&&Math.abs(x.band-band)<=1);
 const weight=(x:Scene)=>Number(topics.length>0&&!topics.includes(x.group))*8+
  Number(x.band!==band)*3+Number(x.pattern!==source.pattern)*2+Number(lastSeen.has(x.id))*4;
 return candidates.sort((a,b)=>weight(a)-weight(b)||(lastSeen.get(a.id)??-1)-(lastSeen.get(b.id)??-1))[0];
}
export function recommendScene(s:Snapshot,r:Release,at:string){
 const {visits,active}=journal(s);
 const pinned=sceneById(active?.scene??s.preferences?.sceneId);
 if(pinned)return pinned;
 const repeated=rotateScene(s);
 if(repeated)return nearbyScene(s,repeated);
 const deck=cards(s,r);
 const ranked=[...new Set(visits.map(v=>v.scene))].map(id=>{
  const scene=sceneById(id)!;
  const times=sceneTargets(r,scene).items.map(q=>deck.get(cardKey(q))).filter(c=>!!c).map(c=>Date.parse(c.dueAt));
  return {scene,due:Math.min(...times)};
 }).filter(x=>x.due<=Date.parse(at)).sort((a,b)=>a.due-b.due);
 if(ranked.length)return ranked[0].scene;
 const last=visits.at(-1);
 // When no cards are due, revisit supported listening on a later practice
 // day. A silent visit or failed playback tells us nothing about hearing.
 if(s.preferences?.sound!=='quiet'){
  const today=localDate(new Date(at));
  const heard=new Map<string,Entry>(),practicedToday=new Set<string>();
  for(const v of visits){
   if(localDate(new Date(v.completedAt??v.at))>=today)practicedToday.add(v.scene);
   if(v.mode!=='quiet'&&!v.unavailable&&v.plays)heard.set(v.scene,v);
  }
  const retry=[...heard.values()].filter(v=>!cleanHearing(v)&&!practicedToday.has(v.scene))
   .sort((a,b)=>Date.parse(a.at)-Date.parse(b.at))[0];
  if(retry)return sceneById(retry.scene)!;
 }
 const band=baseLevel(s);
 const topics=s.preferences?.topics??[];
 const seen=new Set(visits.map(v=>v.scene));
 if(last&&neededHelp(last))return nearbyScene(s,sceneById(last.scene)!);
 const similar=last&&related(s,sceneById(last.scene)!);
 const variation=similar&&Math.abs(similar.band-band)<=1?similar:undefined;
 if(variation&&!seen.has(variation.id)&&(!topics.length||topics.includes(variation.group)))return variation;
 // Topics shape discovery only. Never displace an interruption, a chosen
 // situation, due words or a supported listening retry.
 if(topics.length){
  const choices=scenes.filter(x=>topics.includes(x.group)&&!seen.has(x.id)&&Math.abs(x.band-band)<=1);
  const previousGroup=sceneById(last?.scene)?.group;
  const weight=(x:Scene)=>Math.abs(x.band-band)*2+Number(previousGroup===x.group);
  choices.sort((a,b)=>weight(a)-weight(b));
  if(choices.length)return choices[0];
 }
 if(variation&&!seen.has(variation.id))return variation;
 const pool=scenes.filter(x=>x.band===band);
 if(s.preferences?.goals?.includes('write'))pool.sort((a,b)=>Number(b.key.includes(b.write))-Number(a.key.includes(a.write)));
 return pool.find(x=>!seen.has(x.id))??pool[visits.length%pool.length];
}
export function beginScene(s:Snapshot,id:string,scene:string,at:string,variationOf?:string):Snapshot{
 if(s.run||s.reconstruct?.active||active(s)||!sceneById(scene)||journal(s).visits.some(a=>a.id===id)||s.history.some(run=>run.id===id))throw Error('Scene already in progress');
 const j=journal(s),mode=s.preferences?.sound??'listen';
 const previous=[...j.visits].reverse().find(x=>x.scene===scene);
 const recent=j.visits.at(-1);
 if(!variationOf&&recent&&recent.scene!==scene&&sceneById(recent.scene)?.pattern===sceneById(scene)?.pattern)variationOf=recent.scene;
 const v:Entry={id,scene,at,mode,phase:'hear',plays:0,slow:false,transcript:mode==='quiet',pinyin:false,meaning:false,hint:false,
  unavailable:false,attempts:0,returnHelp:false,previous:previous?.id,variationOf};
 return {...changePreferences(s,{sceneId:undefined}),sampleSeen:true,journal:{...j,active:v}};
}
export function updateEntry(s:Snapshot,patch:Partial<Entry>):Snapshot{
 const v=active(s);
 if(!v)throw Error('Missing encounter');
 return {...s,journal:{...journal(s),active:{...v,...patch}}};
}
// Use help and path choices for ungraded recall only. These prompts never
// replace due cards or count as observations of the opening exchange.
export function replyDrills(v:Entry){
 const c=v.continuation;
 if(!c)return [];
 const rounds:Round[]=[];
 if(c.secondHelp||c.round===2&&c.help)rounds.push(2);
 if(c.round===3&&(c.help||c.branch))rounds.push(3);
 return rounds.map(round=>({
  round,
  prompt:turn(v.scene,round,!c.variation,c.branch),
  alternative:round===2?turn(v.scene,2,false,!c.branch):undefined
 }));
}
export function continueScene(s:Snapshot,action:'more'|'support'|'compare'|'switch'|'original'|'retry',attempt=''):Snapshot{
 const v=active(s),c=v?.continuation;
 if(v?.phase!=='example')throw Error('Compare the opening exchange first');
 if(action==='more'){
  if(c&&(!c.compared||c.undecided||c.round===3))throw Error('No next question');
  const previous=c&&[...journal(s).visits].reverse().find(x=>x.scene===v.scene&&
   x.continuation?.round===3&&x.continuation.branch===c.branch&&x.continuation.compared);
  const variation=!!previous&&!previous.continuation?.variation;
  return updateEntry(s,{continuation:{round:c?3:2,compared:false,help:false,variation,...(c?.help?{secondHelp:true}:{}),...(c?.branch?{branch:true}:{})}});
 }
 if(action==='switch'||action==='original'){
  if(!c?.compared||c.round!==2)throw Error('Compare the second reply first');
  const {undecided,...rest}=c;
  return updateEntry(s,{continuation:{...rest,branch:action==='original'||c.branch?undefined:true}});
 }
 if(action==='retry'){
  if(!c?.compared)throw Error('Compare before retrying');
  const {undecided,...rest}=c;
  return updateEntry(s,{continuation:{...rest,compared:false,help:false,branch:c.round===3?c.branch:undefined}});
 }
 if(!c||c.compared)throw Error('No open question');
 if(action==='support')return updateEntry(s,{continuation:{...c,help:true}});
 const branch=c.round===2&&matchesBranch(v.scene,attempt)?true:c.branch;
 const unknown=c.round===2&&attempt.trim()&&!branch&&!matchesOriginal(v.scene,attempt);
 return updateEntry(s,{continuation:{...c,compared:true,...(unknown?{undecided:true}:{}),...(branch?{branch}:{})}});
}
export function strengthen(s:Snapshot,r:Release,at:string):Snapshot{
 const v=active(s);
 if(!v||v.phase!=='example')throw Error('Compare your reply first');
 const listening=v.mode!=='quiet'&&!v.unavailable&&v.plays>0&&(v.slow||v.transcript||v.plays>1);
 const support=v.first!=='match'||v.hint||v.meaning||v.response==='shown';
 const familiar=!support&&(baseLevel(s)>0||!!v.previous);
 const state=updateEntry(s,{phase:'practice',listeningPractice:listening});
 return startMix(state,r,v.id,v.id,at,[],undefined,{id:v.scene,support,listening,familiar});
}
// Commit the transition together with the final answer. An early exit never
// records a completed conversation. Retain the original run for normal review.
export function returnToScene(s:Snapshot):Snapshot{
 const v=active(s);
 if(!v||v.phase!=='practice'||s.run?.stage!=='review'||s.run.id!==v.id)return s;
 if(s.run.early)return {...s,journal:{...journal(s),active:undefined}};
 return updateEntry(s,{phase:'return'});
}
export function endScene(s:Snapshot,completedAt:string):Snapshot{
 const j=journal(s),v=j.active;
 if(!v||v.phase!=='ending'||s.run?.stage!=='review'||s.run.id!==v.id)throw Error('Return to the exchange first');
 return {...closeReview(s),journal:{...j,active:undefined,visits:[...j.visits,{...v,completedAt}]}};
}

export function evidence(s:Snapshot,v:Entry){
 const messages:string[]=[];
 const before=journal(s).visits.find(x=>x.id===v.previous);
 if(cleanHearing(v)){
  messages.push(before?.transcript&&before.plays>0&&before.first==='match'&&before.mode!=='quiet'&&!before.unavailable?
   'Last time you opened the transcript. This time you picked the topic on the first listen.':
   'You picked the topic on the first listen without opening the transcript.');
 }else if(v.first==='match'&&!v.hint&&!v.meaning){
  if(v.transcript)messages.push('You identified the topic with the question in writing.');
  else if(v.slow&&v.plays)messages.push('You identified the topic with slower audio.');
  else if(v.plays>1)messages.push('You identified the topic after replaying the question.');
 }
 const run=s.run?.id===v.id?s.run:s.history.find(x=>x.id===v.id);
 const event=run?.events.find(e=>e.itemId==='exchange-'+v.scene);
 if(event?.outcome==='correct')messages.push(event.hintLevel?'You rebuilt the question with a hint.':'You put the original question back together.');
 if(before?.completedAt&&v.response&&v.response!=='shown'&&Date.parse(v.at)-Date.parse(before.completedAt)>=86400000){
  messages.push('You tried the reply again after a day or more, before seeing the example.');
 }
 if(v.rating==='remembered')messages.push('You said the reply came to mind when you tried again.');
 if(v.rating==='learning'||!messages.length)messages.push('Next time, try recalling the reply before you look.');
 return messages;
}

// A self-directed review never changes the evidence used to choose a lesson.
export const replyDue=(ref:ReplyReview)=>rehearsalDue(Date.parse(ref.at),ref.step??0);
export function replyQueue(s:Snapshot){
 return [...(journal(s).replies??[])].sort((a,b)=>replyDue(a)-replyDue(b));
}
export const reviewTurn=(ref:ReplyReview)=>turn(ref.scene,ref.round,!ref.variation,ref.branch);
// Question two has one shared schedule. With no clear new intent, keep
// both examples available even for older reviews that never stored a path.
export function reviewExamples(ref:ReplyReview,attempt=''){
 if(ref.round===3)return [reviewTurn(ref)];
 const first=turn(ref.scene,2),other=turn(ref.scene,2,false,true);
 if(matchesBranch(ref.scene,attempt))return [other];
 if(matchesOriginal(ref.scene,attempt))return [first];
 return [first,other];
}
export const reviewQuestion=(ref:ReplyReview)=>reviewTurn(ref)[0];
// Both paths ask the same second question but have independent closings.
export function hasReply(s:Snapshot,scene:string,c:Continuation){
 return journal(s).replies?.some(x=>x.scene===scene&&x.round===c.round&&(c.round===2||x.branch===c.branch));
}
export function queueReply(s:Snapshot,at:string):Snapshot{
 const j=journal(s),v=j.active,c=v?.continuation;
 if(v?.phase!=='example'||!c?.compared)throw Error('Compare a reply first.');
 const replies=j.replies??[];
 if(hasReply(s,v.scene,c))return s;
 const ref:ReplyReview={scene:v.scene,round:c.round,at};
 if(c.variation)ref.variation=true;
 if(c.round===3&&c.branch)ref.branch=true;
 return {...s,journal:{...j,replies:[...replies,ref]}};
}
export function removeReply(s:Snapshot,scene:string,round:Round,branch?:true):Snapshot{
 const j=journal(s),replies=(j.replies??[]).filter(x=>x.scene!==scene||x.round!==round||round===3&&x.branch!==branch);
 return {...s,journal:{...j,replies}};
}
export function rateReply(s:Snapshot,ref:ReplyReview,remembered:boolean,at:string):Snapshot{
 const j=journal(s);
 if(!j.replies?.includes(ref)||replyDue(ref)>Date.parse(at))throw Error('This question is not due.');
 const step=remembered?(ref.step??0)+1:0;
 if(step===3)return removeReply(s,ref.scene,ref.round,ref.branch);
 return {...s,journal:{...j,replies:j.replies.map(x=>x===ref?{...x,step,at}:x)}};
}
