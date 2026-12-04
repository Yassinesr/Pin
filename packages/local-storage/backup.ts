import {classify} from '../learning-engine/index.js';
import type {Release} from '../learning-engine/content.js';
import {CAP,item,type Snapshot,type Run} from '../learning-engine/session.js';
const validDate=(v:unknown)=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const integer=(v:unknown,lo:number,hi:number)=>typeof v==='number'&&Number.isInteger(v)&&v>=lo&&v<=hi;
/** Defensive local backup validation. Integrity is not authenticity or proof of learner behavior. */
export function validateSnapshot(raw:unknown,release:Release):Snapshot{
 const s=raw as Snapshot;if(!s||s.schema!==1||s.releaseId!==release.id||!integer(s.revision,0,Number.MAX_SAFE_INTEGER)||!Array.isArray(s.history)||!Array.isArray(s.exposures)||!Array.isArray(s.completedPracticeDates)||!(s.lastCheckAt===null||validDate(s.lastCheckAt)))throw Error('Unsupported saved data');
 const families=new Set(release.items.map(q=>q.family));if(s.exposures.some(f=>!families.has(f))||new Set(s.exposures).size!==s.exposures.length||s.completedPracticeDates.some(x=>!validDate(x)))throw Error('Invalid saved history');
 if(s.preferences){const p=s.preferences;if(!['light','dark'].includes(p.theme)||typeof p.asked!=='boolean'||p.weeklyPlan!==null&&!integer(p.weeklyPlan,3,7)||p.summaryWeek!==null&&!/^\d{4}-\d{2}-\d{2}$/.test(p.summaryWeek))throw Error('Invalid preferences');}
 const ids=new Set<string>(),runs=new Set<string>();
 function validateRun(r:Run,archived:boolean){if(!r||typeof r.id!=='string'||!r.id||runs.has(r.id)||typeof r.seed!=='string'||!['first_look','probe_review','practice','check','review'].includes(r.stage)||!Array.isArray(r.plan)||!r.plan.length||r.plan.length>CAP||!integer(r.cursor,0,r.plan.length-1)||!Array.isArray(r.events)||r.events.length>CAP||!integer(r.hint,0,3)||typeof r.feedback!=='boolean'||typeof r.probeComplete!=='boolean'||typeof r.early!=='boolean'||r.draft!==null&&r.draft!=='not_sure'&&!integer(r.draft,0,3))throw Error('Invalid session');runs.add(r.id);
  if(archived&&r.stage!=='review'&&!(r.early&&['first_look','check'].includes(r.stage)&&!r.probeComplete&&!r.checkComplete))throw Error('Invalid archived session');
  const planned=new Set<string>();for(const p of r.plan){const q=item(release,p);if(planned.has(q.id)||!Array.isArray(p.options)||p.options.length!==4||new Set(p.options).size!==4||p.options.some((v:unknown)=>!integer(v,0,3)))throw Error('Invalid plan');planned.add(q.id);}
  const answered=new Set<string>();for(const e of r.events){const q=release.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion);if(!q||!e.id||ids.has(e.id)||answered.has(e.itemId)||e.sessionId!==r.id||e.releaseId!==release.id||e.targetId!==q.targetId||e.familyId!==q.family||e.modality!==q.modality||!validDate(e.occurredAt)||!integer(e.hintLevel,0,3)||!e.firstAttempt||!['correct','incorrect','not_sure','skipped','technical_failure'].includes(e.outcome)||!['practice','first_look','check'].includes(e.mode)||q.bank!==(e.mode==='first_look'?'probe':e.mode)||classify(e.response,q.answer)!==e.outcome||!s.exposures.includes(q.family))throw Error('Invalid answer history');if(q.modality==='audio'&&(e.recordingId!==q.recordingId||e.voice!==q.voice))throw Error('Invalid audio history');ids.add(e.id);answered.add(e.itemId);}
  if(r.probeComplete&&!r.events.some(e=>e.mode==='first_look'))throw Error('Invalid completed probe');if(r.checkComplete&&(r.stage!=='review'||r.events.length!==r.plan.length||r.events.some(e=>e.mode!=='check')))throw Error('Invalid completed check');
  if(['practice','first_look','check'].includes(r.stage)){const q=item(release,r.plan[r.cursor]);if(!s.exposures.includes(q.family))throw Error('Missing exposure');const mode=r.stage;const committed=r.events.filter(e=>e.mode===mode);if(committed.length!==r.cursor+(r.feedback?1:0)||committed.some((e,i)=>e.itemId!==r.plan[i]?.itemId)||r.feedback&&mode!=='practice')throw Error('Cursor and history disagree');}
 }
 for(const r of s.history)validateRun(r,true);if(s.run!==null)validateRun(s.run,false);
 return s;
}
async function digest(text:string){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');}
export async function exportBackup(s:Snapshot,r:Release){validateSnapshot(s,r);const payload=JSON.stringify(s);return JSON.stringify({format:'pin-local-backup-v1',sha256:await digest(payload),payload});}
export async function importBackup(text:string,r:Release){if(text.length>10_000_000)throw Error('Backup too large');const e=JSON.parse(text);if(e?.format!=='pin-local-backup-v1'||typeof e.payload!=='string'||e.sha256!==await digest(e.payload))throw Error('Backup integrity check did not pass');return validateSnapshot(JSON.parse(e.payload),r);}
