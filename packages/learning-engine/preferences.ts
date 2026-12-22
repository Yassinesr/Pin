import {validStudyMinutes} from './adaptive-policy.js';
import type {FollowUpCharacter,OnboardingProgress} from './onboarding.js';
import type {Snapshot} from './session.js';
export interface Preferences {topics?:string[];retrieval?:readonly import("./transfer.js").Retrieval[];talk?:readonly import("./dialogue.js").Talk[];contexts?:readonly import("./contexts.js").Mark[];placement?:{at:string;base:number;skills:Record<string,number>};sound?:import("./speaking.js").Sound;speaking?:readonly import("./speaking.js").Attempt[];rehearsals?:readonly import('./rehearsal.js').Mark[];pinyin?:boolean;onboarding?:OnboardingProgress;hanziFollowUps?:readonly FollowUpCharacter[];studyMinutes?:number|null;sceneId?:string;goals?:('listen'|'reply'|'write'|'life')[];theme:'light'|'dark';weeklyPlan:number|null;asked:boolean;summaryWeek:string|null;checkDeferredOn?:string;planCue?:string|null}
export const defaults:Preferences={theme:'light',weeklyPlan:null,asked:false,summaryWeek:null};
export const prefs=(s:Snapshot):Preferences=>s.preferences??defaults;
export function changePreferences(s:Snapshot,patch:Partial<Preferences>):Snapshot{const p={...prefs(s),...patch};if(p.weeklyPlan!==null&&(!Number.isInteger(p.weeklyPlan)||p.weeklyPlan<3||p.weeklyPlan>7))throw Error('Choose 3–7 days');if(p.studyMinutes!==undefined&&!validStudyMinutes(p.studyMinutes))throw Error('Choose 1–30 minutes or adaptive pacing');if(p.planCue!==undefined&&!validPlanCue(p.planCue))throw Error('Keep the practice cue under 60 characters');return {...s,preferences:p};}
export function localDate(d:Date){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export function monday(at:Date){const d=new Date(at);d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return d;}
export function practiceDays(s:Snapshot,start:Date,end:Date):number{return practiceDates(s,start,end).size;}
/** Local dates (YYYY-MM-DD) with at least one first-attempt practice answer in [start,end). */
export function practiceDates(s:Snapshot,start:Date,end:Date):Set<string>{const dates=new Set<string>();for(const r of [...s.history,...(s.run?[s.run]:[])])for(const e of r.events){const d=new Date(e.occurredAt);if(e.mode==='practice'&&e.firstAttempt&&e.outcome!=='skipped'&&e.outcome!=='technical_failure'&&d>=start&&d<end)dates.add(localDate(d));}return dates;}
export function weekly(s:Snapshot,at:Date){const start=monday(at),end=new Date(start);end.setDate(end.getDate()+7);const prev=new Date(start);prev.setDate(prev.getDate()-7);const p=prefs(s),week=localDate(start),last=practiceDays(s,prev,start);return {week,days:practiceDays(s,start,end),previous: p.weeklyPlan!==null&&p.summaryWeek!==week&&last>=p.weeklyPlan?last:null};}

/** An optional invitation may be dismissed for the rest of the local day. No learning events. */
export function deferCheck(s:Snapshot,at:Date):Snapshot{return changePreferences(s,{checkDeferredOn:localDate(at)});}
export function checkInvitationAllowed(s:Snapshot,at:Date):boolean{return prefs(s).checkDeferredOn!==localDate(at);}

/** Optional when/where cue for the weekly plan (implementation intention; learning audit C6). Stored only on this device. */
export function validPlanCue(x:unknown):boolean{return x===null||typeof x==='string'&&x.trim()===x&&x.length>=1&&x.length<=60&&!/[\u0000-\u001f]/.test(x);}
