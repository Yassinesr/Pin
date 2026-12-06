// Governing criterion: Does this make something the learner previously couldn't understand or use become genuinely accessible?
import type {Release} from './content.js';
import type {Event,Run} from './session.js';
import {JOURNEYS,members,unaided,type Journey} from './journeys.js';
export type JourneyReason='first-discovery'|'connected-discovery'|'revisit-with-support'|'revisit-familiar'|'unfinished';
export interface Recommendation {journey:Journey;reason:JourneyReason}
export const REVISIT_HOURS=24;
export const journeyReasonText:Readonly<Record<JourneyReason,string>>={
 'first-discovery':'Explore a useful everyday situation.',
 'connected-discovery':'Build on a situation you have already worked through.',
 'revisit-with-support':'Return to a situation that still needed help.',
 'revisit-familiar':'See whether a familiar situation still makes sense.',
 'unfinished':'Return to a situation you started earlier.'
};
const connections:Readonly<Record<string,readonly string[]>>={
 'get-a-drink':[],
 'friendly-encounter':[],
 'choose-a-drink':['get-a-drink'],
 'explain-a-choice':['choose-a-drink']
};
export function selectPracticalJourney(r:Release,eligible:readonly Event[],history:readonly Run[],at:string):Recommendation|undefined{
 const time=Date.parse(at);if(!Number.isFinite(time))throw Error('Invalid selection time');
 const available=new Map(r.items.filter(q=>q.context&&q.bank==='practice'&&q.modality==='written').map(q=>[q.id,q]));
 const seen=new Set<string>();
 const events=eligible.filter(e=>{
  const q=available.get(e.itemId),when=Date.parse(e.occurredAt);
  if(!q||e.releaseId!==r.id||e.itemVersion!==q.version||e.familyId!==q.family||e.targetId!==q.targetId||e.modality!==q.modality||e.mode!=='practice'||!e.firstAttempt||!['correct','incorrect','not_sure'].includes(e.outcome)||!Number.isInteger(e.hintLevel)||e.hintLevel<0||e.hintLevel>3||!Number.isFinite(when)||when>time||seen.has(e.id))return false;
  seen.add(e.id);return true;
 }).sort((a,b)=>Date.parse(a.occurredAt)-Date.parse(b.occurredAt));
 const latest=new Map(events.map(e=>[e.itemId,e]));
 const last=events.at(-1);
 const byId=new Map(events.map(e=>[e.id,e]));
 const candidates=JOURNEYS.filter(j=>members(j).every(id=>available.has(id))).flatMap(j=>{
  const end=latest.get(j.closing);
  const linked=JOURNEYS.filter(p=>connections[j.id]?.includes(p.id));
  // This is a practical readiness signal, not proof of knowing any constituent word.
  const bridge=linked.some(p=>unaided(latest.get(p.closing)));
  const own=unaided(latest.get(j.opening))||j.readiness.some(id=>members(j).includes(id)&&unaided(latest.get(id)));
  const ready=!j.readiness.length||bridge||own||!!end;
  if(!ready)return [];
  // An ended attempt with committed answers may be revisited; a paused active run is resumed by start(), not selected anew.
  const attempts=history.filter(run=>run.journeyId===j.id&&run.stage==='review').flatMap(run=>run.events.filter(e=>byId.has(e.id)).map(e=>byId.get(e.id)!));
  const attempt=attempts.sort((a,b)=>Date.parse(a.occurredAt)-Date.parse(b.occurredAt)).at(-1);
  const endAt=end?Date.parse(end.occurredAt):-Infinity;
  const attemptAt=attempt?Date.parse(attempt.occurredAt):-Infinity;
  // If the latest archived attempt did not reach its closing task, distinguish it from the older closing observation.
  const unfinished=!!attempt&&attempt.itemId!==j.closing&&attemptAt>=endAt;
  const lastAt=Math.max(endAt,attemptAt);
  const tried=!!end||!!attempt;
  if(tried&&time-lastAt<REVISIT_HOURS*3600000)return [];
  let reason:JourneyReason;
  if(unfinished)reason='unfinished';
  else if(end)reason=unaided(end)?'revisit-familiar':'revisit-with-support';
  else reason=bridge||own?'connected-discovery':'first-discovery';
  const rank=reason==='revisit-with-support'||reason==='unfinished'?0:reason==='connected-discovery'?1:reason==='first-discovery'?2:3;
  const repeat=last?.itemId===j.closing;
  return [{journey:j,reason,rank,repeat,lastAt}];
 });
 candidates.sort((a,b)=>a.rank-b.rank||Number(a.repeat)-Number(b.repeat)|| (a.rank===0||a.rank===3?a.lastAt-b.lastAt:0)||a.journey.priority-b.journey.priority);
 const best=candidates[0];return best?{journey:best.journey,reason:best.reason}:undefined;
}
