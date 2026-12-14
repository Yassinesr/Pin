/** Optional local character encoding experiment. Original schematic stroke guides, not reviewed reference data. */
import {traceCatalog} from './trace-catalog.js';
import {strokeData} from './stroke-data.js';
import {strokeCue,pathPoints,type StrokeCue} from './stroke-guide.js';
import type {Snapshot,Run} from './session.js';
import type {Release} from './content.js';
const legacyGuides=[
 {id:'he',version:'draft-1',hanzi:'他',pinyin:'tā',meaning:'he / him',paths:['M31 13 Q23 33 11 46','M23 32 L23 88','M38 44 L80 31 L77 58 L69 61','M57 17 L57 66','M39 25 L39 76 Q39 86 51 86 L82 86 Q90 85 90 74'],context:'他想喝茶。',translation:'He wants to drink tea.'},
 {id:'she',version:'draft-1',hanzi:'她',pinyin:'tā',meaning:'she / her',paths:['M27 12 L13 49 L37 78','M36 29 Q32 65 10 85','M6 39 L43 35','M48 44 L86 31 L82 58 L74 61','M66 17 L66 66','M49 24 L49 76 Q49 86 61 86 L88 86 Q95 85 95 75'],context:'她想喝水。',translation:'She wants to drink water.'},
 {id:'book',version:'draft-1',hanzi:'书',pinyin:'shū',meaning:'book',paths:['M21 26 L72 26 L68 45','M14 47 L83 47 L78 74 Q76 80 67 74','M48 10 L48 91','M73 13 L83 26'],context:'我的书在家。',translation:'My book is at home.'},
 {id:'listen',version:'draft-1',hanzi:'听',pinyin:'tīng',meaning:'to listen',paths:['M12 29 L12 69','M12 30 L36 30 L34 63','M12 64 L35 64','M84 12 Q66 23 52 25','M52 26 L50 55 Q46 77 37 87','M53 43 L94 43','M75 43 L75 91'],context:'请听我说。',translation:'Please listen to me.'}
] as const;
export interface Guide {id:string;version:string;hanzi:string;pinyin:string;meaning:string;paths:readonly string[];context:string;translation:string;outlines?:readonly string[]}
export const LEGACY_GUIDES:readonly Guide[]=legacyGuides;
import glyphPack from './glyphs.generated.js';
const extras:Guide[]=[];
const known=new Set([...legacyGuides,...traceCatalog].map(g=>g.hanzi).concat('到'));
const glyphs:Record<string,[string,string,string[],[number,number][][]]>=JSON.parse(glyphPack);
for(const [hanzi,[pinyin,definition,outlines,medians]] of Object.entries(glyphs)){
 if(known.has(hanzi))continue;
 const meaning=definition.replace(/[<>&]/g,'').split(';')[0]||'Character practice';
 extras.push({id:'hz-'+hanzi.codePointAt(0),hanzi,version:'font-draft-2',meaning,pinyin,context:hanzi,translation:meaning,outlines,
  paths:medians.map(m=>m.map(([x,y],i)=>(i?'L':'M')+Math.max(0,Math.min(100,x*100/1024))+' '+Math.max(0,Math.min(100,(900-y)*100/1024))).join(' '))});
}
export const COURSE_GUIDES:readonly Guide[]=[...[...legacyGuides,{id:'arrive',hanzi:'到',pinyin:'dào',meaning:'to arrive',context:'我快到了。',translation:'I’m almost there.'},...traceCatalog].map(g=>{
 const data=strokeData[g.hanzi];if(!data||data.strokes.length!==data.medians.length)throw Error('Missing local stroke data');
 const paths=data.medians.map(m=>m.map(([x,y],i)=>(i?'L':'M')+(x*100/1024)+' '+((900-y)*100/1024)).join(' '));
 return {...g,version:'font-draft-2',paths,outlines:data.strokes};
}),...extras];
export const GUIDES=COURSE_GUIDES.slice(0,5);
export type Point=readonly [number,number];
export type Ink=readonly (readonly Point[])[];
export type Phase='observe'|'trace'|'choice'|'recall'|'compare'|'context'|'trace_complete';
export type Reflection='similar'|'practice_more'|'not_sure';
export type Protocol='stroke-step-v1'|'canonical-recall-v2';
export const stepped=(a:{protocol?:Protocol})=>a.protocol==='stroke-step-v1'||a.protocol==='canonical-recall-v2';
export const canonicalRecall=(a:{protocol?:Protocol})=>a.protocol==='canonical-recall-v2';
export type ReconstructionKind='encoding'|'delayed';
export interface Activity {recallRetries?:number;recallRetry?:boolean;protocol?:Protocol;kind?:ReconstructionKind;guidedHints?:number;assistedSteps?:number;cue?:StrokeCue|null;id:string;guideId:string;guideVersion:string;startedAt:string;parentRunId:string|null;parentEventId:string|null;phase:Phase;traces:number;ink:Ink;recall:Ink|null;reflection:Reflection|null}
export interface ReconstructionEvent {recallRetries?:number;recallMatched?:number|null;protocol?:Protocol;kind?:ReconstructionKind;guidedHints?:number;assistedSteps?:number;id:string;guideId:string;guideVersion:string;startedAt:string;endedAt:string;parentRunId:string|null;parentEventId:string|null;traces:number;recallSubmitted:boolean;reflection:Reflection|null;contextSeen:boolean;status:'completed'|'ended'}
export interface Reconstruction {active:Activity|null;history:readonly ReconstructionEvent[]}
export const RECONSTRUCT_MAX_STROKES=32,RECONSTRUCT_MAX_POINTS=160,RECONSTRUCT_MAX_HISTORY=2000;
export const reconstruction=(s:Snapshot):Reconstruction=>s.reconstruct??{active:null,history:[]};
export const guide=(id:string,version?:string)=>[...COURSE_GUIDES,...LEGACY_GUIDES].find(g=>g.id===id&&(!version||g.version===version));
const validDate=(x:unknown):x is string=>typeof x==='string'&&Number.isFinite(Date.parse(x));
const text=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=200;
const ensure=(ok:unknown,msg:string)=>{if(!ok)throw Error(msg)};
const validInk=(ink:unknown):ink is Ink=>Array.isArray(ink)&&ink.length<=RECONSTRUCT_MAX_STROKES&&ink.every(stroke=>Array.isArray(stroke)&&stroke.length>0&&stroke.length<=RECONSTRUCT_MAX_POINTS&&stroke.every(p=>Array.isArray(p)&&p.length===2&&p.every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=100)));
const reflect=(x:unknown):x is Reflection=>['similar','practice_more','not_sure'].includes(x as string);
const cues=['order','direction','start','length','shape','manual'],MAX_COUNTER=10000;
const bounded=(x:unknown)=>typeof x==='number'&&Number.isInteger(x)&&x>=0&&x<=MAX_COUNTER;
const isDelayed=(a:Activity|ReconstructionEvent)=>a.kind==='delayed';
const fullyReconstructed=(e:ReconstructionEvent)=>!canonicalRecall(e)||e.recallMatched===guide(e.guideId,e.guideVersion)?.paths.length;
export function delayedReviews(s:Snapshot,at:string){
 if(!validDate(at)||s.run||reconstruction(s).active)return [];
 return COURSE_GUIDES.flatMap(g=>{
  const history=reconstruction(s).history.filter(e=>e.guideId===g.id&&e.status==='completed'&&e.recallSubmitted&&e.reflection!==null);
  const last=history.at(-1);if(!last)return [];
  let count=0;for(const e of history)count=e.reflection==='similar'&&fullyReconstructed(e)&&e.kind==='delayed'?count+1:0;
  const days=last.reflection==='similar'&&fullyReconstructed(last)?[1,3,7,14][Math.min(count,3)]:1;
  const due=Date.parse(last.endedAt)+days*86400000;return due<=Date.parse(at)?[{guide:g,dueAt:new Date(due).toISOString()}]:[];
 }).sort((a,b)=>a.dueAt.localeCompare(b.dueAt)||a.guide.id.localeCompare(b.guide.id));
}
function validOrigin(a:Pick<Activity,'parentRunId'|'parentEventId'|'guideId'>,s:Snapshot,r:Release,active:boolean){
 if(a.parentRunId===null)return a.parentEventId===null&&(!active||!s.run);
 const run=(active?[s.run]:[s.run,...s.history]).find(x=>x?.id===a.parentRunId);
 const e=run?.events.find(e=>e.id===a.parentEventId);
 const q=e&&r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion);
 if(run?.mix&&e&&q&&e.mode==='practice'&&run.mix.traces[run.plan.findIndex(p=>p.itemId===q.id)]===a.guideId)
  return q.modality==='written'&&q.stimulus.includes(guide(a.guideId)?.hanzi??'!')&&(!active||run.stage==='practice'&&run.feedback&&run.events.at(-1)?.id===e.id);
 return !!run&&!!e&&e.mode==='practice'&&e.firstAttempt&&e.hintLevel===0&&['incorrect','not_sure'].includes(e.outcome)&&q?.kind==='recognition'&&q.modality==='written'&&q.targetId===a.guideId&&(!active||run.stage==='practice'&&run.feedback&&run.events.at(-1)?.id===e.id);
}
export function offerGuide(s:Snapshot,r:Release,minimumMisses=1){
 const run=s.run,e=run?.events.at(-1),q=e&&r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion);
 if(run?.mix||!run||run.stage!=='practice'||!run.feedback||!e||!q||!guide(q.targetId)||reconstruction(s).active||reconstruction(s).history.length>=RECONSTRUCT_MAX_HISTORY||reconstruction(s).history.some(x=>x.parentRunId===run.id))return undefined;
 const misses=[...s.history,run].flatMap(activity=>activity.events).filter(event=>
  event.targetId===q.targetId&&event.mode==='practice'&&event.modality==='written'&&event.firstAttempt&&event.hintLevel===0&&['incorrect','not_sure'].includes(event.outcome));
 if(misses.length<minimumMisses)return undefined;
 return validOrigin({parentRunId:run.id,parentEventId:e.id,guideId:q.targetId},s,r,true)?guide(q.targetId):undefined;
}
export function startReconstruction(s:Snapshot,r:Release,id:string,guideId:string,at:string,kind:ReconstructionKind='encoding'):Snapshot{
 const state=reconstruction(s),g=guide(guideId);
 ensure(r.status==='draft'&&(r.id==='local-draft-3'||r.id==='local-context-v2-draft-1'||r.starterLearning)&&s.catalogId===r.id&&g&&(r.targets.some(t=>t.id===guideId)||r.starterLearning&&COURSE_GUIDES.some(x=>x.id===guideId))&&text(id)&&validDate(at)&&!state.active&&state.history.length<RECONSTRUCT_MAX_HISTORY&&!state.history.some(e=>e.id===id),'Unavailable character practice');
 const offered=offerGuide(s,r);ensure(!s.run||offered?.id===guideId||s.run.mix&&validOrigin({parentRunId:s.run.id,parentEventId:s.run.events.at(-1)?.id??null,guideId},s,r,true),'Finish or resume the current activity first');
 ensure(kind==='encoding'||kind==='delayed'&&!s.run&&delayedReviews(s,at).some(x=>x.guide.id===guideId),'Character revisit is not available');
 return {...s,reconstruct:{...state,active:{id,guideId,guideVersion:g!.version,startedAt:at,parentRunId:s.run?.id??null,parentEventId:s.run?.events.at(-1)?.id??null,protocol:'canonical-recall-v2',kind,guidedHints:0,assistedSteps:0,cue:null,recallRetries:0,recallRetry:false,phase:kind==='delayed'?'recall':'observe',traces:0,ink:[],recall:null,reflection:null}}};
}
function update(s:Snapshot,fn:(a:Activity)=>Activity):Snapshot{const state=reconstruction(s);if(!state.active)throw Error('No character practice');return {...s,reconstruct:{...state,active:fn(state.active)}}}
function fillGuided(a:Activity,assisted=false):Activity{
 const g=guide(a.guideId,a.guideVersion)!;ensure(a.phase==='trace'&&a.ink.length<g.paths.length,'Guided stroke unavailable');
 // Snap to the exact reference geometry. No learner ink is kept for guided tracing.
 const ink=[...a.ink,pathPoints(g.paths[a.ink.length])],next={...a,ink,cue:null,assistedSteps:Math.min(MAX_COUNTER,(a.assistedSteps??0)+(assisted?1:0))};
 return ink.length===g.paths.length?{...next,traces:a.traces+1,phase:'trace_complete'}:next;
}
export function addStroke(s:Snapshot,stroke:readonly Point[]):Snapshot{return update(s,a=>{
 ensure(['trace','recall'].includes(a.phase)&&validInk([stroke])&&a.ink.length<RECONSTRUCT_MAX_STROKES,'Invalid ink');
 if(a.phase==='recall'&&canonicalRecall(a)){
  const g=guide(a.guideId,a.guideVersion)!;ensure(a.ink.length<g.paths.length,'Character is complete');
  // Match exactly the next stroke, but do not expose its location, shape or order cue.
  if(strokeCue(stroke,g.paths,a.ink.length,'recall')!=='accepted')return {...a,recallRetry:true,recallRetries:Math.min(MAX_COUNTER,(a.recallRetries??0)+1)};
  return {...a,ink:[...a.ink,pathPoints(g.paths[a.ink.length])],recallRetry:false};
 }
 if(a.phase==='trace'&&stepped(a)){
  const result=strokeCue(stroke,guide(a.guideId,a.guideVersion)!.paths,a.ink.length);
  if(result!=='accepted')return {...a,cue:result,guidedHints:Math.min(MAX_COUNTER,(a.guidedHints??0)+1)};
  return fillGuided(a);
 }
 return {...a,ink:[...a.ink,stroke.map(p=>[p[0],p[1]] as Point)]};
})}
export function showStrokeHint(s:Snapshot):Snapshot{return update(s,a=>{ensure(a.phase==='trace'&&stepped(a),'Hints are only available during guided tracing');return {...a,cue:'manual',guidedHints:Math.min(MAX_COUNTER,(a.guidedHints??0)+1)}})}
export function demonstrateStroke(s:Snapshot):Snapshot{return update(s,a=>{ensure(a.phase==='trace'&&stepped(a),'Guide is only available during tracing');return fillGuided(a,true)})}
export function editInk(s:Snapshot,clear=false):Snapshot{return update(s,a=>{ensure(['trace','recall'].includes(a.phase),'Drawing unavailable');ensure(!(a.phase==='trace'&&a.protocol),'Guided strokes fill automatically');return {...a,ink:clear?[]:a.ink.slice(0,-1),...(canonicalRecall(a)?{recallRetry:false}:{})}})}
export function advanceReconstruction(s:Snapshot):Snapshot{return update(s,a=>{
 if(a.phase==='observe')return {...a,phase:'trace'};
 if(a.phase==='trace_complete'){ensure(stepped(a),'Invalid completed trace');return {...a,ink:[],cue:null,phase:a.traces===1?'trace':'recall'};}
 if(a.phase==='trace'){ensure(!a.protocol,'Guided strokes advance automatically');ensure(a.ink.length>0&&a.traces<3,'Draw before continuing');const traces=a.traces+1;return {...a,traces,ink:[],phase:traces===1?'trace':traces===2?'choice':'recall'};}
 if(a.phase==='choice')return {...a,phase:'recall'};
 if(a.phase==='recall'){ensure(canonicalRecall(a)||a.ink.length>0,'Draw before comparing');return {...a,phase:'compare',recall:a.ink,ink:[],...(canonicalRecall(a)?{recallRetry:false}:{})};}
 throw Error('Choose a comparison response');
})}
export function extraTrace(s:Snapshot):Snapshot{return update(s,a=>{ensure((a.phase==='choice'||a.phase==='trace_complete')&&a.traces===2,'Optional trace unavailable');return {...a,phase:'trace',ink:[],...(a.protocol?{cue:null}:{})}})}
export function compareReconstruction(s:Snapshot,reflection:Reflection):Snapshot{return update(s,a=>{ensure(a.phase==='compare'&&reflect(reflection),'Compare after drawing');return {...a,reflection,phase:'context'}})}
export function endReconstruction(s:Snapshot,at:string,completed=false):Snapshot{
 const state=reconstruction(s),a=state.active;ensure(a&&validDate(at)&&Date.parse(at)>=Date.parse(a.startedAt),'Invalid character activity end');if(!a)throw Error('No character activity');ensure(!completed||a.phase==='context','Context not reached');
 const event:ReconstructionEvent={...(canonicalRecall(a)?{recallRetries:a.recallRetries,recallMatched:a.recall===null?null:a.recall.length}:{}),...(a.protocol?{protocol:a.protocol,kind:a.kind,guidedHints:a.guidedHints,assistedSteps:a.assistedSteps}:{}),id:a.id,guideId:a.guideId,guideVersion:a.guideVersion,startedAt:a.startedAt,endedAt:at,parentRunId:a.parentRunId,parentEventId:a.parentEventId,traces:a.traces,recallSubmitted:a.recall!==null,reflection:a.reflection,contextSeen:a.phase==='context',status:completed?'completed':'ended'};
 return {...s,reconstruct:{active:null,history:[...state.history,event]}};
}
/** Validate the optional snapshot extension on load and backup import. No lexical evidence is created. */
export function validateReconstruction(s:Snapshot,r:Release):void{
 if(s.reconstruct===undefined)return;
 const v=s.reconstruct;ensure(v&&Array.isArray(v.history)&&v.history.length<=RECONSTRUCT_MAX_HISTORY&&(v.active===null||typeof v.active==='object'),'Invalid character history');
 const ids=new Set<string>(),parents=new Set<string>();
 const common=(a:Activity|ReconstructionEvent,active:boolean)=>{
  const g=guide(a?.guideId,a?.guideVersion);ensure(a&&text(a.id)&&!ids.has(a.id)&&g?.version===a.guideVersion&&validDate(a.startedAt)&&Number.isInteger(a.traces)&&a.traces>=0&&a.traces<=3&&(a.reflection===null||reflect(a.reflection))&&validOrigin(a,s,r,active),'Invalid character activity');
  ensure(a.protocol===undefined?a.kind===undefined&&a.guidedHints===undefined&&a.assistedSteps===undefined:stepped(a)&&['encoding','delayed'].includes(a.kind as string)&&bounded(a.guidedHints)&&bounded(a.assistedSteps)&&(!isDelayed(a)||a.traces===0&&a.parentRunId===null&&a.guidedHints===0&&a.assistedSteps===0),'Invalid character protocol');
  ensure(canonicalRecall(a)?bounded(a.recallRetries):a.recallRetries===undefined,'Invalid recall retry count');
  ensure(a.parentRunId===null||!parents.has(a.parentRunId+'|'+a.parentEventId),'Repeated character invitation');ids.add(a.id);if(a.parentRunId!==null)parents.add(a.parentRunId+'|'+a.parentEventId);
 };
 for(const e of v.history){common(e,false);ensure(validDate(e.endedAt)&&Date.parse(e.endedAt)>=Date.parse(e.startedAt)&&['completed','ended'].includes(e.status)&&typeof e.recallSubmitted==='boolean'&&typeof e.contextSeen==='boolean'&&(!e.recallSubmitted||isDelayed(e)||e.traces>=2)&&(!e.reflection||e.recallSubmitted)&&e.contextSeen===(e.reflection!==null)&& (e.status!=='completed'||e.contextSeen),'Invalid character observation');ensure(canonicalRecall(e)?(e.recallSubmitted?Number.isInteger(e.recallMatched)&&e.recallMatched!==null&&e.recallMatched!>=0&&e.recallMatched!<=guide(e.guideId,e.guideVersion)!.paths.length:e.recallMatched===null):e.recallMatched===undefined,'Invalid submitted reconstruction');}
 if(v.active!==null){const a=v.active;common(a,true);ensure(['observe','trace','choice','trace_complete','recall','compare','context'].includes(a.phase)&&validInk(a.ink)&&(a.recall===null||validInk(a.recall)&&(canonicalRecall(a)||a.recall.length>0)),'Invalid character ink');
  ensure(isDelayed(a)?['recall','compare','context'].includes(a.phase)&&a.traces===0:a.phase==='observe'?a.traces===0:a.phase==='trace'?a.traces<=2:a.phase==='choice'?!a.protocol&&a.traces===2:a.phase==='trace_complete'?!!a.protocol&&a.traces>=1:a.traces>=2,'Invalid character stage');
  if(a.protocol){ensure(a.cue===null||a.phase==='trace'&&cues.includes(a.cue as string),'Invalid guided cue');if(a.phase==='trace'||a.phase==='trace_complete'){const paths=guide(a.guideId,a.guideVersion)!.paths;ensure((a.phase==='trace'?a.ink.length<paths.length:a.ink.length===paths.length)&&a.ink.every((stroke,i)=>JSON.stringify(stroke)===JSON.stringify(pathPoints(paths[i]))),'Invalid saved canonical ink');}}
  if(canonicalRecall(a)){
   const paths=guide(a.guideId,a.guideVersion)!.paths;
   const canonical=(ink:Ink)=>ink.length<=paths.length&&ink.every((stroke,i)=>JSON.stringify(stroke)===JSON.stringify(pathPoints(paths[i])));
   ensure(typeof a.recallRetry==='boolean'&&(!a.recallRetry||a.phase==='recall'&&a.ink.length<paths.length&&(a.recallRetries??0)>0),'Invalid recall feedback');
   ensure(a.phase!=='recall'||canonical(a.ink),'Invalid saved recall fill');
   ensure(a.recall===null||canonical(a.recall),'Invalid submitted recall fill');
   ensure(['recall','compare','context'].includes(a.phase)||(a.recallRetries===0&&!a.recallRetry),'Recall feedback before recall');
  }else ensure(a.recallRetry===undefined,'Unexpected recall feedback');
  ensure(['trace','trace_complete','recall'].includes(a.phase)||a.ink.length===0,'Ink outside drawing');ensure((a.phase==='compare'||a.phase==='context')===(a.recall!==null)&&(a.phase==='context')===(a.reflection!==null),'Invalid recall state');
 }
}
