import {validateJournal} from './journal.js';
import {sceneById} from '../learning-engine/scene-library.js';
import {sceneTargets} from '../learning-engine/scene-plan.js';
import {validRetrieval} from "../learning-engine/transfer.js";
import {validTalk} from "../learning-engine/dialogue.js";
import {validContexts} from "../learning-engine/contexts.js";
import {validMarks} from '../learning-engine/rehearsal.js';
import {followUpCharacters,validateOnboarding} from '../learning-engine/onboarding.js';
import {validAdaptiveBudget,validStudyMinutes,practiceBudgetReached,validAdaptiveObjective} from '../learning-engine/adaptive-policy.js';
import {validPlanCue} from '../learning-engine/preferences.js';
import {nextExperienceStep,experienceHint} from '../learning-engine/experience-policy.js';
import {EXPERIENCE_JOURNEYS,allJourneys} from '../learning-engine/journeys.js';
import {journeyReasonText} from '../learning-engine/adaptive-journeys.js';
import {journeyById,nextJourney,nextIntelligentJourney} from '../learning-engine/journeys.js';
import {guide,validateReconstruction} from '../learning-engine/reconstruct.js';
import {classifyItem} from '../learning-engine/content.js';
import {validateCompatibility,migrateLegacySnapshot,validateEventProvenance} from '../learning-engine/compatibility.js';
import type {Release} from '../learning-engine/content.js';
import {CAP,item,introductionPending,completeFirstLook,type Snapshot,type Run} from '../learning-engine/session.js';
const validDate=(v:unknown)=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const integer=(v:unknown,lo:number,hi:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=lo&&v<=hi;
/** Defensive local backup validation. Integrity is not authenticity or proof of learner behavior. */
export function validateSnapshot(raw:unknown,release:Release):Snapshot{
 // Support legacy schema-1 snapshots with releaseId
 let s = raw as Snapshot;
 if (s?.schema === 1 && !s.lineageId) {
  s = migrateLegacySnapshot(raw, release);
 }

 // Validate basic schema structure
 if(!s||s.schema!==1||!s.catalogId||!s.lineageId||!Number.isInteger(s.minLineageVersion)||s.minLineageVersion<1||!integer(s.revision,0,Number.MAX_SAFE_INTEGER)||!Array.isArray(s.history)||!Array.isArray(s.exposures)||!Array.isArray(s.completedPracticeDates)||!(s.lastCheckAt===null||validDate(s.lastCheckAt)))throw Error('Unsupported saved data');

 // Validate lineage compatibility (allows cross-catalog within same lineage)
 const compat = validateCompatibility(s, release);
 if (!compat.compatible) throw Error(compat.reason);

 // After compatibility check, allow catalogId upgrade
 if (s.catalogId !== release.id) {
  s = {...s, catalogId: release.id} as Snapshot;
 }

 const families=new Set(release.items.map(q=>q.family));if(s.exposures.some(f=>!families.has(f))||new Set(s.exposures).size!==s.exposures.length||s.completedPracticeDates.some(x=>!validDate(x)))throw Error('Invalid saved history');
 if(s.preferences){const p=s.preferences;if(!['light','dark'].includes(p.theme)||typeof p.asked!=='boolean'||p.weeklyPlan!==null&&!integer(p.weeklyPlan,3,7)||p.summaryWeek!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(p.summaryWeek)||p.checkDeferredOn!==undefined&&(typeof p.checkDeferredOn!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(p.checkDeferredOn)))throw Error('Invalid preferences');}
 if(s.preferences?.sceneId!==undefined&&!sceneById(s.preferences.sceneId))throw Error('Invalid scene preference');
 if(s.preferences?.contexts!==undefined&&!validContexts(s.preferences.contexts))throw Error("Invalid context history");
 if(s.preferences?.talk!==undefined&&!validTalk(s.preferences.talk))throw Error("Invalid conversation history");
 if(s.preferences?.retrieval!==undefined&&!validRetrieval(s.preferences.retrieval,release))throw Error("Invalid word practice history");
 const placement=s.preferences?.placement;
 if(placement!==undefined&&(!placement||!validDate(placement.at)||!integer(placement.base,0,3)||!placement.skills||typeof placement.skills!=='object'||Array.isArray(placement.skills)||Object.entries(placement.skills).some(([k,v])=>!['recognition','sentence','construction','grammar','listening'].includes(k)||!integer(v,0,3))))throw Error('Invalid placement');
 if(s.preferences?.sound!==undefined&&!['speak','listen','quiet'].includes(s.preferences.sound))throw Error('Invalid sound setting');
 const marks=s.preferences?.speaking;
 if(marks!==undefined&&(!Array.isArray(marks)||marks.length>500||marks.some(a=>!a||!['read','reply','scene'].includes(a.mode)||typeof a.id!=='string'||a.id.length>120||!validDate(a.at)||typeof a.easy!=='boolean'||typeof a.support!=='boolean'||a.mode!=='read'&&!/^(?:[0-9]|1[0-5])$/.test(a.id))))throw Error('Invalid speaking history');
 if(s.preferences?.pinyin!==undefined&&typeof s.preferences.pinyin!=='boolean')throw Error('Invalid pinyin preference');
 if(s.preferences?.rehearsals!==undefined&&!validMarks(s.preferences.rehearsals))throw Error('Invalid review history');
 if(s.preferences?.onboarding!==undefined)validateOnboarding(s.preferences.onboarding);
 const followUps=s.preferences?.hanziFollowUps;
 if(followUps!==undefined&&(!Array.isArray(followUps)||new Set(followUps).size!==followUps.length||followUps.some(id=>!followUpCharacters.includes(id))))throw Error('Invalid character follow-ups');
 if(s.preferences?.studyMinutes!==undefined&&!validStudyMinutes(s.preferences.studyMinutes))throw Error('Invalid practice time preference');
 if(s.preferences?.planCue!==undefined&&!validPlanCue(s.preferences.planCue))throw Error('Invalid practice cue');
 if(s.sampleSeen!==undefined&&typeof s.sampleSeen!=='boolean'||s.introducedTargets!==undefined&&(!Array.isArray(s.introducedTargets)||new Set(s.introducedTargets).size!==s.introducedTargets.length||s.introducedTargets.some(t=>!release.introductions?.[t])))throw Error('Invalid learning metadata');
 const ids=new Set<string>(),runs=new Set<string>();
 function validateRun(r:Run,archived:boolean){if(!r||typeof r.id!=='string'||!r.id||runs.has(r.id)||typeof r.seed!=='string'||!['first_look','probe_review','practice','check','review'].includes(r.stage)||!Array.isArray(r.plan)||!r.plan.length||r.plan.length>CAP||!integer(r.cursor,0,r.plan.length-1)||!Array.isArray(r.events)||r.events.length>CAP||!integer(r.hint,0,3)||typeof r.feedback!=='boolean'||typeof r.probeComplete!=='boolean'||typeof r.early!=='boolean'||r.draft!==null&&r.draft!=='not_sure'&&!Array.isArray(r.draft)&&!integer(r.draft,0,3))throw Error('Invalid session');runs.add(r.id);
  if(r.sceneId!==undefined||r.sceneTargetIds!==undefined){
   const source=sceneById(r.sceneId);
   if(!source||!r.mix||!Array.isArray(r.sceneTargetIds)||JSON.stringify(r.sceneTargetIds)!==JSON.stringify(sceneTargets(release,source).ids)||
    !r.sceneTargetIds.includes(item(release,r.plan[0]).targetId)||r.events.some((e,i)=>e.mode!=='practice'||e.itemId!==r.plan[i]?.itemId))throw Error('Invalid scene plan');
  }
  if(r.mix!==undefined){
   const m=r.mix;
   if(!m||!release.starterLearning||!['practice','review'].includes(r.stage)||r.journeyId||r.adaptiveBudget||
    ![3,5,8].includes(m.daily)||!integer(m.today,0,1000)||!integer(m.freshCount,0,4)||
    !m.traces||typeof m.traces!=='object'||Array.isArray(m.traces)||Object.keys(m.traces).length>3||
    r.plan.some(p=>item(release,p).bank!=='practice'))throw Error('Invalid practice mix');
   for(const [key,id] of Object.entries(m.traces)){
    const g=guide(id);
    if(!g||String(Number(key))!==key||!integer(Number(key),0,r.plan.length-1)||!item(release,r.plan[Number(key)]).stimulus.includes(g.hanzi))throw Error('Invalid practice character');
   }
  }
  if(r.adaptiveBudget!==undefined&&(!validAdaptiveBudget(r.adaptiveBudget)||r.stage==='check'||r.events.filter(e=>e.mode==='practice').length>r.adaptiveBudget.itemLimit))throw Error('Invalid adaptive practice budget');
  if(r.adaptiveObjective!==undefined&&(!r.adaptiveBudget||!['practice','review'].includes(r.stage)||!validAdaptiveObjective(r.adaptiveObjective,item(release,r.plan[0]))))throw Error('Invalid adaptive objective');
  if(r.adaptiveStop!==undefined&&(r.adaptiveStop!=='practice-budget'||r.stage!=='review'||!r.adaptiveBudget||!practiceBudgetReached(r.events,r.adaptiveBudget)))throw Error('Invalid adaptive stopping reason');
  if(r.focus!==undefined&&!['recognition','sentence','grammar','construction','listening'].includes(r.focus)||r.introductions!==undefined&&(!Array.isArray(r.introductions)||new Set(r.introductions).size!==r.introductions.length||r.introductions.some(t=>!release.introductions?.[t])||!integer(r.introductionCursor,0,r.introductions.length)))throw Error('Invalid introduction plan');
  if(Array.isArray(r.draft)){const q=item(release,r.plan[r.cursor]);if(q.kind!=='construction'||new Set(r.draft).size!==r.draft.length||r.draft.some(t=>!q.tiles?.includes(t)))throw Error('Invalid tile draft');}
  if(archived&&r.stage!=='review'&&!(r.early&&['first_look','check'].includes(r.stage)&&!r.probeComplete&&!r.checkComplete))throw Error('Invalid archived session');
  const planned=new Set<string>();for(const p of r.plan){const q=item(release,p);if(planned.has(q.id)||!Array.isArray(p.options)||p.options.length!==4||new Set(p.options).size!==4||p.options.some((v:unknown)=>!integer(v,0,3)))throw Error('Invalid plan');planned.add(q.id);}
  if(r.probePlan!==undefined){if(!Array.isArray(r.probePlan)||!r.probePlan.length||r.probePlan.length>CAP||r.journeyId||r.stage==='check')throw Error('Invalid frozen probe plan');const frozen=new Set<string>();for(const p of r.probePlan){const q=item(release,p);if(q.bank!=='probe'||frozen.has(q.id)||!Array.isArray(p.options)||p.options.length!==4||new Set(p.options).size!==4||p.options.some((v:unknown)=>!integer(v,0,3)))throw Error('Invalid frozen probe slot');frozen.add(q.id);}
   if(['first_look','probe_review'].includes(r.stage)&&(r.plan.length!==r.probePlan.length||r.plan.some((p,i)=>p.itemId!==r.probePlan![i].itemId||p.itemVersion!==r.probePlan![i].itemVersion||p.options.some((o: number,j: number)=>o!==r.probePlan![i].options[j]))))throw Error('Frozen probe plan changed');
   const observed=r.events.filter(e=>e.mode==='first_look');if(observed.length>r.probePlan.length||observed.some((e,i)=>e.itemId!==r.probePlan![i].itemId||e.itemVersion!==r.probePlan![i].itemVersion))throw Error('Probe responses do not match frozen plan');
  }
  const answered=new Set<string>();for(const e of r.events){
   // Validate event provenance (supports cross-catalog historical events)
   if(!validateEventProvenance(e,release))throw Error('Invalid event provenance');
   const q=release.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion);
   if(!q||q.modality!==e.modality||q.modality==='audio'&&(q.recordingId!==e.recordingId||q.voice!==e.voice)||!e.id||ids.has(e.id)||answered.has(e.itemId)||e.sessionId!==r.id||!validDate(e.occurredAt)||!integer(e.hintLevel,0,3)||!e.firstAttempt||!['correct','incorrect','not_sure','skipped','technical_failure'].includes(e.outcome)||!['practice','first_look','check'].includes(e.mode)||q.bank!==(e.mode==='first_look'?'probe':e.mode)||classifyItem(q,e.response)!==e.outcome||!s.exposures.includes(q.family))throw Error('Invalid answer history');
   ids.add(e.id);answered.add(e.itemId);
  }
  if(r.journeyReason!==undefined&&(!r.journeyId||!['learner-v1','practical-v2'].includes(r.journeyPolicy??'')||!Object.hasOwn(journeyReasonText,r.journeyReason)))throw Error('Invalid journey recommendation');
  if(r.journeyPolicy!==undefined&&(!['learner-v1','practical-v2'].includes(r.journeyPolicy)||!r.journeyId))throw Error('Invalid journey policy');
  if(r.journeyId!==undefined){const j=journeyById(r.journeyId,release);const experienceJourneys=allJourneys(release);if((r.journeyPolicy==='practical-v2')!==experienceJourneys.some(x=>x.id===r.journeyId)||r.journeyPolicy==='practical-v2'&&release.experiencePolicy!=='practical-v2')throw Error('Invalid journey catalog');if(!j||release.learningPolicy!=='context-v2'||!['practice','review'].includes(r.stage)||r.probeComplete||r.checkComplete||r.introductions?.length||r.plan.length>6||r.events.some(e=>e.mode!=='practice')||r.events.length>r.plan.length||r.events.some((e,i)=>e.itemId!==r.plan[i]?.itemId)||r.plan.some((p,i)=>(r.journeyPolicy==='practical-v2'?nextExperienceStep(j,r.events.slice(0,i)):r.journeyPolicy==='learner-v1'?nextIntelligentJourney(j,r.events.slice(0,i),release.items):nextJourney(j,r.events.slice(0,i)))!==p.itemId))throw Error('Invalid saved practical journey');if(r.journeyPolicy==='practical-v2'&&(r.events.some((e,i)=>e.hintLevel<experienceHint(j,e.itemId,r.events.slice(0,i),r.journeyReason))||r.stage==='practice'&&r.hint<experienceHint(j,r.plan[r.cursor].itemId,r.events.slice(0,r.cursor),r.journeyReason)))throw Error('Invalid guided support history');}
  if(r.probeComplete&&!completeFirstLook(r))throw Error('Invalid completed probe');if(r.stage==='probe_review'&&!completeFirstLook(r))throw Error('Incomplete first-look review');if(r.checkComplete&&(r.stage!=='review'||r.events.length!==r.plan.length||r.events.some(e=>e.mode!=='check')))throw Error('Invalid completed check');
  if(['practice','first_look','check'].includes(r.stage)){const q=item(release,r.plan[r.cursor]);if(!introductionPending(r)&&!s.exposures.includes(q.family))throw Error('Missing exposure');const mode=r.stage;const committed=r.events.filter(e=>e.mode===mode);if(committed.length!==r.cursor+(r.feedback?1:0)||committed.some((e,i)=>e.itemId!==r.plan[i]?.itemId)||r.feedback&&mode!=='practice')throw Error('Cursor and history disagree');}
 }
 for(const r of s.history)validateRun(r,true);if(s.run!==null)validateRun(s.run,false);
 validateReconstruction(s,release);
 validateJournal(s);
 return s;
}
async function digest(text:string){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');}
export async function exportBackup(s:Snapshot,r:Release){validateSnapshot(s,r);const payload=JSON.stringify(s);return JSON.stringify({format:'pin-local-backup-v1',sha256:await digest(payload),payload});}
export async function importBackup(text:string,r:Release){if(text.length>10_000_000)throw Error('Backup too large');const e=JSON.parse(text);if(e?.format!=='pin-local-backup-v1'||typeof e.payload!=='string'||e.sha256!==await digest(e.payload))throw Error('Backup integrity check did not pass');return validateSnapshot(JSON.parse(e.payload),r);}

export function hasProgress(s:Snapshot):boolean{
 const j=s.journal,p=s.preferences,o=p?.onboarding;
 return !!(s.run||s.history.length||s.reconstruct?.active||s.reconstruct?.history.length||
  j?.active||j?.visits.length||j?.personal.length||j?.replies?.length||
  p?.contexts?.length||p?.speaking?.length||p?.talk?.length||p?.retrieval?.length||
  p?.rehearsals?.length||p?.placement||p?.hanziFollowUps?.length||
  o?.answer!==undefined||o?.firstAnswer!==undefined||o?.firstExampleAnswer!==undefined||o?.revisitAnswer!==undefined||
  s.exposures.length||s.introducedTargets?.length||s.completedPracticeDates.length||s.lastCheckAt);
}
