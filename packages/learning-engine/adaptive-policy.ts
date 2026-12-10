// Learning criterion: make a previously inaccessible meaning usable through reachable practice.
// These are provisional practice-planning signals, NOT mastery, placement or independent assessment.
import type {Item,Release} from './content.js';
import type {Event,Slot} from './session.js';
import {projectLearner,skillIdentity,skillKey,type SkillRow} from './learner-intelligence.js';
import type {JourneyReason} from './adaptive-journeys.js';
export type AdaptiveLevel='discover'|'consolidate'|'steady'|'stretch';
export type AdaptiveModality='written'|'audio';
export interface AdaptiveBudget {
 readonly version:1;
 readonly level:AdaptiveLevel;
 readonly modality:AdaptiveModality;
 readonly itemLimit:number;
 readonly availableMinutes:number|null;
 readonly secondsPerItem:number;
}
export interface AdaptiveOptions {availableMinutes?:number|null}
export interface AdaptiveProfile {
 readonly level:AdaptiveLevel;
 readonly modality:AdaptiveModality;
 readonly recent:readonly Event[];
 readonly skills:ReadonlyMap<string,SkillRow>;
 readonly familiarCharacters:ReadonlySet<string>;
 readonly familiarSenses:ReadonlySet<string>;
 readonly familiarGrammar:ReadonlySet<string>;
 readonly secondsPerItem:number;
}
const han=(s:string)=>Array.from(s).filter(c=>/^\p{Script=Han}$/u.test(c));
const key=(q:{id:string;version:string})=>JSON.stringify([q.id,q.version]);
const independent=(e:Event)=>e.outcome==='correct'&&e.hintLevel===0;
export function validStudyMinutes(value:unknown):value is number|null {
 return value===null||typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=30;
}
export function validAdaptiveBudget(value:unknown):value is AdaptiveBudget {
 if(!value||typeof value!=='object')return false;
 const b=value as AdaptiveBudget;
 return b.version===1&&['discover','consolidate','steady','stretch'].includes(b.level)&&['written','audio'].includes(b.modality)&&Number.isInteger(b.itemLimit)&&b.itemLimit>=1&&b.itemLimit<=24&&validStudyMinutes(b.availableMinutes)&&Number.isInteger(b.secondsPerItem)&&b.secondsPerItem>=15&&b.secondsPerItem<=120;
}
export function deriveAdaptiveProfile(r:Release,observations:readonly Event[],at:string,modality:AdaptiveModality='written'):AdaptiveProfile {
 const now=Date.parse(at);if(!Number.isFinite(now))throw Error('Invalid adaptation time');
 const items=new Map(r.items.map(q=>[key(q),q]));
 const seen=new Set<string>();
 // Call with eligibleObservations: only committed, complete probe sets may enter.
 // Practice planning uses written and audio independently; no transfer of mastery.
 const valid=observations.filter(e=>{
  const q=items.get(key({id:e.itemId,version:e.itemVersion})),when=Date.parse(e.occurredAt);
  if(!q||!e.id||seen.has(e.id)||!e.firstAttempt||q.family!==e.familyId||q.targetId!==e.targetId||q.modality!==modality||e.modality!==modality||q.bank!==(e.mode==='first_look'?'probe':e.mode)||!['practice','first_look','check'].includes(e.mode)||!['correct','incorrect','not_sure'].includes(e.outcome)||!Number.isInteger(e.hintLevel)||e.hintLevel<0||e.hintLevel>3||!Number.isFinite(when)||when>now)return false;
  seen.add(e.id);return true;
 }).sort((a,b)=>Date.parse(a.occurredAt)-Date.parse(b.occurredAt));
 const recent=valid.slice(-10);
 const correct=recent.filter(independent).length;
 const missed=recent.filter(e=>e.outcome==='incorrect'&&e.hintLevel===0).length;
 const supported=recent.filter(e=>e.hintLevel>0||e.outcome==='not_sure').length;
 // Uncertainty requests support; it is not counted as a wrong independent answer.
 const level:AdaptiveLevel=recent.length>=3&&(missed>=2&&missed>=correct||supported>=3&&correct<3)?'consolidate':correct>=6&&correct/(correct+missed)>=.8&&supported<=2?'stretch':correct+missed<3?'discover':'steady';
 const familiarCharacters=new Set<string>(),familiarSenses=new Set<string>(),familiarGrammar=new Set<string>();
 for(const e of valid){if(!independent(e))continue;const q=items.get(key({id:e.itemId,version:e.itemVersion}))!;
  // A successful context is evidence of exposure in that context, not constituent mastery.
  if(q.modality==='written')for(const c of q.context?.characters??han(q.stimulus))familiarCharacters.add(c);
  if(q.kind==='recognition')familiarSenses.add(q.targetId);
  if(q.context){for(const id of q.context.required)familiarSenses.add(id);for(const id of q.context.grammar)familiarGrammar.add(id);}
 }
 const gaps:number[]=[];
 for(let i=1;i<valid.length;i++){const a=valid[i-1],b=valid[i];if(a.sessionId!==b.sessionId||a.mode!=='practice'||b.mode!=='practice')continue;
  const gap=(Date.parse(b.occurredAt)-Date.parse(a.occurredAt))/1000;
  if(gap>=5&&gap<=120)gaps.push(gap);
 }
 gaps.sort((a,b)=>a-b);
 // Response intervals include feedback time and cannot measure fatigue or active study.
 const secondsPerItem=gaps.length>=4?Math.max(15,Math.min(120,Math.round(gaps[Math.floor(gaps.length/2)]))):45;
 const skills=new Map(projectLearner(r,valid).skills.map(row=>[skillKey(row),row]));
 return {level,modality,recent,skills,familiarCharacters,familiarSenses,familiarGrammar,secondsPerItem};
}
export function adaptiveBudget(profile:AdaptiveProfile,minutes:number|null=null):AdaptiveBudget {
 if(!validStudyMinutes(minutes))throw Error('Invalid practice time preference');
 const base={discover:6,consolidate:4,steady:10,stretch:16}[profile.level];
 const timeLimit=minutes===null?24:Math.max(1,Math.floor(minutes*60/profile.secondsPerItem));
 return {version:1,level:profile.level,modality:profile.modality,itemLimit:Math.min(24,base,timeLimit),availableMinutes:minutes,secondsPerItem:profile.secondsPerItem};
}
export function contextualBurden(q:Item,p:AdaptiveProfile){
 const chars=q.modality==='written'?han(q.kind==='construction'&&q.acceptedOrders?.length?q.acceptedOrders[0].join(''):q.stimulus):[];
 const unique=new Set(q.context?.characters??chars);
 return {length:chars.length,unfamiliarCharacters:[...unique].filter(c=>!p.familiarCharacters.has(c)).length,unfamiliarSenses:(q.context?.required??q.targetIds??[q.targetId]).filter(t=>!p.familiarSenses.has(t)).length,unfamiliarGrammar:(q.context?.grammar??(q.constructionId?[q.constructionId]:[])).filter(g=>!p.familiarGrammar.has(g)).length};
}
/** Per-item novelty limits guide selection, not certification of known language. */
export function noveltyBudget(p:AdaptiveProfile){
 return {discover:{characters:5,senses:2,grammar:1},consolidate:{characters:3,senses:1,grammar:1},steady:{characters:8,senses:3,grammar:2},stretch:{characters:12,senses:5,grammar:3}}[p.level];
}
export function noveltyOverflow(q:Item,p:AdaptiveProfile):number {
 if(q.modality!==p.modality)return 0;
 const b=contextualBurden(q,p),limit=noveltyBudget(p);
 return Math.max(0,b.unfamiliarCharacters-limit.characters)+Math.max(0,b.unfamiliarSenses-limit.senses)+Math.max(0,b.unfamiliarGrammar-limit.grammar);
}
/** Lower score = more reachable opening among otherwise eligible, equally prioritized items. */
export function adaptiveRank(q:Item,p:AdaptiveProfile):number {
 if(q.modality!==p.modality)return 0;
 const b=contextualBurden(q,p);
 const target={discover:4,consolidate:4,steady:8,stretch:16}[p.level];
 const allowance={discover:2,consolidate:1,steady:3,stretch:5}[p.level];
 return 100*noveltyOverflow(q,p)+Math.abs(b.length-target)+3*Math.max(0,b.unfamiliarCharacters-allowance)+4*Math.max(0,b.unfamiliarSenses-(p.level==='stretch'?3:1))+4*b.unfamiliarGrammar;
}
export type ObjectiveKind='discover'|'repair'|'review'|'transfer'|'practice';
export interface AdaptiveObjective {version:1;kind:ObjectiveKind;itemId:string;itemVersion:string;modality:AdaptiveModality}
export const objectiveText:Readonly<Record<ObjectiveKind,string>>={
 discover:'Explore a meaning you have not demonstrated here yet.',
 repair:'Work through language that has been uncertain or difficult.',
 review:'Revisit a word that is due for practice.',
 transfer:'Try a meaning in another context.',
 practice:'Practice something you have encountered before.'
};
export function objectiveKind(q:Item,p:AdaptiveProfile,due=false,journeyReason?:JourneyReason):ObjectiveKind{
 if(due&&q.kind==='recognition')return 'review';
 if(journeyReason==='unfinished'||journeyReason==='revisit-with-support')return 'repair';
 if(journeyReason==='connected-discovery'||journeyReason==='revisit-familiar')return 'transfer';
 const skill=p.skills.get(skillKey(skillIdentity(q)));
 if(!skill){if(q.id.startsWith('s1-')&&q.kind==='sentence'&&p.skills.get(skillKey({dimension:q.modality==='written'?'written-word':'spoken-word',id:q.targetId}))?.state==='observed')return 'transfer';return 'discover';}
 if(skill.state!=='observed')return 'repair';
 return q.kind!=='recognition'&&!skill.families.includes(q.family)?'transfer':'practice';
}
export function makeAdaptiveObjective(q:Item,p:AdaptiveProfile,due=false,journeyReason?:JourneyReason):AdaptiveObjective{
 return {version:1,kind:objectiveKind(q,p,due,journeyReason),itemId:q.id,itemVersion:q.version,modality:q.modality};
}
export function validAdaptiveObjective(value:unknown,q:Item):value is AdaptiveObjective{
 if(!value||typeof value!=='object')return false;
 const o=value as AdaptiveObjective;
 return o.version===1&&Object.hasOwn(objectiveText,o.kind)&&o.itemId===q.id&&o.itemVersion===q.version&&o.modality===q.modality&&q.bank==='practice'&&(o.kind!=='review'||q.kind==='recognition');
}
/** Skill-specific preference is weaker than an excessive novelty penalty and cannot
 * displace due review, unavailable material, frozen probes or reserved transfer slots. */
