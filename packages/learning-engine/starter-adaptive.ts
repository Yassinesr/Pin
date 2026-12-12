import {baseLevel,levelFor} from "./placement.js";
// Planning over the existing starter bank, not a second scheduler or a mastery model.
import type {Item,Release} from './content.js';
import type {Event,Focus,Snapshot} from './session.js';
import type {AdaptiveProfile} from './adaptive-policy.js';
import {adaptivePreference} from './adaptive-policy.js';
import {cardKey,type Card} from './scheduler.js';
const shared=new Set(['he','she','listen','book']);
export const starterTarget=(id:string)=>id.startsWith('starter-')||shared.has(id);
export const starterItem=(q:Item)=>q.id.startsWith('s1-')||!q.context&&q.bank!=='check'&&shared.has(q.targetId)&&q.modality==='written';
export const starterFocus=(q:Item,focus?:Focus)=>!focus||q.kind===focus;
export function starterIntroduced(s:Snapshot,r:Release,events:readonly Event[]):Set<string>{
 const ids=new Set(s.introducedTargets??[]);
 // Exposure is not mastery. Quarantine previously exposed word forms from first look.
 for(const e of events)if(e.mode==='practice'||e.mode==='first_look'){ids.add(e.targetId);const q=r.items.find(x=>x.id===e.itemId&&x.version===e.itemVersion);for(const id of q?.context?.required??q?.targetIds??[])ids.add(id);}
 for(const q of r.items)if(s.exposures.includes(q.family))for(const id of q.context?.required??q.targetIds??[q.targetId])ids.add(id);
 return ids;
}
export function starterProbeTargets(s:Snapshot,r:Release,events:readonly Event[]){
 const known=starterIntroduced(s,r,events);
 const surface=(id:string)=>r.introductions?.[id]?.hanzi??r.vocabulary?.[id]?.hanzi??r.items.find(q=>q.kind==='recognition'&&q.targetId===id&&q.modality==='written')?.stimulus;
 const exposedSurfaces=new Set([...known].map(surface).filter(Boolean));
 return r.targets.filter(t=>starterTarget(t.id)&&t.isolated&&!known.has(t.id)&&!exposedSurfaces.has(surface(t.id))&&!r.items.some(q=>q.targetId===t.id&&s.exposures.includes(q.family)));
}
// Reconstruct the budget from committed answers so reopening the app cannot reset it.
// Count distinct word targets, including the diagnostic encounter, only once.
export function wordPace(s:Snapshot,r:Release,events:readonly Event[],at:string){
 const day=new Date(at).toDateString();
 const ids=new Set(r.items.filter(q=>starterItem(q)&&q.kind==='recognition').map(q=>q.id));
 const known=new Set<string>(),today=new Set<string>(),visit=new Set<string>();
 const latest=new Map<string,Event>();
 for(const e of events){
  if(e.modality!=='written'||!ids.has(e.itemId)||!['practice','first_look'].includes(e.mode))continue;
  if(!known.has(e.targetId)){
   known.add(e.targetId);
   if(new Date(e.occurredAt).toDateString()===day)today.add(e.targetId);
   if(e.sessionId===s.run?.id)visit.add(e.targetId);
  }
  if(e.mode==='practice')latest.set(e.targetId,e);
 }
 const weak=new Set([...latest.values()].filter(e=>e.outcome!=='correct'||e.hintLevel>0).map(e=>e.targetId));
 const level=['new','short','everyday','complex'][baseLevel(s)];
 const [daily,perVisit]=level==='complex'?[8,4]:level==='everyday'?[5,3]:[3,2];
 return {known,weak,latest,daily,today:today.size,left:weak.size>=2?0:Math.max(0,Math.min(perVisit-visit.size,daily-today.size))};
}

/** Rank an unseen or revisit candidate by actual direct evidence, novelty and recency.
 * Same-family variants never appear twice in a visit. No check/probe items enter practice.
 * Due recognition uses the single FSRS deck. New recognition is taught before its first retrieval.
 */
