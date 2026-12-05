import {classify,firstLookNeeded,type Observation,type Outcome,type ProbeEvidence} from './index.js';
import {validateRelease,classifyItem,type Response,type Release,type Item} from './content.js';
import {buildFirstLook,buildMatchedCheck,audioReady} from './probes.js';
import {baseline,deriveCards,cardKey} from './scheduler.js';
import {fsrsScheduler} from './fsrs.js';
import type {Preferences} from './preferences.js';
export const CAP=24;
/** Probe observations must be valid first answers for every frozen slot. */
function validProbeEvent(e:Event,mode:'first_look'|'check'):boolean{return e.mode===mode&&e.firstAttempt&&e.hintLevel===0&&['correct','incorrect','not_sure'].includes(e.outcome);}
function validProbePlan(run:Run,mode:'first_look'|'check'):boolean{return run.plan.length>0&&run.events.length===run.plan.length&&run.events.every((e,i)=>validProbeEvent(e,mode)&&e.itemId===run.plan[i].itemId&&e.itemVersion===run.plan[i].itemVersion);}
export function completeCheck(run:Run):boolean{return !!run.checkComplete&&run.stage==='review'&&validProbePlan(run,'check');}
// A completed first-look flag survives the transition to the practice plan. Historical
// runs with invalid observations are still quarantined, including previously stored flags.
function completeFirstLook(run:Run):boolean{const probe=run.events.filter(e=>e.mode==='first_look');return !!run.probeComplete&&probe.length>0&&probe.every(e=>validProbeEvent(e,'first_look'));}
export type Stage='first_look'|'probe_review'|'practice'|'check'|'review';
export interface Slot {itemId:string;itemVersion:string;options:readonly number[];transfer?:boolean;guard?:boolean}
export interface Event extends Observation {releaseId:string;itemVersion:string;familyId:string;response:Response;occurredAt:string;recordingId?:string;voice?:'A'|'B'|'C';replayCount?:number;transfer?:boolean;guard?:boolean;}
export type Focus='recognition'|'sentence'|'grammar'|'construction'|'listening';
export type Draft=number|'not_sure'|readonly string[]|null;
export interface Run {focus?:Focus;introductions?:readonly string[];introductionCursor?:number;id:string;seed:string;stage:Stage;plan:readonly Slot[];cursor:number;events:readonly Event[];probeComplete:boolean;feedback:boolean;hint:0|1|2|3;draft:Draft;early:boolean;guards?:number;guardAt?:number;stopAfterNext?:boolean;heard?:boolean;replays?:number;checkComplete?:boolean;availableAudio?:readonly string[];schedulerVersion?:string;}
export interface Snapshot {reconstruct?:import('./reconstruct.js').Reconstruction;sampleSeen?:boolean;introducedTargets?:readonly string[];preferences?:Preferences;schema:1;releaseId:string;revision:number;run:Run|null;history:readonly Run[];exposures:readonly string[];completedPracticeDates:readonly string[];lastCheckAt:string|null;}
export const initial=(release:Release):Snapshot=>({schema:1,releaseId:release.id,revision:0,run:null,history:[],exposures:[],completedPracticeDates:[],lastCheckAt:null});
function hash(s:string):number{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function order<T>(items:readonly T[],seed:string,key:(x:T)=>string):T[]{return [...items].sort((a,b)=>hash(seed+':'+key(a))-hash(seed+':'+key(b))||(key(a)<key(b)?-1:key(a)>key(b)?1:0));}
export function item(r:Release,s:Slot):Item {const q=r.items.find(q=>q.id===s.itemId&&q.version===s.itemVersion);if(!q)throw Error('Pinned item unavailable');return q;}
function slot(q:Item,seed:string):Slot{return {itemId:q.id,itemVersion:q.version,options:order([0,1,2,3],seed+q.id,String)};}
const events=(s:Snapshot)=>[...s.history.flatMap(r=>r.events),...(s.run?.events??[])];
/** Only completed eligible probe sets may inform adaptation or learner-facing evidence. */
export function eligibleObservations(s:Snapshot,r:Release):Event[]{return [...s.history,...(s.run?[s.run]:[])].flatMap(run=>run.events.filter(e=>{
 if(e.outcome==='skipped'||e.outcome==='technical_failure'||!e.firstAttempt)return false;
 if(e.mode==='practice')return true;
 if(e.mode==='check')return completeCheck(run);
 if(e.mode!=='first_look'||!completeFirstLook(run))return false;
 const t=r.targets.find(t=>t.id===e.targetId);const own=run.events.filter(x=>x.mode==='first_look'&&x.targetId===e.targetId&&x.outcome!=='skipped'&&x.outcome!=='technical_failure');
 return !!t&&own.some(x=>x.modality==='written')&&(!t.pairEligible||own.some(x=>x.modality==='audio'));
}));}
const focusMatch=(q:Item,focus?:Focus)=>!focus||(focus==='listening'?q.modality==='audio':q.kind===focus);
export function introductionPending(run:Run){return run.introductions?.[run.introductionCursor??0];}
function withIntroductions(s:Snapshot,r:Release,run:Run):Run{
 const targets=new Set(run.plan.flatMap(p=>{const q=item(r,p);return q.targetIds??[q.targetId]}));
 const obs=eligibleObservations(s,r);const needed=[...targets].filter(t=>r.introductions?.[t]&&!s.introducedTargets?.includes(t)&&obs.some(e=>e.mode==='first_look'&&e.targetId===t&&e.outcome!=='correct')&&!obs.some(e=>e.mode==='practice'&&e.targetId===t));
 return {...run,introductions:needed,introductionCursor:0};
}
export function acknowledgeIntroduction(s:Snapshot,r:Release):Snapshot{const run=s.run,t=run&&introductionPending(run);if(!run||run.stage!=='practice'||!t||!r.introductions?.[t])throw Error('No introduction');return currentExposure({...s,introducedTargets:[...new Set([...(s.introducedTargets??[]),t])],run:{...run,introductionCursor:(run.introductionCursor??0)+1}},r);}

const available=(q:Item,ids:readonly string[])=>q.modality==='written'||audioReady(q)&&ids.includes(q.recordingId!);
const validTime=(at:string)=>{if(!Number.isFinite(Date.parse(at)))throw Error('Invalid event time');};
function evidence(s:Snapshot,r:Release):ProbeEvidence[]{return [...s.history,...(s.run?[s.run]:[])].flatMap(run=>{if(!completeFirstLook(run))return [];const e=run.events.filter(e=>e.mode==='first_look'&&e.outcome!=='skipped'&&e.outcome!=='technical_failure');return r.targets.flatMap(t=>{const own=e.filter(x=>x.targetId===t.id);if(!own.some(x=>x.modality==='written')||t.pairEligible&&!own.some(x=>x.modality==='audio'))return [];return own.map(x=>({targetId:x.targetId,modality:x.modality,outcome:x.outcome,completedSet:true}));});});}
function eligible(s:Snapshot,r:Release):Set<string>{return new Set(r.targets.filter(t=>t.isolated&&!firstLookNeeded(t,evidence(s,r)).length).map(t=>t.id));}
const eligibleItem=(q:Item,ids:Set<string>)=>(q.targetIds??[q.targetId]).every(id=>ids.has(id));
const clash=(a:Item|undefined,b:Item|undefined)=>!!a&&!!b&&(a.family===b.family||(a.targetIds??[a.targetId]).some(x=>(b.targetIds??[b.targetId]).includes(x)));
export function cards(s:Snapshot,r:Release){const version=s.run?.schedulerVersion;const scheduler=s.run&&(!version||version===baseline.version)?baseline:fsrsScheduler;if(version&&version!==baseline.version&&version!==fsrsScheduler.version)throw Error('Unknown saved scheduler version');return deriveCards(events(s),e=>r.items.some(q=>q.id===e.itemId&&q.version===e.itemVersion&&q.kind==='recognition'&&q.bank==='practice'),scheduler);}
function planPractice(s:Snapshot,r:Release,seed:string,remaining:number,at:string,availableAudio:readonly string[],focus?:Focus):Slot[]{
 const allowed=eligible(s,r),history=eligibleObservations(s,r),deck=cards(s,r),last=new Map<string,Event>();const key=(q:Item)=>JSON.stringify([q.targetId,q.modality,q.kind,q.constructionId??null]);for(const e of history){const q=r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion);if(q&&!e.hintLevel)last.set(key(q),e);}
 const pool=r.items.filter(q=>q.bank==='practice'&&focusMatch(q,focus)&&available(q,availableAudio)&&eligibleItem(q,allowed)&&(q.kind!=='recognition'||!deck.has(cardKey(q))||Date.parse(deck.get(cardKey(q))!.dueAt)<=Date.parse(at)));
 const priority=(q:Item)=>{const c=deck.get(cardKey(q)),e=last.get(key(q));return (q.kind==='recognition'&&c&&Date.parse(c.dueAt)<=Date.parse(at)?4:0)+(e&&(e.outcome==='incorrect'||e.outcome==='not_sure')?2:0)+(q.kind==='recognition'&&!c?1:0);};
 const ranked=order(pool,seed,q=>q.id).sort((a,b)=>priority(b)-priority(a));const picked:Item[]=[];let reviewCount=0;
 while(ranked.length&&picked.length<remaining){const eligibleNext=(q:Item)=>!clash(q,picked.at(-1))&&(q.kind!=='recognition'||reviewCount<8);let i=-1;if(r.introductions&&!focus){const preferred=(q:Item)=>picked.length<2?q.kind==='recognition':picked.length===2?q.kind==='sentence':picked.length>=Math.max(3,Math.floor((picked.length+ranked.length)*2/3))?q.kind==='construction'||q.kind==='sentence':q.kind==='grammar'||q.kind==='sentence'||q.kind==='recognition';i=ranked.findIndex(q=>eligibleNext(q)&&preferred(q));}if(i<0)i=ranked.findIndex(eligibleNext);if(i<0)break;const q=ranked.splice(i,1)[0];picked.push(q);if(q.kind==='recognition')reviewCount++;}
 return picked.map(q=>slot(q,seed));
}
function currentExposure(s:Snapshot,r:Release):Snapshot{const run=s.run;if(!run||introductionPending(run)||!['first_look','practice','check'].includes(run.stage)||!run.plan[run.cursor])return s;const f=item(r,run.plan[run.cursor]).family;return s.exposures.includes(f)?s:{...s,exposures:[...s.exposures,f]};}
function replace(s:Snapshot,r:Release,run:Run):Snapshot{return currentExposure({...s,run},r);}
function fresh(id:string,seed:string,stage:Stage,plan:Slot[],availableAudio:readonly string[]):Run{return {id,seed,stage,plan,cursor:0,events:[],probeComplete:false,feedback:false,hint:0,draft:null,early:false,guards:0,guardAt:0,heard:false,replays:0,availableAudio:[...availableAudio],schedulerVersion:fsrsScheduler.version};}
export function start(s:Snapshot,r:Release,id:string,seed:string,at='1970-01-01T00:00:00Z',availableAudio:readonly string[]=[],focus?:Focus):Snapshot{validateRelease(r,true);validTime(at);if(s.releaseId!==r.id)throw Error('Release mismatch');if(s.run)return s;
 if(!id||s.history.some(x=>x.id===id))throw Error('Duplicate session');
 const ready={...r,items:r.items.filter(q=>available(q,availableAudio))};
 const relevant=new Set(ready.items.filter(q=>q.bank==='practice'&&focusMatch(q,focus)).flatMap(q=>q.targetIds??[q.targetId]));
 const probes=buildFirstLook(order(r.targets.filter(t=>!focus||relevant.has(t.id)),seed,t=>t.id),ready,evidence(s,r)).map(q=>slot(q,seed));
 const plan=probes.length?probes:planPractice(s,r,seed,CAP,at,availableAudio,focus);if(!plan.length)throw Error('No eligible local items');const run={...fresh(id,seed,probes.length?'first_look':'practice',plan,availableAudio),...(focus?{focus}:{})};return replace(s,r,probes.length?run:withIntroductions(s,r,run));}
