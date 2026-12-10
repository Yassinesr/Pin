// Governing criterion: Does this make something the learner previously couldn't understand or use become genuinely accessible?
import type {Release,Item} from './content.js';
import {classifyItem} from './content.js';
import {validateEventProvenance} from './compatibility.js';
import type {Event,Run} from './session.js';
import {EXPERIENCE_JOURNEYS,JOURNEYS,journeyById,members,unaided,allJourneys,type Journey,type ExperienceJourney,type JourneyObservation} from './journeys.js';
import type {Recommendation,JourneyReason} from './adaptive-journeys.js';
const DAY=86400000;
const links:Readonly<Record<string,string>>={'choose-a-drink':'get-a-drink','explain-a-choice':'choose-a-drink'};
export function practicalGoal(id:string|undefined,r?:Release):string|undefined{
 if(r?.journeys){const found=r.journeys.find(j=>j.id===id);if(found)return found.goal;}
 return EXPERIENCE_JOURNEYS.find(j=>j.id===id)?.goal??JOURNEYS.find(j=>j.id===id)?.id;
}
export function nextExperienceStep(j:Journey,events:readonly JourneyObservation[]):string|undefined{
 if(!events.length)return j.opening;
 if(events[0].itemId!==j.opening||events.some(e=>e.itemId===j.closing))return undefined;
 if(unaided(events[0]))return j.closing;
 return j.support.find(id=>!events.some(e=>e.itemId===id))??j.closing;
}
export function experienceHint(j:Journey,id:string,events:readonly JourneyObservation[],reason?:JourneyReason):0|1|2|3{
 // Encounters and final applications begin without an answer on screen.
 // Explicit Reveal remains available, and the dedicated teaching step keeps its cue.
 if(id===j.opening||id===j.closing)return 0;
 return 1;
}
export function selectExperience(r:Release,eligible:readonly Event[],history:readonly Run[],exposures:readonly string[],at:string,openingRank?:(q:Item)=>number):Recommendation|undefined{
 const now=Date.parse(at);if(!Number.isFinite(now))throw Error('Invalid selection time');
 const available=new Map(r.items.filter(q=>q.context&&q.bank==='practice'&&q.modality==='written').map(q=>[q.id,q]));
 const seen=new Set<string>();
 const events=eligible.filter(e=>{
  if(!validateEventProvenance(e,r))return false;
  const q=available.get(e.itemId),when=Date.parse(e.occurredAt);
  if(!q||e.itemVersion!==q.version||e.familyId!==q.family||e.targetId!==q.targetId||e.modality!==q.modality||e.mode!=='practice'||!e.firstAttempt||!['correct','incorrect','not_sure'].includes(e.outcome)||!Number.isInteger(e.hintLevel)||e.hintLevel<0||e.hintLevel>3||!Number.isFinite(when)||when>now||seen.has(e.id))return false;
  try{if(classifyItem(q,e.response)!==e.outcome)return false;}catch{return false;}
  seen.add(e.id);return true;
 });
 const byId=new Map(events.map(e=>[e.id,e]));
 const attempts=history.flatMap(run=>{
  const goal=practicalGoal(run.journeyId,r),j=journeyById(run.journeyId,r);
  if(!goal||!j||run.stage!=='review')return [];
  const own=run.events.flatMap(e=>{const found=byId.get(e.id);return found&&found.sessionId===run.id&&members(j).includes(found.itemId)?[found]:[];});
  const last=own.at(-1);if(!last)return [];
  return [{goal,id:j.id,time:Date.parse(last.occurredAt),closing:own.find(e=>e.itemId===j.closing)}];
 }).sort((a,b)=>a.time-b.time);
 const exposed=new Set(exposures);
 const options=allJourneys(r).filter(j=>members(j).every(id=>available.has(id))).flatMap(j=>{
  const own=attempts.filter(a=>a.goal===j.goal),last=own.at(-1),bridge=links[j.goal];
  const linked=bridge?attempts.filter(a=>a.goal===bridge).at(-1):undefined;
  const ready=!bridge||!!last||!!linked&&!!unaided(linked.closing);
  if(!ready)return [];
  let reason:JourneyReason='first-discovery',wait=0;
  if(last){
   if(!last.closing){reason='unfinished';wait=1;}
   else if(!unaided(last.closing)){reason='revisit-with-support';wait=1;}
   else{
    reason='revisit-familiar';
    let consecutive=0;for(const a of [...own].reverse()){if(!unaided(a.closing))break;consecutive++;}
    wait=consecutive===1?3:consecutive===2?7:14;
   }
   if(now-last.time<wait*DAY)return [];
  }else if(bridge)reason='connected-discovery';
  const novel=members(j).every(id=>!exposed.has(available.get(id)!.family)&&!events.some(e=>e.itemId===id));
  // Two successive unresolved variants are a content/teaching gap, not a reason to loop forever.
  const previous=own.at(-2);const exhausted=!!last&&!!previous&&last.id!==previous.id&&!unaided(last.closing)&&!unaided(previous.closing);
  if(exhausted&&!novel)return [];
  const rank=reason==='unfinished'||reason==='revisit-with-support'?0:reason==='connected-discovery'?1:reason==='first-discovery'?2:3;
  return [{journey:j,reason,rank,novel,last: last?.id===j.id,lastAt:last?.time??-Infinity}];
 });
 options.sort((a,b)=>a.rank-b.rank||Number(b.novel)-Number(a.novel)||Number(a.last)-Number(b.last)||(a.rank===0||a.rank===3?a.lastAt-b.lastAt:0)||(openingRank?openingRank(available.get(a.journey.opening)!)-openingRank(available.get(b.journey.opening)!):0)||a.journey.priority-b.journey.priority);
 const best=options[0];return best?{journey:best.journey,reason:best.reason}:undefined;
}