export function selectStarter(s:Snapshot,r:Release,events:readonly Event[],deck:ReadonlyMap<string,Card>,at:string,profile:AdaptiveProfile,focus:Focus|undefined,used:readonly Item[]):Item|undefined{
 const now=Date.parse(at),families=new Set(used.map(q=>q.family)),previous=used.at(-1);
 const observed=new Map<string,Event>(),latestTarget=new Map<string,Event>(),familyLast=new Map<string,Event>();
 for(const e of events){if(e.modality!=='written'||!['practice','first_look'].includes(e.mode))continue;latestTarget.set(e.targetId,e);if(e.mode==='practice'){observed.set(e.itemId,e);familyLast.set(e.familyId,e);}}
 let candidates=r.items.filter(q=>starterItem(q)&&q.bank==='practice'&&q.modality==='written'&&starterFocus(q,focus)&&!families.has(q.family)&&(!previous||!(previous.targetIds??[previous.targetId]).some(id=>(q.targetIds??[q.targetId]).includes(id)))&&(!deck.has(cardKey(q))||q.kind!=='recognition'||Date.parse(deck.get(cardKey(q))!.dueAt)<=now));
 const due=(q:Item)=>q.kind==='recognition'&&deck.has(cardKey(q))&&Date.parse(deck.get(cardKey(q))!.dueAt)<=now;
 const pace=wordPace(s,r,events,at);
 const repair=(q:Item)=>q.kind==='recognition'&&pace.weak.has(q.targetId)&&!deck.has(cardKey(q));
 const seen=(q:Item)=>s.exposures.includes(q.family);
 // Don't repeat completed contexts immediately just because they have a low novelty score.
 const ready=candidates.filter(q=>{
  if(due(q)||repair(q))return true;
  if(q.kind==='recognition'&&!pace.known.has(q.targetId)&&!pace.left)return false;
  if(!focus&&pace.weak.size>=2&&!pace.known.has(q.targetId))return false;
  return !familyLast.has(q.family)||now-Date.parse(familyLast.get(q.family)!.occurredAt)>=86400000;
 });
 candidates=ready;
 const desired=levelFor(s,r,events,focus??"recognition");if(r.items.some(q=>q.band!==undefined))candidates=candidates.filter(q=>due(q)||repair(q)||(q.band??0)===desired);
 if(!candidates.length)return undefined;
 const priority=(q:Item)=>{
  if(due(q))return -10000;
  if(repair(q))return -500;
  if(q.kind==='recognition'&&pace.known.has(q.targetId)&&!pace.latest.has(q.targetId))return -300;
  if(q.kind==='sentence'&&pace.known.has(q.targetId)&&!seen(q))return -70;
  const e=observed.get(q.id),t=latestTarget.get(q.targetId);
  // A fresh independent context can test transfer; a just-seen family is less useful.
  if(!seen(q)&&t&&(t.outcome==='incorrect'||t.outcome==='not_sure'||t.hintLevel>0))return q.kind==='recognition'&&t.mode==='first_look'?-200:-35;
  if(!seen(q)&&t?.mode==='first_look'&&q.kind==='recognition')return -150;
  if(!seen(q)&&t?.outcome==='correct'&&!t.hintLevel&&q.kind==='sentence')return -40;
  if(!seen(q))return -20;
  if(e&&now-Date.parse(e.occurredAt)>=86400000&&(e.outcome==='incorrect'||e.outcome==='not_sure'||e.hintLevel>0))return -10;
  return 25;
 };
 const rank=(q:Item)=>priority(q)+adaptivePreference(q,profile)+(q.kind==='recognition'&&!deck.has(cardKey(q))&&profile.level==='stretch'?8:0);
 return candidates.sort((a,b)=>rank(a)-rank(b)||Number(seen(a))-Number(seen(b))||(Date.parse(observed.get(a.id)?.occurredAt??'1970-01-01')-Date.parse(observed.get(b.id)?.occurredAt??'1970-01-01'))||a.id.localeCompare(b.id))[0];
}
/** A check evaluates an independent sentence, not inferred constituent mastery. Require
 * direct practice with its target and prior encounter of the other lexical/support material.
 * Exact text reuse across banks is excluded separately by the catalog audit.
 */
export function starterCheckReady(q:Item,s:Snapshot,r:Release,events:readonly Event[]):boolean{
 if(!starterItem(q)||q.bank!=='check'||s.exposures.includes(q.family))return false;
 const practices=events.filter(e=>e.mode==='practice'&&e.modality==='written');
 const main=practices.some(e=>e.targetId===q.targetId&&e.outcome==='correct'&&e.hintLevel===0&&r.items.some(x=>x.id===e.itemId&&x.version===e.itemVersion&&x.kind==='sentence'));
 if(!main)return false;
 const encountered=new Set(s.introducedTargets??[]),support=new Set<string>();
 for(const e of practices){const x=r.items.find(x=>x.id===e.itemId&&x.version===e.itemVersion);if(!x)continue;for(const t of x.targetIds??[x.targetId])encountered.add(t);for(const w of x.contextWords??[])support.add(w);}
 return (q.targetIds??[q.targetId]).every(t=>encountered.has(t))&&(q.contextWords??[]).every(w=>support.has(w));
}