export function draft(s:Snapshot,value:number|'not_sure'):Snapshot{const run=s.run;if(!run||introductionPending(run)||run.feedback||!['first_look','practice','check'].includes(run.stage))throw Error('No active response');if(value!=='not_sure'&&(!Number.isInteger(value)||value<0||value>3))throw Error('Invalid selection');return {...s,run:{...run,draft:value}};}
export function draftTiles(s:Snapshot,r:Release,tiles:readonly string[]):Snapshot{const run=s.run;if(!run||run.stage!=='practice'||run.feedback||introductionPending(run))throw Error('No construction response');const q=item(r,run.plan[run.cursor]);if(q.kind!=='construction'||new Set(tiles).size!==tiles.length||tiles.some(t=>!q.tiles?.includes(t)))throw Error('Invalid tiles');return {...s,run:{...run,draft:[...tiles]}};}
export function reveal(s:Snapshot,r:Release):Snapshot{const run=s.run;if(!run||run.stage!=='practice'||run.feedback||introductionPending(run))throw Error('Reveal unavailable');const q=item(r,run.plan[run.cursor]);if(!['sentence','grammar','construction'].includes(q.kind??'')||run.hint>=Math.min(3,q.hints.length)||q.modality==='audio'&&!run.heard)throw Error('No additional cue');return {...s,run:{...run,hint:(run.hint+1) as Run['hint']}};}
export function playbackComplete(s:Snapshot,r:Release,recordingId:string):Snapshot{const run=s.run;if(!run||run.feedback||!['first_look','practice','check'].includes(run.stage))throw Error('No active audio');const q=item(r,run.plan[run.cursor]);if(q.modality!=='audio'||q.recordingId!==recordingId||!available(q,run.availableAudio??[]))throw Error('Wrong recording');return {...s,run:{...run,heard:true,replays:(run.replays??0)+(run.heard?1:0)}};}
export function confirm(s:Snapshot,r:Release,eventId:string,at:string,unavailable?:'skipped'|'technical_failure'):Snapshot{
 const run=s.run;validTime(at);if(s.releaseId!==r.id||!run||introductionPending(run)||run.feedback||(!unavailable&&run.draft===null)||!['first_look','practice','check'].includes(run.stage))throw Error('No confirmed response');if(!eventId||events(s).some(e=>e.id===eventId))throw Error('Duplicate event');const q=item(r,run.plan[run.cursor]);
 if(unavailable&&q.modality!=='audio'||!unavailable&&q.modality==='audio'&&!run.heard)throw Error('Audio not completed');
 const response:Response=unavailable??(typeof run.draft==='number'?run.plan[run.cursor].options[run.draft]:run.draft!);const outcome:Outcome=classifyItem(q,response);const event:Event={id:eventId,sessionId:run.id,itemId:q.id,itemVersion:q.version,releaseId:r.id,familyId:q.family,targetId:q.targetId,modality:q.modality,mode:run.stage as Event['mode'],outcome,firstAttempt:true,hintLevel:run.hint,response,occurredAt:at,...(q.modality==='audio'?{recordingId:q.recordingId,voice:q.voice,replayCount:run.replays??0}:{}),...(run.plan[run.cursor].transfer?{transfer:true}:{}),...(run.plan[run.cursor].guard?{guard:true}:{})};const n={...run,events:[...run.events,event],feedback:run.stage==='practice'&&!unavailable};// Once a probe cannot be completed, further prompts cannot make it eligible. End
 // neutrally now rather than asking the learner to spend effort on an invalid set.
 if(unavailable&&run.stage!=='practice')return {...s,run:{...n,stage:'review',early:true,probeComplete:false,checkComplete:false,draft:null,feedback:false}};
 if(n.feedback)return {...s,run:n};if(run.stage==='practice'&&run.stopAfterNext)return finish({...s,run:n},at);return advance({...s,run:n},r,at);}
