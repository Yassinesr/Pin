/** Optional local character encoding experiment. Original schematic stroke guides, not reviewed reference data. */
import type {Snapshot,Run} from './session.js';
import type {Release} from './content.js';
export const GUIDES=[
 {id:'he',version:'draft-1',hanzi:'他',pinyin:'tā',meaning:'he / him',paths:['M31 13 Q23 33 11 46','M23 32 L23 88','M38 44 L80 31 L77 58 L69 61','M57 17 L57 66','M39 25 L39 76 Q39 86 51 86 L82 86 Q90 85 90 74'],context:'他想喝茶。',translation:'He wants to drink tea.'},
 {id:'she',version:'draft-1',hanzi:'她',pinyin:'tā',meaning:'she / her',paths:['M27 12 L13 49 L37 78','M36 29 Q32 65 10 85','M6 39 L43 35','M48 44 L86 31 L82 58 L74 61','M66 17 L66 66','M49 24 L49 76 Q49 86 61 86 L88 86 Q95 85 95 75'],context:'她想喝水。',translation:'She wants to drink water.'},
 {id:'book',version:'draft-1',hanzi:'书',pinyin:'shū',meaning:'book',paths:['M21 26 L72 26 L68 45','M14 47 L83 47 L78 74 Q76 80 67 74','M48 10 L48 91','M73 13 L83 26'],context:'我的书在家。',translation:'My book is at home.'},
 {id:'listen',version:'draft-1',hanzi:'听',pinyin:'tīng',meaning:'to listen',paths:['M12 29 L12 69','M12 30 L36 30 L34 63','M12 64 L35 64','M84 12 Q66 23 52 25','M52 26 L50 55 Q46 77 37 87','M53 43 L94 43','M75 43 L75 91'],context:'请听我说。',translation:'Please listen to me.'}
] as const;
export type Point=readonly [number,number];
export type Ink=readonly (readonly Point[])[];
export type Phase='observe'|'trace'|'choice'|'recall'|'compare'|'context';
export type Reflection='similar'|'practice_more'|'not_sure';
export interface Activity {id:string;guideId:string;guideVersion:string;startedAt:string;parentRunId:string|null;parentEventId:string|null;phase:Phase;traces:number;ink:Ink;recall:Ink|null;reflection:Reflection|null}
export interface ReconstructionEvent {id:string;guideId:string;guideVersion:string;startedAt:string;endedAt:string;parentRunId:string|null;parentEventId:string|null;traces:number;recallSubmitted:boolean;reflection:Reflection|null;contextSeen:boolean;status:'completed'|'ended'}
export interface Reconstruction {active:Activity|null;history:readonly ReconstructionEvent[]}
export const RECONSTRUCT_MAX_STROKES=24,RECONSTRUCT_MAX_POINTS=160,RECONSTRUCT_MAX_HISTORY=2000;
export const reconstruction=(s:Snapshot):Reconstruction=>s.reconstruct??{active:null,history:[]};
export const guide=(id:string)=>GUIDES.find(g=>g.id===id);
const validDate=(x:unknown):x is string=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const text=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=200;
const ensure=(ok:unknown,msg:string)=>{if(!ok)throw Error(msg)};
const validInk=(ink:unknown):ink is Ink=>Array.isArray(ink)&&ink.length<=RECONSTRUCT_MAX_STROKES&&ink.every(stroke=>Array.isArray(stroke)&&stroke.length>0&&stroke.length<=RECONSTRUCT_MAX_POINTS&&stroke.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100)));
const reflect=(x:unknown):x is Reflection=>['similar','practice_more','not_sure'].includes(x as string);
function validOrigin(a:Pick<Activity,'parentRunId'|'parentEventId'|'guideId'>,s:Snapshot,r:Release,active:boolean){
 if(a.parentRunId===null)return a.parentEventId===null&&(!active||!s.run);
 const run=(active?[s.run]:[s.run,...s.history]).find(x=>x?.id===a.parentRunId);
 const e=run?.events.find(e=>e.id===a.parentEventId);
 const q=e&&r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion);
 return !!run&&!!e&&e.mode==='practice'&&e.firstAttempt&&e.hintLevel===0&&['incorrect','not_sure'].includes(e.outcome)&&q?.kind==='recognition'&&q.modality==='written'&&q.targetId===a.guideId&&(!active||run.stage==='practice'&&run.feedback&&run.events.at(-1)?.id===e.id);
}
export function offerGuide(s:Snapshot,r:Release){
 const run=s.run,e=run?.events.at(-1),q=e&&r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion);
 if(!run||run.stage!=='practice'||!run.feedback||!e||!q||!guide(q.targetId)||reconstruction(s).active||reconstruction(s).history.length>=RECONSTRUCT_MAX_HISTORY||reconstruction(s).history.some(x=>x.parentRunId===run.id))return undefined;
 return validOrigin({parentRunId:run.id,parentEventId:e.id,guideId:q.targetId},s,r,true)?guide(q.targetId):undefined;
}
export function startReconstruction(s:Snapshot,r:Release,id:string,guideId:string,at:string):Snapshot{
 const state=reconstruction(s),g=guide(guideId);
 ensure(r.status==='draft'&&r.id==='local-draft-3'&&s.releaseId===r.id&&g&&r.targets.some(t=>t.id===guideId)&&text(id)&&validDate(at)&&!state.active&&state.history.length<RECONSTRUCT_MAX_HISTORY&&!state.history.some(e=>e.id===id),'Unavailable character practice');
 const offered=offerGuide(s,r);ensure(!s.run||offered?.id===guideId,'Finish or resume the current activity first');
 return {...s,reconstruct:{...state,active:{id,guideId,guideVersion:g!.version,startedAt:at,parentRunId:s.run?.id??null,parentEventId:s.run?.events.at(-1)?.id??null,phase:'observe',traces:0,ink:[],recall:null,reflection:null}}};
}
function update(s:Snapshot,fn:(a:Activity)=>Activity):Snapshot{const state=reconstruction(s);if(!state.active)throw Error('No character practice');return {...s,reconstruct:{...state,active:fn(state.active)}}}
export function addStroke(s:Snapshot,stroke:readonly Point[]):Snapshot{return update(s,a=>{ensure(['trace','recall'].includes(a.phase)&&validInk([stroke])&&a.ink.length<RECONSTRUCT_MAX_STROKES,'Invalid ink');return {...a,ink:[...a.ink,stroke.map(p=>[p[0],p[1]] as Point)]}})}
export function editInk(s:Snapshot,clear=false):Snapshot{return update(s,a=>{ensure(['trace','recall'].includes(a.phase),'Drawing unavailable');return {...a,ink:clear?[]:a.ink.slice(0,-1)}})}
export function advanceReconstruction(s:Snapshot):Snapshot{return update(s,a=>{
 if(a.phase==='observe')return {...a,phase:'trace'};
 if(a.phase==='trace'){ensure(a.ink.length>0&&a.traces<3,'Draw before continuing');const traces=a.traces+1;return {...a,traces,ink:[],phase:traces===1?'trace':traces===2?'choice':'recall'};}
 if(a.phase==='choice')return {...a,phase:'recall'};
 if(a.phase==='recall'){ensure(a.ink.length>0,'Draw before comparing');return {...a,phase:'compare',recall:a.ink,ink:[]};}
 throw Error('Choose a comparison response');
})}
export function extraTrace(s:Snapshot):Snapshot{return update(s,a=>{ensure(a.phase==='choice'&&a.traces===2,'Optional trace unavailable');return {...a,phase:'trace'}})}
export function compareReconstruction(s:Snapshot,reflection:Reflection):Snapshot{return update(s,a=>{ensure(a.phase==='compare'&&reflect(reflection),'Compare after drawing');return {...a,reflection,phase:'context'}})}
export function endReconstruction(s:Snapshot,at:string,completed=false):Snapshot{
 const state=reconstruction(s),a=state.active;ensure(a&&validDate(at)&&Date.parse(at)>=Date.parse(a.startedAt),'Invalid character activity end');if(!a)throw Error('No character activity');ensure(!completed||a.phase==='context','Context not reached');
 const event:ReconstructionEvent={id:a.id,guideId:a.guideId,guideVersion:a.guideVersion,startedAt:a.startedAt,endedAt:at,parentRunId:a.parentRunId,parentEventId:a.parentEventId,traces:a.traces,recallSubmitted:a.recall!==null,reflection:a.reflection,contextSeen:a.phase==='context',status:completed?'completed':'ended'};
 return {...s,reconstruct:{active:null,history:[...state.history,event]}};
}
/** Validate the optional snapshot extension on load and backup import. No lexical evidence is created. */
export function validateReconstruction(s:Snapshot,r:Release):void{
 if(s.reconstruct===undefined)return;
 const v=s.reconstruct;ensure(v&&Array.isArray(v.history)&&v.history.length<=RECONSTRUCT_MAX_HISTORY&&(v.active===null||typeof v.active==='object'),'Invalid character history');
 const ids=new Set<string>(),parents=new Set<string>();
 const common=(a:Activity|ReconstructionEvent,active:boolean)=>{
  const g=guide(a?.guideId);ensure(a&&text(a.id)&&!ids.has(a.id)&&g?.version===a.guideVersion&&validDate(a.startedAt)&&Number.isInteger(a.traces)&&a.traces>=0&&a.traces<=3&&(a.reflection===null||reflect(a.reflection))&&validOrigin(a,s,r,active),'Invalid character activity');
  ensure(a.parentRunId===null||!parents.has(a.parentRunId),'Repeated character invitation');ids.add(a.id);if(a.parentRunId!==null)parents.add(a.parentRunId);
 };
 for(const e of v.history){common(e,false);ensure(validDate(e.endedAt)&&Date.parse(e.endedAt)>=Date.parse(e.startedAt)&&['completed','ended'].includes(e.status)&&typeof e.recallSubmitted==='boolean'&&typeof e.contextSeen==='boolean'&&(!e.recallSubmitted||e.traces>=2)&&(!e.reflection||e.recallSubmitted)&&e.contextSeen===(e.reflection!==null)&& (e.status!=='completed'||e.contextSeen),'Invalid character observation');}
 if(v.active!==null){const a=v.active;common(a,true);ensure(['observe','trace','choice','recall','compare','context'].includes(a.phase)&&validInk(a.ink)&&(a.recall===null||validInk(a.recall)&&a.recall.length>0),'Invalid character ink');
  ensure(a.phase==='observe'?a.traces===0:a.phase==='trace'?a.traces<=2:a.phase==='choice'?a.traces===2:a.traces>=2,'Invalid character stage');
  ensure(['trace','recall'].includes(a.phase)||a.ink.length===0,'Ink outside drawing');ensure((a.phase==='compare'||a.phase==='context')===(a.recall!==null)&&(a.phase==='context')===(a.reflection!==null),'Invalid recall state');
 }
}