export function adaptivePreference(q:Item,p:AdaptiveProfile):number{
 if(q.modality!==p.modality)return adaptiveRank(q,p);
 const priority:Record<ObjectiveKind,number>={repair:0,review:0,transfer:1,discover:2,practice:3};
 return adaptiveRank(q,p)+6*priority[objectiveKind(q,p)];
}
export function adaptiveHint(q:Item,p:AdaptiveProfile,minimum:0|1|2|3=0):0|1|2|3 {
 // Never attach pre-reveal to recognition or audio; existing journey minimum remains authoritative.
 if(q.bank!=='practice'||q.modality!=='written'||q.kind==='recognition'||!q.hints.length)return minimum;
 // Do not expose a new item's meaning before the learner has had a chance to try it.
 // The explicit teaching-step minimum is preserved; past help is still recorded.
 if(minimum===0&&!p.recent.some(e=>e.itemId===q.id&&e.itemVersion===q.version))return 0;
 const related=p.recent.filter(e=>e.targetId===q.targetId||e.familyId===q.family).slice(-3);
 const unresolved=related.at(-1);
 const needsSupport=!!unresolved&&(unresolved.outcome==='incorrect'||unresolved.outcome==='not_sure'||unresolved.hintLevel>0);
 const burden=contextualBurden(q,p);
 const cue=needsSupport||p.level==='consolidate'&&burden.unfamiliarCharacters>1?1:0;
 return Math.min(q.hints.length,3,Math.max(minimum,cue)) as 0|1|2|3;
}
export function practiceBudgetReached(events:readonly Event[],budget:AdaptiveBudget):boolean {
 // Count committed practice responses, including unavailable audio; never extend a scored cap.
 return events.filter(e=>e.mode==='practice').length>=budget.itemLimit;
}