/** Reserve a never-exposed practice family 2–4 positions later, without exceeding cap or repeating target neighbors. */
function adapt(s:Snapshot,r:Release):Run{let run=s.run!;const q=item(r,run.plan[run.cursor]),e=run.events.at(-1)!;const allowed=eligible(s,r);const plan=[...run.plan];const practice=run.events.filter(e=>e.mode==='practice'&&e.outcome!=='skipped'&&e.outcome!=='technical_failure');
 if(run.stopAfterNext)return run;
 const tail=practice.slice(run.guardAt??0);const misses=tail.slice(-4).filter(e=>e.outcome==='incorrect').length;
 if(tail.length>=4&&misses>=3){const guards=(run.guards??0)+1;run={...run,guards,guardAt:practice.length,stopAfterNext:guards>=2};const easy=plan.findIndex((p,i)=>i>run.cursor&&item(r,p).kind==='recognition'&&!clash(q,item(r,p)));if(easy>run.cursor+1){const [p]=plan.splice(easy,1);plan.splice(run.cursor+1,0,{...p,guard:true}); // Stop if reorder would violate adjacency; use original next item instead.
 if(plan.some((p,i)=>i>run.cursor&&clash(item(r,plan[i-1]),item(r,p)))){plan.splice(0,plan.length,...run.plan);}}
 if(plan[run.cursor+1])plan[run.cursor+1]={...plan[run.cursor+1],guard:true};return {...run,plan};}
 if(q.constructionId&&!e.transfer&&(e.outcome==='incorrect'||e.outcome==='not_sure'||e.hintLevel>0||q.kind==='construction')){const used=new Set([...s.exposures,...plan.slice(0,run.cursor+1).map(p=>item(r,p).family)]);const candidates=order(r.items.filter(x=>x.bank==='practice'&&x.kind==='sentence'&&x.constructionId===q.constructionId&&!used.has(x.family)&&eligibleItem(x,allowed)&&available(x,run.availableAudio??[])),run.seed+e.id,x=>x.id);
 for(const c of candidates){for(let offset=2;offset<=4;offset++){const dest=run.cursor+offset;const rest=[...plan];const already=rest.findIndex((p,i)=>i>run.cursor&&p.itemId===c.id);if(already>=0){if(rest[already].transfer)continue;rest.splice(already,1);}if(dest>rest.length||run.events.filter(x=>x.mode==='first_look').length+rest.length+1>CAP)continue;if(clash(c,rest[dest-1]&&item(r,rest[dest-1]))||clash(c,rest[dest]&&item(r,rest[dest])))continue;rest.splice(dest,0,{...slot(c,run.seed),transfer:true});if(rest.some((p,i)=>i>run.cursor&&clash(item(r,rest[i-1]),item(r,p))))continue;return {...run,plan:rest};}}}
 return run;
}
function advance(s:Snapshot,r:Release,at:string):Snapshot{const run=s.run!;if(run.cursor+1<run.plan.length)return replace(s,r,{...run,cursor:run.cursor+1,draft:null,hint:0,feedback:false,heard:false,replays:0});if(run.stage==='first_look'){const valid=validProbePlan(run,'first_look');return {...s,run:{...run,stage:valid?'probe_review':'review',probeComplete:valid,draft:null,feedback:false}};}if(run.stage==='check'){const candidate:Run={...run,stage:'review',feedback:false,draft:null,checkComplete:true};const valid=completeCheck(candidate);return {...s,run:{...candidate,checkComplete:valid},lastCheckAt:valid?at:s.lastCheckAt};}return finish(s,at);}
export function next(s:Snapshot,r:Release,at:string):Snapshot{validTime(at);const run=s.run;if(!run)throw Error('No session');if(run.stage==='probe_review'){const plan=planPractice(s,r,run.seed,CAP-run.events.length,at,run.availableAudio??[],run.focus);if(!plan.length)return finish(s,at);return replace(s,r,withIntroductions(s,r,{...run,stage:'practice',plan,cursor:0,draft:null,hint:0,feedback:false,heard:false,replays:0}));}if(run.stage!=='practice'||introductionPending(run)||!run.feedback)throw Error('Confirm first');if(run.stopAfterNext)return finish(s,at);return advance({...s,run:adapt(s,r)},r,at);}
export function finish(s:Snapshot,at:string):Snapshot{validTime(at);const run=s.run;if(!run)return s;if(run.stage==='first_look'||run.stage==='check')return s;
 if(run.stage==='review')return s;const meaningful=run.events.some(e=>e.mode==='practice'&&e.outcome!=='skipped'&&e.outcome!=='technical_failure');return {...s,run:{...run,stage:'review',early:run.cursor+1<run.plan.length||!run.feedback,draft:null,feedback:false},completedPracticeDates:meaningful?[...s.completedPracticeDates,at]:s.completedPracticeDates};}
