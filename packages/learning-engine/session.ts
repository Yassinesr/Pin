import {shuffled} from './shuffle.js';
import {scenePolicy,scenePlan,type SceneContext} from './scene-plan.js';
import {pressure} from "./transfer.js";
import {levelFor,baseLevel} from "./placement.js";
import {classify,firstLookNeeded,type Observation,type Outcome,type ProbeEvidence} from './index.js';
import {validateRelease,classifyItem,cueLevels,type Response,type Release,type Item} from './content.js';
import {validateCompatibility} from './compatibility.js';
import {buildFirstLook,buildMatchedCheck,audioReady} from './probes.js';
import {baseline,deriveCards,cardKey} from './scheduler.js';
import {fsrsScheduler} from './fsrs.js';
import {chooseContext} from './context-frontier.js';
import {journeyById,nextJourney,nextIntelligentJourney} from './journeys.js';
import {selectExperience,nextExperienceStep,experienceHint} from './experience-policy.js';
import {selectPracticalJourney,type JourneyReason} from './adaptive-journeys.js';
import type {Preferences} from './preferences.js';
import {deriveAdaptiveProfile,adaptiveBudget,adaptiveRank,adaptiveHint,practiceBudgetReached,reviseAdaptiveBudget,chooseAdaptiveNext,adaptivePreference,makeAdaptiveObjective,type AdaptiveObjective,type AdaptiveBudget,type AdaptiveOptions,type AdaptiveProfile} from './adaptive-policy.js';
import {wordPace,starterItem,starterProbeTargets,selectStarter,starterCheckReady} from './starter-adaptive.js';
export const CAP=24;
/** Probe observations must be valid first answers for every frozen slot. */
function validProbeEvent(e:Event,mode:'first_look'|'check'):boolean{return e.mode===mode&&e.firstAttempt&&e.hintLevel===0&&['correct','incorrect','not_sure'].includes(e.outcome);}
function matchesFrozenProbe(plan:readonly Slot[],events:readonly Event[],mode:'first_look'|'check'):boolean{return plan.length>0&&plan.length<=CAP&&events.length===plan.length&&events.every((e,i)=>validProbeEvent(e,mode)&&e.itemId===plan[i].itemId&&e.itemVersion===plan[i].itemVersion);}
function validProbePlan(run:Run,mode:'first_look'|'check'):boolean{return matchesFrozenProbe(run.plan,run.events,mode);}
export function completeCheck(run:Run):boolean{return !!run.checkComplete&&run.stage==='review'&&validProbePlan(run,'check');}
// Preserve the original frozen first-look plan even after replacing the visible plan with practice.
// Legacy completed records without this metadata retain their original compatibility behavior.
export function completeFirstLook(run:Run):boolean{const probe=run.events.filter(e=>e.mode==='first_look');if(!run.probeComplete||run.stage==='first_look'||!probe.length||!probe.every(e=>validProbeEvent(e,'first_look')))return false;const frozen=run.probePlan??(run.stage==='probe_review'?run.plan:undefined);return !frozen||matchesFrozenProbe(frozen,probe,'first_look');}
export type Stage='first_look'|'probe_review'|'practice'|'check'|'review';
export interface Slot {itemId:string;itemVersion:string;options:readonly number[];transfer?:boolean;guard?:boolean}
export interface Event extends Observation {releaseId:string;itemVersion:string;familyId:string;response:Response;occurredAt:string;recordingId?:string;voice?:'A'|'B'|'C';replayCount?:number;transfer?:boolean;guard?:boolean;}
export type Focus='recognition'|'sentence'|'grammar'|'construction'|'listening';
export type Draft=number|'not_sure'|readonly string[]|null;
import {COURSE_GUIDES} from './reconstruct.js';
export interface Run {mix?:{traces:Record<number,string>;freshCount:number;daily:number;today:number};sceneId?:string;sceneTargetIds?:readonly string[];adaptiveObjective?:AdaptiveObjective;probePlan?:readonly Slot[];adaptiveBudget?:AdaptiveBudget;adaptiveStop?:'practice-budget';journeyReason?:JourneyReason;journeyPolicy?:'learner-v1'|'practical-v2';journeyId?:string;focus?:Focus;introductions?:readonly string[];introductionCursor?:number;id:string;seed:string;stage:Stage;plan:readonly Slot[];cursor:number;events:readonly Event[];probeComplete:boolean;feedback:boolean;hint:0|1|2|3;draft:Draft;early:boolean;guards?:number;guardAt?:number;stopAfterNext?:boolean;heard?:boolean;replays?:number;checkComplete?:boolean;availableAudio?:readonly string[];schedulerVersion?:string;}
export interface Snapshot {journal?:import("./encounters.js").Journal;reconstruct?:import('./reconstruct.js').Reconstruction;sampleSeen?:boolean;introducedTargets?:readonly string[];preferences?:Preferences;schema:1;catalogId:string;lineageId:string;minLineageVersion:number;revision:number;run:Run|null;history:readonly Run[];exposures:readonly string[];completedPracticeDates:readonly string[];lastCheckAt:string|null;}
export const initial=(release:Release):Snapshot=>({schema:1,catalogId:release.id,lineageId:release.lineageId,minLineageVersion:release.starterLearning?release.lineageVersion:release.compatibleFrom,revision:0,run:null,history:[],exposures:[],completedPracticeDates:[],lastCheckAt:null});
function hash(s:string):number{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function order<T>(items:readonly T[],seed:string,key:(x:T)=>string):T[]{return [...items].sort((a,b)=>hash(seed+':'+key(a))-hash(seed+':'+key(b))||(key(a)<key(b)?-1:key(a)>key(b)?1:0));}
export function item(r:Release,s:Slot):Item {const q=r.items.find(q=>q.id===s.itemId&&q.version===s.itemVersion);if(!q)throw Error('Pinned item unavailable');return q;}
function slot(q:Item,seed:string):Slot{return {itemId:q.id,itemVersion:q.version,options:shuffled([0,1,2,3],seed+':'+q.id)};}
const events=(s:Snapshot)=>[...s.history.flatMap(r=>r.events),...(s.run?.events??[])];
/** Only completed eligible probe sets may inform adaptation or learner-facing evidence. */
export function eligibleObservations(s:Snapshot,r:Release):Event[]{return [...s.history,...(s.run?[s.run]:[])].flatMap(run=>run.events.filter(e=>{
 if(e.outcome==='skipped'||e.outcome==='technical_failure'||!e.firstAttempt)return false;
 if(e.mode==='practice')return !run.mix||e.modality!=='audio'||r.items.some(q=>q.id===e.itemId&&audioReady(q));
 if(e.mode==='check')return completeCheck(run);
 if(e.mode!=='first_look'||!completeFirstLook(run))return false;
 const t=r.targets.find(t=>t.id===e.targetId);const own=run.events.filter(x=>x.mode==='first_look'&&x.targetId===e.targetId&&x.outcome!=='skipped'&&x.outcome!=='technical_failure');
 return !!t&&own.some(x=>x.modality==='written')&&(!t.pairEligible||own.some(x=>x.modality==='audio'));
}));}
const focusMatch=(q:Item,focus?:Focus)=>!focus||(focus==='listening'?q.modality==='audio':q.kind===focus);
export function introductionPending(run:Run){return run.introductions?.[run.introductionCursor??0];}
function withIntroductions(s:Snapshot,r:Release,run:Run):Run{
 const current=item(r,run.plan[run.cursor]);
 if(r.starterLearning&&starterItem(current)){
  const successful=eligibleObservations(s,r).some(e=>e.targetId===current.targetId&&e.mode==='first_look'&&e.outcome==='correct'&&!e.hintLevel);
  const needs=current.kind==='recognition'&&!!r.introductions?.[current.targetId]&&!s.introducedTargets?.includes(current.targetId)&&!successful&&!eligibleObservations(s,r).some(e=>e.mode==='practice'&&e.targetId===current.targetId&&r.items.some(q=>q.id===e.itemId&&q.version===e.itemVersion&&q.kind==='recognition'));
  return {...run,introductions:needs?[current.targetId]:[],introductionCursor:0};
 }
 if(r.learningPolicy==='context-v2'&&current.context){const t=current.targetId;const needed=r.introductions?.[t]&&!s.introducedTargets?.includes(t)?[t]:[];return {...run,introductions:needed,introductionCursor:0};}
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
function isContextPath(r:Release,focus?:Focus){return r.learningPolicy==='context-v2'&&(!focus||focus==='sentence');}
function nextContext(s:Snapshot,r:Release,seed:string,used:readonly string[]=[],previous?:string):Slot|undefined{const history=eligibleObservations(s,r);const prior=previous??history.filter(e=>r.items.some(q=>q.id===e.itemId&&q.context)).at(-1)?.itemId;const q=chooseContext(r.items,history,s.introducedTargets??[],s.exposures,used,prior);return q?slot(q,seed):undefined;}
function planPractice(s:Snapshot,r:Release,seed:string,remaining:number,at:string,availableAudio:readonly string[],focus?:Focus,profile?:AdaptiveProfile):Slot[]{
 const allowed=eligible(s,r),history=eligibleObservations(s,r),deck=cards(s,r),last=new Map<string,Event>();const key=(q:Item)=>JSON.stringify([q.targetId,q.modality,q.kind,q.constructionId??null]);for(const e of history){const q=r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion);if(q&&!e.hintLevel)last.set(key(q),e);}
 const pool=r.items.filter(q=>q.bank==='practice'&&focusMatch(q,focus)&&available(q,availableAudio)&&eligibleItem(q,allowed)&&(q.kind!=='recognition'||!deck.has(cardKey(q))||Date.parse(deck.get(cardKey(q))!.dueAt)<=Date.parse(at)));
 if(isContextPath(r,focus)){if(remaining<=0)return [];const due=!focus?pool.filter(q=>q.kind==='recognition'&&deck.has(cardKey(q))).sort((a,b)=>Date.parse(deck.get(cardKey(a))!.dueAt)-Date.parse(deck.get(cardKey(b))!.dueAt))[0]:undefined;if(due)return [slot(due,seed)];const c=nextContext(s,r,seed);return c?[c]:[];}
 const priority=(q:Item)=>{const c=deck.get(cardKey(q)),e=last.get(key(q));return (q.kind==='recognition'&&c&&Date.parse(c.dueAt)<=Date.parse(at)?4:0)+(e&&(e.outcome==='incorrect'||e.outcome==='not_sure')?2:0)+(q.kind==='recognition'&&!c?1:0);};
 const ranked=order(pool,seed,q=>q.id).sort((a,b)=>priority(b)-priority(a)||(profile?adaptivePreference(a,profile)-adaptivePreference(b,profile):0));const picked:Item[]=[];let reviewCount=0;
 while(ranked.length&&picked.length<remaining){const eligibleNext=(q:Item)=>!clash(q,picked.at(-1))&&(q.kind!=='recognition'||reviewCount<8);let i=-1;if(r.introductions&&!focus){const preferred=(q:Item)=>picked.length<2?q.kind==='recognition':picked.length===2?q.kind==='sentence':picked.length>=Math.max(3,Math.floor((picked.length+ranked.length)*2/3))?q.kind==='construction'||q.kind==='sentence':q.kind==='grammar'||q.kind==='sentence'||q.kind==='recognition';i=ranked.findIndex(q=>eligibleNext(q)&&preferred(q));}if(i<0)i=ranked.findIndex(eligibleNext);if(i<0)break;const q=ranked.splice(i,1)[0];picked.push(q);if(q.kind==='recognition')reviewCount++;}
 return picked.map(q=>slot(q,seed));
}
function currentExposure(s:Snapshot,r:Release):Snapshot{const run=s.run;if(!run||introductionPending(run)||!['first_look','practice','check'].includes(run.stage)||!run.plan[run.cursor])return s;const f=item(r,run.plan[run.cursor]).family;return s.exposures.includes(f)?s:{...s,exposures:[...s.exposures,f]};}
function replace(s:Snapshot,r:Release,run:Run):Snapshot{return currentExposure({...s,run},r);}
/** Short due-word review in the everyday path. Never creates new probes or mixes audio
 * into a written recommendation. Only already eligible, actually due cards participate. */
function dueEverydayReview(s:Snapshot,r:Release,seed:string,at:string,limit:number):Slot[]{
 const allowed=eligible(s,r),deck=cards(s,r),now=Date.parse(at);
 const candidates=order(r.items.filter(q=>q.bank==='practice'&&q.kind==='recognition'&&q.modality==='written'&&(eligibleItem(q,allowed)||r.starterLearning&&starterItem(q))&&deck.has(cardKey(q))&&Date.parse(deck.get(cardKey(q))!.dueAt)<=now),seed,q=>q.id)
  .sort((a,b)=>Date.parse(deck.get(cardKey(a))!.dueAt)-Date.parse(deck.get(cardKey(b))!.dueAt));
 const picked:Item[]=[],keys=new Set<string>();
 for(const q of candidates){if(picked.length>=Math.min(4,limit))break;if(keys.has(cardKey(q))||clash(picked.at(-1),q))continue;keys.add(cardKey(q));picked.push(q);}
 return picked.map(q=>slot(q,seed));
}
function practiceObjective(s:Snapshot,r:Release,run:Run,profile:AdaptiveProfile,at:string):AdaptiveObjective{const q=item(r,run.plan[0]);const card=q.kind==='recognition'?cards(s,r).get(cardKey(q)):undefined;return makeAdaptiveObjective(q,profile,!!card&&Date.parse(card.dueAt)<=Date.parse(at),run.journeyReason);}
function starterSlot(s:Snapshot,r:Release,seed:string,at:string,focus:Focus|undefined,used:readonly Item[]=[]):Slot|undefined{
 const events=eligibleObservations(s,r),profile=deriveAdaptiveProfile(r,events,at,'written');
 const q=selectStarter(s,r,events,cards(s,r),at,profile,focus,used);return q?slot(q,seed):undefined;
}
function starterRun(s:Snapshot,r:Release,id:string,seed:string,at:string,availableAudio:readonly string[],focus:Focus|undefined,profile:AdaptiveProfile,budget:AdaptiveBudget):Snapshot|undefined{
 const obs=eligibleObservations(s,r);
 // A small optional first-look set for explicit word practice or the first starter visit.
 const freshStarter=!obs.some(e=>e.itemId.startsWith('s1-'));
 const pace=wordPace(s,r,obs,at);
 const needsReview=pace.weak.size>0||dueEverydayReview(s,r,seed,at,1).length>0;
 const probe=!baseLevel(s)&&pace.left&&!needsReview&&(focus==='recognition'||!focus&&freshStarter)?buildFirstLook(order(starterProbeTargets(s,r,obs),seed,t=>t.id).sort((a,b)=>{const x=r.items.find(q=>q.bank==='probe'&&q.targetId===a.id),y=r.items.find(q=>q.bank==='probe'&&q.targetId===b.id);return x&&y?adaptiveRank(x,profile)-adaptiveRank(y,profile):0;}),r,evidence(s,r),Math.min(pace.left,budget.itemLimit)).map(q=>slot(q,seed)):[];
 const p=probe.length?probe:(()=>{const q=starterSlot(s,r,seed,at,focus);return q?[q]:[];})();
 if(!p.length)return undefined;
 const run:Run={...fresh(id,seed,probe.length?'first_look':'practice',p,availableAudio),adaptiveBudget:budget,...(focus?{focus}:{}),...(probe.length?{probePlan:probe}:{})};
 if(probe.length)return replace(s,r,run);
 return replace(s,r,withIntroductions(s,r,{...run,adaptiveObjective:practiceObjective(s,r,run,profile,at)}));
}
function fresh(id:string,seed:string,stage:Stage,plan:Slot[],availableAudio:readonly string[]):Run{return {id,seed,stage,plan,cursor:0,events:[],probeComplete:false,feedback:false,hint:0,draft:null,early:false,guards:0,guardAt:0,heard:false,replays:0,availableAudio:[...availableAudio],schedulerVersion:fsrsScheduler.version};}
export function start(s:Snapshot,r:Release,id:string,seed:string,at='1970-01-01T00:00:00Z',availableAudio:readonly string[]=[],focus?:Focus,adaptive?:AdaptiveOptions):Snapshot{if(s.reconstruct?.active)throw Error('Complete or end character practice before changing the learning activity');validateRelease(r,true);validTime(at);const compat=validateCompatibility(s,r);if(!compat.compatible)throw Error(compat.reason!);if(s.run)return s;
 if(!id||s.history.some(x=>x.id===id))throw Error('Duplicate session');
 const profile=adaptive?deriveAdaptiveProfile(r,eligibleObservations(s,r),at,focus==='listening'?'audio':'written'):undefined;
 const budget=profile?adaptiveBudget(profile,adaptive?.availableMinutes??null):undefined;
 // The everyday journey used to bypass due retrieval entirely. Preserve the explicit
 // focus path and all assessment gates; offer a short due review only when it exists.
 if(profile&&budget&&!focus&&isContextPath(r,focus)){
  const plan=dueEverydayReview(s,r,seed,at,budget.itemLimit);
  if(plan.length){const run:Run={...fresh(id,seed,'practice',plan,availableAudio),focus:'recognition',adaptiveBudget:{...budget,itemLimit:Math.min(budget.itemLimit,plan.length)}};
   return replace(s,r,{...run,adaptiveObjective:practiceObjective(s,r,run,profile,at)});
  }
 }
 const ready={...r,items:r.items.filter(q=>available(q,availableAudio))};
 const relevant=new Set(ready.items.filter(q=>q.bank==='practice'&&focusMatch(q,focus)).flatMap(q=>q.targetIds??[q.targetId]));
 const probes=isContextPath(r,focus)||r.starterLearning&&focus!=='listening'?[]:buildFirstLook(order(r.targets.filter(t=>!focus||relevant.has(t.id)),seed,t=>t.id),ready,evidence(s,r)).map(q=>slot(q,seed));
 const recommendation=isContextPath(r,focus)?(r.experiencePolicy==='practical-v2'?selectExperience(r,eligibleObservations(s,r),s.history,s.exposures,at,profile?.recent.length?q=>adaptiveRank(q,profile):undefined):selectPracticalJourney(r,eligibleObservations(s,r),s.history,at)):undefined;const journey=recommendation?.journey;
 if(r.starterLearning&&focus!=='listening'){
  const last=s.history.filter(x=>x.events.some(e=>e.mode==='practice')).at(-1);
  const tryStarter=!!focus||!journey||!!last?.journeyId;
  if(tryStarter){
   const p=profile??deriveAdaptiveProfile(r,eligibleObservations(s,r),at,'written'),b=budget??adaptiveBudget(p,null);
   const candidate=starterRun(s,r,id,seed,at,availableAudio,focus,p,b);
   if(candidate)return candidate;
   if(focus)throw Error('No eligible local items for this focus');
  }
 }
 if(isContextPath(r,focus)&&!journey)throw Error('No suitable practical journey available');
 const opening=journey?r.items.find(q=>q.id===journey.opening):undefined;
 const plan=journey&&opening?[slot(opening,seed)]:probes.length?probes:planPractice(s,r,seed,budget?.itemLimit??CAP,at,availableAudio,focus,profile);if(!plan.length)throw Error('No eligible local items');const run={...fresh(id,seed,probes.length?'first_look':'practice',plan,availableAudio),...(probes.length?{probePlan:probes}:{}),...(budget?{adaptiveBudget:budget}:{}),...(focus?{focus}:{}),...(journey?{journeyId:journey.id,journeyPolicy:r.experiencePolicy==='practical-v2'?'practical-v2' as const:'learner-v1' as const,journeyReason:recommendation!.reason,...(r.experiencePolicy==='practical-v2'?{hint:experienceHint(journey,journey.opening,[],recommendation!.reason)}:{})}:{})};const openingRun=profile&&!probes.length?{...run,adaptiveObjective:practiceObjective(s,r,run,profile,at),hint:adaptiveHint(item(r,run.plan[0]),profile,run.hint)}:run;return replace(s,r,journey||probes.length?openingRun:withIntroductions(s,r,openingRun));}
export function draft(s:Snapshot,value:number|'not_sure'):Snapshot{const run=s.run;if(!run||introductionPending(run)||run.feedback||!['first_look','practice','check'].includes(run.stage))throw Error('No active response');if(value!=='not_sure'&&(!Number.isInteger(value)||value<0||value>3))throw Error('Invalid selection');return {...s,run:{...run,draft:value}};}
export function draftTiles(s:Snapshot,r:Release,tiles:readonly string[]):Snapshot{const run=s.run;if(!run||run.stage!=='practice'||run.feedback||introductionPending(run))throw Error('No construction response');const q=item(r,run.plan[run.cursor]);if(q.kind!=='construction'||new Set(tiles).size!==tiles.length||tiles.some(t=>!q.tiles?.includes(t)))throw Error('Invalid tiles');return {...s,run:{...run,draft:[...tiles]}};}
/** Learner-requested support. Available only after the learner has committed to Not sure for this prompt (attempt before help),
 * moves to the next sentence-level cue, and clears the draft so the learner answers again with that cue (recorded as assisted). */
export function reveal(s:Snapshot,r:Release):Snapshot{const run=s.run;if(!run||run.stage!=='practice'||run.feedback||introductionPending(run))throw Error('Reveal unavailable');if(run.draft!=='not_sure')throw Error('Try an answer or choose Not sure first');const q=item(r,run.plan[run.cursor]);const level=nextCue(q,run.hint);if(!['sentence','grammar','construction'].includes(q.kind??'')||level===null||q.modality==='audio'&&!run.heard)throw Error('No additional cue');return {...s,run:{...run,hint:level as Run['hint'],draft:null}};}
export function nextCue(q:Item,current:number):number|null{
 const levels=cueLevels(q);
 // An adaptive hint already displays the first eligible cue.
 return current===0?levels[0]??null:levels.slice(1).find(level=>level>current)??null;
}
/** Show the answer instead of another cue: recorded exactly like a confirmed Not sure (neutral, rated Again by the scheduler). */
export function showAnswer(s:Snapshot,r:Release,eventId:string,at:string):Snapshot{const run=s.run;if(!run||run.stage!=='practice'||run.feedback||run.draft!=='not_sure')throw Error('Choose Not sure first');return confirm(s,r,eventId,at);}
export function playbackComplete(s:Snapshot,r:Release,recordingId:string):Snapshot{const run=s.run;if(!run||run.feedback||!['first_look','practice','check'].includes(run.stage))throw Error('No active audio');const q=item(r,run.plan[run.cursor]);if(q.modality!=='audio'||q.recordingId!==recordingId||!(available(q,run.availableAudio??[])||run.mix&&run.availableAudio?.includes(recordingId)))throw Error('Wrong recording');return {...s,run:{...run,heard:true,replays:(run.replays??0)+(run.heard?1:0)}};}
export function confirm(s:Snapshot,r:Release,eventId:string,at:string,unavailable?:'skipped'|'technical_failure'):Snapshot{
 const run=s.run;validTime(at);const compat=validateCompatibility(s,r);if(!compat.compatible||!run||introductionPending(run)||run.feedback||(!unavailable&&run.draft===null)||!['first_look','practice','check'].includes(run.stage))throw Error('No confirmed response');if(!eventId||events(s).some(e=>e.id===eventId))throw Error('Duplicate event');const q=item(r,run.plan[run.cursor]);
 if(unavailable&&q.modality!=='audio'||!unavailable&&q.modality==='audio'&&!run.heard)throw Error('Audio not completed');
 const response:Response=unavailable??(typeof run.draft==='number'?run.plan[run.cursor].options[run.draft]:run.draft!);const outcome:Outcome=classifyItem(q,response);const event:Event={id:eventId,sessionId:run.id,itemId:q.id,itemVersion:q.version,releaseId:r.id,familyId:q.family,targetId:q.targetId,modality:q.modality,mode:run.stage as Event['mode'],outcome,firstAttempt:true,hintLevel:run.hint,response,occurredAt:at,...(q.modality==='audio'?{recordingId:q.recordingId,voice:q.voice,replayCount:run.replays??0}:{}),...(run.plan[run.cursor].transfer?{transfer:true}:{}),...(run.plan[run.cursor].guard?{guard:true}:{})};const n={...run,events:[...run.events,event],feedback:run.stage==='practice'&&!unavailable};// Once a probe cannot be completed, further prompts cannot make it eligible. End
 // neutrally now rather than asking the learner to spend effort on an invalid set.
 if(unavailable&&run.stage!=='practice')return {...s,run:{...n,stage:'review',early:true,probeComplete:false,checkComplete:false,draft:null,feedback:false}};
 if(n.feedback)return {...s,run:n};if(run.stage==='practice'&&run.stopAfterNext)return finish({...s,run:n},at);const updated=adjustPracticeDose({...s,run:n},r,at);if(updated.run?.stage==='practice'&&updated.run.adaptiveBudget&&practiceBudgetReached(updated.run.events,updated.run.adaptiveBudget))return finishAtBudget(updated,at);return advance(updated,r,at);}
/** Reserve a never-exposed practice family 2–4 positions later, without exceeding cap or repeating target neighbors. */
function adapt(s:Snapshot,r:Release):Run{let run=s.run!;const q=item(r,run.plan[run.cursor]),e=run.events.at(-1)!;const allowed=eligible(s,r);const plan=[...run.plan];const practice=run.events.filter(e=>e.mode==='practice'&&e.outcome!=='skipped'&&e.outcome!=='technical_failure');
 if(run.stopAfterNext)return run;
 const tail=practice.slice(run.guardAt??0);const misses=tail.slice(-4).filter(e=>e.outcome==='incorrect').length;
 if(tail.length>=4&&misses>=3){const guards=(run.guards??0)+1;run={...run,guards,guardAt:practice.length,stopAfterNext:guards>=2};const easy=plan.findIndex((p,i)=>i>run.cursor&&item(r,p).kind==='recognition'&&!clash(q,item(r,p)));if(easy>run.cursor+1){const [p]=plan.splice(easy,1);plan.splice(run.cursor+1,0,{...p,guard:true}); // Stop if reorder would violate adjacency; use original next item instead.
 if(plan.some((p,i)=>i>run.cursor&&clash(item(r,plan[i-1]),item(r,p)))){plan.splice(0,plan.length,...run.plan);}}
 if(plan[run.cursor+1])plan[run.cursor+1]={...plan[run.cursor+1],guard:true};return {...run,plan};}
 if(q.constructionId&&!e.transfer&&(e.outcome==='incorrect'||e.outcome==='not_sure'||e.hintLevel>0||q.kind==='construction')){const used=new Set([...s.exposures,...plan.slice(0,run.cursor+1).map(p=>item(r,p).family)]);const candidates=order(r.items.filter(x=>x.bank==='practice'&&x.kind==='sentence'&&x.constructionId===q.constructionId&&!used.has(x.family)&&eligibleItem(x,allowed)&&available(x,run.availableAudio??[])),run.seed+e.id,x=>x.id);
 for(const c of candidates){for(let offset=2;offset<=4;offset++){const dest=run.cursor+offset;const rest=[...plan];const already=rest.findIndex((p,i)=>i>run.cursor&&p.itemId===c.id);if(already>=0){if(rest[already].transfer)continue;rest.splice(already,1);}if(dest>rest.length||run.events.filter(x=>x.mode==='first_look').length+rest.length+1>CAP||run.adaptiveBudget&&rest.length+1>run.adaptiveBudget.itemLimit)continue;if(clash(c,rest[dest-1]&&item(r,rest[dest-1]))||clash(c,rest[dest]&&item(r,rest[dest])))continue;rest.splice(dest,0,{...slot(c,run.seed),transfer:true});if(rest.some((p,i)=>i>run.cursor&&clash(item(r,rest[i-1]),item(r,p))))continue;return {...run,plan:rest};}}}
 return run;
}
function advance(s:Snapshot,r:Release,at:string):Snapshot{const run=s.run!;if(run.cursor+1<run.plan.length){const hint=run.stage==='practice'&&run.adaptiveBudget?adaptiveHint(item(r,run.plan[run.cursor+1]),deriveAdaptiveProfile(r,eligibleObservations(s,r),at,run.adaptiveBudget.modality)):0;const advanced={...run,cursor:run.cursor+1,draft:null,hint,feedback:false,heard:false,replays:0};return replace(s,r,run.mix?withIntroductions(s,r,advanced):advanced);}if(run.stage==='first_look'){const valid=validProbePlan(run,'first_look');return {...s,run:{...run,stage:valid?'probe_review':'review',probePlan:run.probePlan??run.plan,probeComplete:valid,draft:null,feedback:false}};}if(run.stage==='check'){const candidate:Run={...run,stage:'review',feedback:false,draft:null,checkComplete:true};const valid=completeCheck(candidate);return {...s,run:{...candidate,checkComplete:valid},lastCheckAt:valid?at:s.lastCheckAt};}return finish(s,at);}
function adjustPracticeDose(s:Snapshot,r:Release,at:string):Snapshot{const run=s.run;if(run?.stage!=='practice'||!run.adaptiveBudget)return s;const profile=deriveAdaptiveProfile(r,eligibleObservations(s,r),at,run.adaptiveBudget.modality);const budget=reviseAdaptiveBudget(run.adaptiveBudget,profile,run.events);return budget===run.adaptiveBudget?s:{...s,run:{...run,adaptiveBudget:budget}};}
function finishAtBudget(s:Snapshot,at:string):Snapshot{const ended=finish(s,at);return {...ended,run:{...ended.run!,adaptiveStop:'practice-budget',early:!!s.run?.journeyId||ended.run!.early}};}
export function next(s:Snapshot,r:Release,at:string):Snapshot{if(s.reconstruct?.active)throw Error('Complete or end character practice before changing the learning activity');validTime(at);s=adjustPracticeDose(s,r,at);const run=s.run;if(!run)throw Error('No session');if(run.stage==='probe_review'){if(!completeFirstLook(run))throw Error('Incomplete first look');const profile=run.adaptiveBudget?deriveAdaptiveProfile(r,eligibleObservations(s,r),at,run.adaptiveBudget.modality):undefined;const budget=profile?adaptiveBudget(profile,run.adaptiveBudget!.availableMinutes):undefined;const starterProbe=r.starterLearning&&starterItem(item(r,run.plan[0]));
 const first=starterProbe&&run.events.length<CAP?starterSlot(s,r,run.seed,at,run.focus):undefined;
 const plan=starterProbe?(first?[first]:[]):planPractice(s,r,run.seed,Math.min(CAP-run.events.length,budget?.itemLimit??CAP),at,run.availableAudio??[],run.focus,profile);if(!plan.length)return finish(s,at);const planned:Run={...run,...(budget?{adaptiveBudget:budget}:{}),stage:'practice',plan,cursor:0,draft:null,hint:profile?adaptiveHint(item(r,plan[0]),profile):0,feedback:false,heard:false,replays:0};return replace(s,r,withIntroductions(s,r,profile?{...planned,adaptiveObjective:practiceObjective(s,r,planned,profile,at)}:planned));}if(run.stage!=='practice'||introductionPending(run)||!run.feedback)throw Error('Confirm first');if(run.stopAfterNext)return finish(s,at);if(run.mix)return advance(s,r,at);if(run.adaptiveBudget&&practiceBudgetReached(run.events,run.adaptiveBudget)&&(!run.journeyId||!run.events.some(e=>e.itemId===journeyById(run.journeyId,r)?.closing))){return finishAtBudget(s,at);}if(run.journeyId){const j=journeyById(run.journeyId,r);if(!j)throw Error('Unknown saved journey');if(run.events.length>=CAP)return finish(s,at);const id=run.journeyPolicy==='practical-v2'?nextExperienceStep(j,run.events):run.journeyPolicy==='learner-v1'?nextIntelligentJourney(j,run.events,r.items):nextJourney(j,run.events);if(!id)return finish(s,at);const q=r.items.find(q=>q.id===id&&q.context&&q.bank==='practice'&&q.modality==='written');if(!q||run.plan.some(p=>p.itemId===q.id))throw Error('Journey step unavailable');const extended:Run={...run,plan:[...run.plan,slot(q,run.seed)],cursor:run.cursor+1,draft:null,feedback:false,hint:run.adaptiveBudget&&id!==j.closing?adaptiveHint(q,deriveAdaptiveProfile(r,eligibleObservations(s,r),at,run.adaptiveBudget.modality),run.journeyPolicy==='practical-v2'?experienceHint(j,id,run.events,run.journeyReason):0):run.journeyPolicy==='practical-v2'?experienceHint(j,id,run.events,run.journeyReason):0,heard:false,replays:0};return replace(s,r,extended);}if(r.starterLearning&&starterItem(item(r,run.plan[0]))){
 const practice=run.events.filter(e=>e.mode==='practice');
 if(run.events.length>=CAP||practice.length>=(run.adaptiveBudget?.itemLimit??6)||practice.slice(-4).filter(e=>e.outcome==='incorrect').length>=3)return finish(s,at);
 if(run.cursor+1<run.plan.length)return advance(s,r,at);
 const p=starterSlot(s,r,run.seed,at,run.focus,run.plan.map(x=>item(r,x)));if(!p)return finish(s,at);
 const q=item(r,p),profile=deriveAdaptiveProfile(r,eligibleObservations(s,r),at,'written');
 const extended:Run={...run,plan:[...run.plan,p],cursor:run.cursor+1,draft:null,feedback:false,hint:adaptiveHint(q,profile),heard:false,replays:0};
 return replace(s,r,withIntroductions(s,r,extended));
 }if(isContextPath(r,run.focus)){const practice=run.events.filter(e=>e.mode==='practice'&&e.outcome!=='skipped'&&e.outcome!=='technical_failure');if(run.events.length>=CAP||practice.length>=(run.adaptiveBudget?.itemLimit??6)||practice.slice(-4).filter(e=>e.outcome==='incorrect').length>=3)return finish(s,at);if(run.cursor+1<run.plan.length)return advance(s,r,at);const c=nextContext(s,r,run.seed,run.plan.map(p=>p.itemId),item(r,run.plan[run.cursor]).id);if(!c)return finish(s,at);const extended:Run={...run,plan:[...run.plan,c],cursor:run.cursor+1,draft:null,feedback:false,hint:run.adaptiveBudget?adaptiveHint(item(r,c),deriveAdaptiveProfile(r,eligibleObservations(s,r),at,run.adaptiveBudget.modality)):0,heard:false,replays:0};return replace(s,r,withIntroductions(s,r,extended));}const adapted=adapt(s,r);const plan=adapted.adaptiveBudget&&!adapted.stopAfterNext?chooseAdaptiveNext(adapted.plan,adapted.cursor,p=>item(r,p),deriveAdaptiveProfile(r,eligibleObservations(s,r),at,adapted.adaptiveBudget.modality),clash):adapted.plan;return advance({...s,run:{...adapted,plan}},r,at);}
export function finish(s:Snapshot,at:string):Snapshot{if(s.reconstruct?.active)throw Error('Complete or end character practice before changing the learning activity');validTime(at);const run=s.run;if(!run)return s;if(run.stage==='first_look'||run.stage==='check')return s;
 if(run.stage==='review')return s;const meaningful=run.events.some(e=>e.mode==='practice'&&e.outcome!=='skipped'&&e.outcome!=='technical_failure');return {...s,run:{...run,stage:'review',early:run.cursor+1<run.plan.length||!run.feedback,draft:null,feedback:false},completedPracticeDates:meaningful?[...s.completedPracticeDates,at]:s.completedPracticeDates};}
export function closeReview(s:Snapshot):Snapshot{if(s.reconstruct?.active)throw Error('Complete or end character practice before changing the learning activity');if(s.run?.stage!=='review')throw Error('Review not complete');return {...s,history:[...s.history,s.run],run:null};}
export function abandonProbe(s:Snapshot):Snapshot{if(s.reconstruct?.active)throw Error('Complete or end character practice before changing the learning activity');if(!s.run||!['first_look','check'].includes(s.run.stage))throw Error('No unfinished probe');return {...s,history:[...s.history,{...s.run,early:true,draft:null,probeComplete:false,checkComplete:false}],run:null};}
export function checkEligible(s:Snapshot,at:string):boolean{if(s.run||!Number.isFinite(Date.parse(at)))return false;const base=s.lastCheckAt??s.completedPracticeDates[0];if(!base)return false;const n=s.completedPracticeDates.filter(x=>(!s.lastCheckAt||x>s.lastCheckAt)&&Date.parse(x)<=Date.parse(at)).length;return n>=3&&Date.parse(at)-Date.parse(base)>=6*86400000;}
export function startCheck(s:Snapshot,r:Release,id:string,seed:string,at:string,availableAudio:readonly string[]=[]):Snapshot{if(s.reconstruct?.active)throw Error('Complete or end character practice before changing the learning activity');const compat=validateCompatibility(s,r);if(!checkEligible(s,at)||!compat.compatible||!id||s.history.some(x=>x.id===id))throw Error('Check not due or invalid');validateRelease(r,true);const allowed=eligible(s,r);const candidates=order(r.items.filter(q=>q.bank==='check'&&available(q,availableAudio)&&(r.starterLearning&&starterItem(q)?starterCheckReady(q,s,r,eligibleObservations(s,r)):eligibleItem(q,allowed))&&!s.exposures.includes(q.family)),seed,q=>q.id);const plan=buildMatchedCheck(order(r.targets.filter(t=>allowed.has(t.id)),seed,t=>t.id),candidates).map(q=>slot(q,seed));if(plan.length>CAP)throw Error('Check cap exceeded');if(!plan.length)throw Error('No unseen check items');return replace(s,r,fresh(id,seed,'check',plan,availableAudio));}
// Allocate one place to each available skill, then distribute the remaining
// places by recent independent difficulty. Never backfill with unseen words.
export function startMix(s:Snapshot,r:Release,id:string,seed:string,at:string,audio:readonly string[]=[],only?:'listening',scene?:SceneContext):Snapshot{
 validTime(at);
 if(s.run||s.reconstruct?.active||!r.starterLearning||s.catalogId!==r.id||!id||s.history.some(x=>x.id===id))throw Error('Unavailable mix');
 const history=eligibleObservations(s,r),pace=wordPace(s,r,history,at);
 // Unreviewed clips influence rotation and rehearsal load only.
 const listening=events(s).filter(e=>e.mode==='practice'&&e.modality==='audio'&&!['skipped','technical_failure'].includes(e.outcome));
 const activity=s.reconstruct?.history??[];
 const pool=r.items.filter(q=>(!only||q.modality==='audio')&&q.bank==='practice'&&starterItem(q)&&(q.modality==='written'||audio.includes(q.recordingId!)));
 const skill=(q:Item)=>q.modality==='audio'?'listening':q.kind;
 const byId=new Map(pool.map(q=>[q.id,q]));
 const dueSlots=dueEverydayReview(s,r,seed,at,scenePolicy.maxReviews);
 const due=new Set(dueSlots.map(p=>p.itemId));
 if(scene){
  if(only)throw Error('Separate activity already selected');
  const {selected,ids,scene:source}=scenePlan(r,scene,history,dueSlots.map(p=>item(r,p)),pace.left,s.preferences?.studyMinutes??5);
  const traces:Record<number,string>={};
  const guide=COURSE_GUIDES.find(g=>g.hanzi===source.write);
  const position=selected.findIndex(q=>q.kind==='recognition'&&q.stimulus.includes(source.write));
  if(guide&&position>=0&&activity.length<2000)traces[position]=guide.id;
  const freshCount=selected.filter(q=>q.kind==='recognition'&&!pace.known.has(q.targetId)).length;
  const run=fresh(id,seed,'practice',selected.map(q=>slot(q,seed)),[]);
  return replace({...s,sampleSeen:true},r,withIntroductions(s,r,{...run,sceneId:source.id,sceneTargetIds:ids,
   mix:{traces,freshCount,daily:pace.daily,today:pace.today}}));
 }
 const limit=Math.max(6,Math.min(20,Math.round((s.preferences?.studyMinutes??6)*2)));
 const writingBand=levelFor(s,r,history,'writing');
 const weakTrace=activity.slice(-5).filter(a=>a.assistedSteps||a.reflection==='practice_more'||a.status==='ended').length;
 const traceGoal=only?0:Math.min(2000-activity.length,limit-5,1+Math.min(2,weakTrace));
 const levels=new Map(["recognition","grammar","sentence","construction","listening"].map(key=>[key,levelFor(s,r,key==="listening"?listening:history,key)]));
 const staged=pool.some(q=>q.band!==undefined);
 const ranked=pool.filter(q=>!staged||due.has(q.id)||pace.weak.has(q.targetId)||(q.band??0)===levels.get(skill(q)??"sentence")).map(q=>{
  const past=q.modality==='audio'?listening:history;
  const attempts=past.filter(e=>e.itemId===q.id),last=attempts.at(-1);
  const score=due.has(q.id)?100:q.kind==='recognition'&&pace.weak.has(q.targetId)?80:
   last&&last.outcome!=='correct'?20:!last?10:0;
  const recent=past.slice(-8).some(e=>e.familyId===q.family||byId.get(e.itemId)?.stimulus===q.stimulus);
  const simple=q.band&&q.id.startsWith('s1-corpus-')&&r.introductions?.[q.targetId]?.example?(r.introductions[q.targetId].contextId===undefined?4:2):q.band===0?-1:q.id.startsWith('s1-')?1:0;
  return {q,score:score+simple-attempts.length*.25-(recent?15:0)};
 }).sort((a,b)=>b.score-a.score).map(x=>x.q);
 const groups=(baseLevel(s)?['sentence','recognition','construction','listening','grammar']:['recognition','sentence','construction','listening','grammar']).map(key=>{
  const recent=(key==='listening'?listening:history).filter(e=>{const q=byId.get(e.itemId);return q&&skill(q)===key}).slice(-8);
  const errors=recent.filter(e=>e.outcome!=='correct'||e.hintLevel||e.replayCount).length;
  return {key,count:0,weight:1+pressure(s,key)+4*errors/(2+recent.length)+(key==='recognition'?Math.min(3,due.size):0)};
 });
 const selected:Item[]=[],used=new Set<string>(),seenText=new Set<string>();
 let freshCount=0;
 while(selected.length<limit-traceGoal){
  let picked=false;
  for(const group of [...groups].sort((a,b)=>Number(a.key===skillOfLast())-Number(b.key===skillOfLast())||a.count/a.weight-b.count/b.weight)){

   const options=ranked.filter(q=>skill(q)===group.key&&!used.has(q.family)&&!seenText.has(q.stimulus)&&
    (q.kind!=='recognition'||pace.known.has(q.targetId)||freshCount<pace.left));
   const q=options.find(x=>x.targetId!==selected.at(-1)?.targetId)??options[0];
   if(!q)continue;
   if(q.kind==='recognition'&&!pace.known.has(q.targetId))freshCount++;
   selected.push(q);used.add(q.family);seenText.add(q.stimulus);group.count++;picked=true;break;
  }
  if(!picked)break;
 }
 function skillOfLast(){return selected.length?skill(selected[selected.length-1]):''}
 if(!selected.length)throw Error('No mix available');
 const traces:Record<number,string>={};
 for(const [i,q] of selected.entries()){
  if(Object.keys(traces).length>=traceGoal)break;
  if(q.modality!=='written'||!['recognition','sentence'].includes(q.kind??''))continue;
  const priority=(id:string)=>{const a=activity.filter(x=>x.guideId===id).at(-1);return !a?1:a.assistedSteps||a.reflection==='practice_more'?2:0};
  const g=COURSE_GUIDES.filter(g=>q.stimulus.includes(g.hanzi)&&!Object.values(traces).includes(g.id)).sort((a,b)=>priority(b.id)-priority(a.id)||Math.abs(a.paths.length-(4+writingBand*3))-Math.abs(b.paths.length-(4+writingBand*3)))[0];
  if(g)traces[i]=g.id;
 }
 const run=fresh(id,seed,'practice',selected.map(q=>slot(q,seed)),audio);
 return replace({...s,sampleSeen:true},r,withIntroductions(s,r,{...run,mix:{traces,freshCount,daily:pace.daily,today:pace.today}}));
}