/** Reassess the dose only after actual practice responses. A difficult visit may be shorter,
 * but never discard committed responses, expand a time budget, or shorten an assessment. */
export function reviseAdaptiveBudget(current:AdaptiveBudget,profile:AdaptiveProfile,events:readonly Event[]):AdaptiveBudget {
 const practice=events.filter(e=>e.mode==='practice');
 const recent=practice.filter(e=>e.modality===current.modality&&['correct','incorrect','not_sure'].includes(e.outcome)).slice(-4);
 const misses=recent.filter(e=>e.outcome==='incorrect'&&e.hintLevel===0).length;
 const needsSupport=recent.filter(e=>e.outcome==='not_sure'||e.hintLevel>0).length;
 if(recent.length<3||(misses<2&&needsSupport<3)||profile.level!=='consolidate')return current;
 const candidate=adaptiveBudget(profile,current.availableMinutes);
 return {...current,level:candidate.level,itemLimit:Math.min(current.itemLimit,Math.max(practice.length,candidate.itemLimit))};
}

/** Reorder only interchangeable, unanswered practice items. Keep due recognition, reserved
 * transfer/guard slots, introductions and independent assessment plans under their original rules.
 * Never invent content or turn an unsupported item into a scored assessment. */
export function chooseAdaptiveNext(plan:readonly Slot[],cursor:number,lookup:(slot:Slot)=>Item,profile:AdaptiveProfile,clashes:(a:Item,b:Item)=>boolean):readonly Slot[] {
 const next=cursor+1,slot=plan[next];
 if(!slot||slot.transfer||slot.guard)return plan;
 const first=lookup(slot);
 if(first.bank!=='practice'||first.modality!=='written'||first.modality!==profile.modality||!['sentence','grammar','construction'].includes(first.kind??''))return plan;
 const rank=adaptivePreference(first,profile);let bestRank=rank,best:readonly Slot[]=plan;
 for(let j=next+1;j<plan.length;j++){
  const candidate=plan[j],q=lookup(candidate);
  if(candidate.transfer||candidate.guard||q.bank!==first.bank||q.modality!==first.modality||q.kind!==first.kind)continue;
  const score=adaptivePreference(q,profile);if(score>=bestRank)continue;
  const swapped=[...plan];[swapped[next],swapped[j]]=[swapped[j],swapped[next]];
  const boundaries=new Set([next,next+1,j,j+1]);
  if([...boundaries].some(k=>k>0&&k<swapped.length&&clashes(lookup(swapped[k-1]),lookup(swapped[k]))))continue;
  best=swapped;bestRank=score;
 }
 return best;
}