export function closeReview(s:Snapshot):Snapshot{if(s.run?.stage!=='review')throw Error('Review not complete');return {...s,history:[...s.history,s.run],run:null};}
export function abandonProbe(s:Snapshot):Snapshot{if(!s.run||!['first_look','check'].includes(s.run.stage))throw Error('No unfinished probe');return {...s,history:[...s.history,{...s.run,early:true,draft:null,probeComplete:false,checkComplete:false}],run:null};}
export function checkEligible(s:Snapshot,at:string):boolean{if(s.run||!Number.isFinite(Date.parse(at)))return false;const base=s.lastCheckAt??s.completedPracticeDates[0];if(!base)return false;const n=s.completedPracticeDates.filter(x=>(!s.lastCheckAt||x>s.lastCheckAt)&&Date.parse(x)<=Date.parse(at)).length;return n>=3&&Date.parse(at)-Date.parse(base)>=6*86400000;}
export function startCheck(s:Snapshot,r:Release,id:string,seed:string,at:string,availableAudio:readonly string[]=[]):Snapshot{if(!checkEligible(s,at)||s.releaseId!==r.id||!id||s.history.some(x=>x.id===id))throw Error('Check not due or invalid');validateRelease(r,true);const allowed=eligible(s,r);const candidates=order(r.items.filter(q=>q.bank==='check'&&available(q,availableAudio)&&eligibleItem(q,allowed)&&!s.exposures.includes(q.family)),seed,q=>q.id);const plan=buildMatchedCheck(order(r.targets.filter(t=>allowed.has(t.id)),seed,t=>t.id),candidates).map(q=>slot(q,seed));if(plan.length>CAP)throw Error('Check cap exceeded');if(!plan.length)throw Error('No unseen check items');return replace(s,r,fresh(id,seed,'check',plan,availableAudio));}
