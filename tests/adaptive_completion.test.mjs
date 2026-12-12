import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {adaptiveCompleteRelease as r} from '../build/packages/learning-engine/adaptive-complete-release.js';
import {corpusInformedRelease as old} from '../build/packages/learning-engine/corpus-informed-release.js';
import {adaptiveStarterBank as pack} from '../build/packages/learning-engine/starter-adaptive.generated.js';
import {validateRelease} from '../build/packages/learning-engine/content.js';
import {initial,start,next,draft,draftTiles,confirm,finish,closeReview,abandonProbe,item,eligibleObservations,introductionPending,acknowledgeIntroduction,startCheck,cards,CAP} from '../build/packages/learning-engine/session.js';
import {starterItem,starterCheckReady,selectStarter,starterProbeTargets} from '../build/packages/learning-engine/starter-adaptive.js';
import {deriveAdaptiveProfile} from '../build/packages/learning-engine/adaptive-policy.js';
import {validateSnapshot} from '../build/packages/local-storage/backup.js';
import {loadCorpusDraft} from '../build/packages/local-storage/corpus-draft.js';
import {compile} from '../scripts/compile_starter.mjs';
import {adaptiveStarterPack} from '../scripts/starter_adaptive_pack.mjs';
const at='2026-12-10T12:00:00Z',later='2026-12-17T12:00:00Z';
const source=JSON.parse(readFileSync(new URL('../review/corpus-informed/content/starter_bank_source.json',import.meta.url),'utf8'));
const ok=(s)=>validateSnapshot(s,r);
let seq=0;
function answer(s,outcome='correct',time=at){
 while(introductionPending(s.run))s=ok(acknowledgeIntroduction(s,r));
 const q=item(r,s.run.plan[s.run.cursor]);
 const d=outcome==='not_sure'?draft(s,'not_sure'):q.kind==='construction'?draftTiles(s,r,outcome==='correct'?q.acceptedOrders[0]:[q.tiles.at(-1)]):draft(s,s.run.plan[s.run.cursor].options.indexOf(outcome==='correct'?q.answer:(q.answer+1)%4));
 assert.equal(eligibleObservations(d,r).length,eligibleObservations(s,r).length,'draft is not evidence');
 return ok(confirm(d,r,'event-'+(++seq),time));
}
function complete(s,outcome='correct',time=at){
 let steps=0;
 while(s.run.stage!=='review'){
  assert.ok(steps++<CAP*3,'nonterminating session');
  if(s.run.stage==='probe_review'||s.run.feedback)s=ok(next(s,r,time));else s=answer(s,outcome,time);
 }
 assert.ok(s.run.events.length<=CAP);return ok(closeReview(s));
}
function launch(s,focus,time=at,minutes=null){
 return ok(start(s,r,'run-'+(++seq),'seed-'+seq,time,[],focus,{availableMinutes:minutes}));
}
test('additive reviewed starter draft, shared recognition targets, and check prerequisites',()=>{
 validateRelease(r,true);assert.throws(()=>validateRelease(r));assert.equal(r.items.length,309+97+38);/* + learning-audit additions: 33 choose-the-sentence, 18 builds, 46 listening placeholders */assert.equal(r.targets.length,125);
 assert.deepEqual(adaptiveStarterPack(source,compile(source)),pack);
 for(const q of old.items)assert.deepEqual(r.items.find(x=>x.id===q.id),q);
 const known=new Set(r.items.filter(q=>starterItem(q)&&q.bank==='practice').flatMap(q=>q.contextWords??[]));
 assert.equal(pack.items.filter(q=>q.bank==='check').length,40);
 assert.ok(pack.items.filter(q=>q.bank==='check').every(q=>q.contextWords.every(w=>known.has(w))));
 const norm=s=>s.normalize('NFC').replace(/[\s\p{P}]/gu,'');
 const seen=new Set();
 for(const v of Object.values(r.introductions))seen.add(norm(v.example));
 for(const q of r.items.filter(q=>q.bank==='practice'))for(const x of [q.stimulus,...q.options,...(q.acceptedOrders??[]).map(o=>o.join(''))])seen.add(norm(x));
 for(const q of r.items.filter(q=>q.bank==='check'))assert.ok(!seen.has(norm(q.stimulus)),q.id);
 assert.ok(!pack.targets.some(t=>['starter-003','starter-004','starter-043','starter-075'].includes(t.id)));
});
test('everyday journey then starter session, bounded first look and real adaptive continuation',()=>{
 let s=launch(initial(r));assert.ok(s.run.journeyId);
 s=complete(s,'not_sure');s=launch(s);assert.ok(starterItem(item(r,s.run.plan[0])));assert.ok(!s.run.journeyId);
 if(s.run.stage==='first_look'){assert.ok(s.run.plan.length<=3);const one=answer(s,'not_sure');if(one.run.stage==='first_look')assert.ok(!eligibleObservations(one,r).some(e=>e.sessionId===one.run.id));s=one;}
 s=complete(s,'not_sure');assert.ok(s.history.at(-1).events.some(e=>e.mode==='practice'));
 assert.ok(s.history.at(-1).events.every(e=>e.mode!=='check'));
 assert.ok(s.history.at(-1).events.length<=CAP);
});
test('all written focuses available; unknown answers stay neutral, no context-only target gate',()=>{
 for(const focus of ['recognition','sentence','grammar','construction']){
  let s=launch(initial(r),focus,at,3);s=complete(s,'not_sure');
  const q=s.history.at(-1).events.filter(e=>e.mode==='practice');
  assert.ok(q.length,focus);assert.ok(q.every(e=>e.outcome==='not_sure'&&r.items.find(x=>x.id===e.itemId).kind===focus));
  assert.equal(new Set(q.map(e=>e.familyId)).size,q.length);
  const observations=eligibleObservations(s,r);assert.ok(observations.every(e=>e.outcome==='not_sure'));
 }
 assert.throws(()=>launch(initial(r),'listening'));
});
test('abandoned probe is not used or immediately re-probed',()=>{
 let s=launch(initial(r),'recognition');assert.equal(s.run.stage,'first_look');
 const exposed=item(r,s.run.plan[0]).targetId;s=answer(s,'correct');
 assert.equal(s.run.stage,'first_look');s=ok(abandonProbe(s));assert.equal(eligibleObservations(s,r).length,0);
 assert.ok(!starterProbeTargets(s,r,[]).some(t=>t.id===exposed));
});
test('check readiness uses target practice and support exposure; new items are not shown as known',()=>{
 const q=pack.items.find(q=>q.id==='s1-check-003');assert.ok(!starterCheckReady(q,initial(r),r,[]));
 const practice=r.items.filter(x=>starterItem(x)&&x.bank==='practice'&&x.kind==='sentence');
 const ev=practice.map((x,i)=>({id:'synthetic-'+i,sessionId:'fixture',itemId:x.id,itemVersion:x.version,releaseId:r.id,familyId:x.family,targetId:x.targetId,modality:'written',mode:'practice',outcome:'correct',firstAttempt:true,hintLevel:0,response:x.answer,occurredAt:at}));
 const snapshot={...initial(r),exposures:practice.map(x=>x.family)};
 const all=pack.items.filter(x=>x.bank==='check');
 assert.equal(all.filter(x=>starterCheckReady(x,snapshot,r,ev)).length,40);
 assert.ok(!starterCheckReady(q,{...snapshot,exposures:[...snapshot.exposures,q.family]},r,ev));
 assert.ok(!starterCheckReady(q,snapshot,r,ev.filter(e=>e.targetId!==q.targetId)));
});
test('starter planner does not repeat a family or adjacent lexical target; no same-day context loops',()=>{
 let s=launch(initial(r),'sentence');s=complete(s,'correct');const recent=s.history.at(-1).events;
 assert.ok(recent.length>0);
 for(let i=1;i<recent.length;i++){const a=r.items.find(q=>q.id===recent[i-1].itemId),b=r.items.find(q=>q.id===recent[i].itemId);assert.ok(!(a.targetIds??[a.targetId]).some(id=>(b.targetIds??[b.targetId]).includes(id)));}
 const before=new Set(recent.map(e=>e.familyId));s=launch(s,'sentence');s=complete(s,'correct');assert.ok(s.history.at(-1).events.every(e=>!before.has(e.familyId)));
});
test('additive adoption preserves a current draft run and prior evidence, and pins rollback floor',async()=>{
 let s=initial(old);s=start(s,old,'prior','seed',at,[],undefined,{});s=confirm(draft(s,'not_sure'),old,'prior-event',at);
 let prior={...s,revision:12},commits=0;
 const store={load:async()=>prior,commit:async(expected,n)=>{assert.equal(expected,prior.revision);commits++;return prior={...n,revision:expected+1};}};
 const upgraded=await loadCorpusDraft(store,r);assert.equal(upgraded.catalogId,r.id);assert.equal(upgraded.minLineageVersion,2);assert.deepEqual(upgraded.run,s.run);assert.equal(upgraded.revision,13);ok(upgraded);assert.throws(()=>validateSnapshot(upgraded,old));assert.deepEqual(await loadCorpusDraft(store,r),upgraded);assert.equal(commits,1);
});

test('real independent check is frozen, excludes exposed families, and quarantines abandonment',()=>{
 let s=initial(r),serial=0;
 // A deliberately synthetic high-coverage practice history, generated through real sessions.
 const covered=new Set();
 for(let i=0;i<100&&covered.size<80;i++){
  let v;try{v=launch(s,'sentence',at);}catch{break;}
  s=complete(v,'correct');for(const e of s.history.at(-1).events)covered.add(e.targetId);
 }
 assert.ok(covered.size>=40,'starter progression must expose a broad set, not loop on easy items');
 const eligible=pack.items.filter(q=>q.bank==='check'&&starterCheckReady(q,s,r,eligibleObservations(s,r)));
 assert.ok(eligible.length>0,'some independent check material should be reachable');
 s=ok(startCheck(s,r,'check-'+(++seq),'frozen',later));
 const frozen=s.run.plan.map(p=>p.itemId);assert.ok(frozen.length<=CAP);
 assert.ok(frozen.every(id=>eligible.some(q=>q.id===id)));
 const before=eligibleObservations(s,r).length;s=answer(s,'not_sure',later);
 if(s.run.stage==='check'){assert.deepEqual(s.run.plan.map(p=>p.itemId),frozen);assert.equal(eligibleObservations(s,r).length,before);s=ok(abandonProbe(s));assert.equal(eligibleObservations(s,r).length,before);}
 else assert.equal(s.run.stage,'review');
});

test('a due written retrieval outranks new material without creating a second deck',()=>{
 let s=initial(r);const q=r.items.find(q=>q.id==='s1-practice-lex-001');
 assert.ok(q);const p=deriveAdaptiveProfile(r,[],later,'written');
 const key=JSON.stringify([q.targetId,'written']);
 const deck=new Map([[key,{key,dueAt:at,intervalDays:1,repetitions:1,lastAt:at}]]);
 assert.equal(selectStarter(s,r,[],deck,later,p,undefined,[]).id,q.id);
 const future=new Map([[key,{...deck.get(key),dueAt:'2027-01-01T00:00:00Z'}]]);
 assert.notEqual(selectStarter(s,r,[],future,later,p,'recognition',[]).id,q.id);
});

test('two uncertain words pause discovery across sessions, and due words come back first',()=>{
 const s=complete(launch(initial(r),'recognition'),'not_sure');
 const words=new Set(s.history.at(-1).events.map(e=>e.targetId));
 assert.equal(words.size,2);
 assert.throws(()=>launch(s,'recognition'),/No eligible/);
 const laterRun=launch(s,'recognition',later);
 assert.equal(laterRun.run.stage,'practice');
 assert.ok(words.has(item(r,laterRun.run.plan[0]).targetId));
});
test('successful starter rounds add at most two words per visit and three per day',()=>{
 let s=initial(r);
 for(const count of [2,1]){
  s=complete(launch(s,'recognition'),'correct');
  assert.equal(new Set(s.history.at(-1).events.map(e=>e.targetId)).size,count);
 }
 assert.equal(new Set(s.history.flatMap(x=>x.events.map(e=>e.targetId))).size,3);
 assert.throws(()=>launch(s,'recognition'),/No eligible/);
});

import {startMix,playbackComplete} from '../build/packages/learning-engine/session.js';
import {COURSE_GUIDES,startReconstruction,endReconstruction} from '../build/packages/learning-engine/reconstruct.js';
import {wordPace} from '../build/packages/learning-engine/starter-adaptive.js';
const clips=r.items.flatMap(q=>q.recordingId?[q.recordingId]:[]);
test('course tracing covers every catalog Hanzi and starts a validated activity',()=>{
 for(const c of new Set(JSON.stringify(r).match(/\p{Script=Han}/gu))){
  const g=COURSE_GUIDES.find(g=>g.hanzi===c);
  assert.ok(g?.paths.length,c);
  ok(startReconstruction(initial(r),r,'trace',g.id,at));
 }
});
test('daily limits vary by level and reset the following day',()=>{
 for(const [level,n] of [['new',3],['short',3],['everyday',5],['complex',8]]){
  const s={...initial(r),preferences:{onboarding:{level}}};
  const seen=r.items.filter(q=>starterItem(q)&&q.kind==='recognition'&&q.bank==='practice').slice(0,n)
   .map(q=>({modality:'written',itemId:q.id,targetId:q.targetId,mode:'practice',sessionId:'previous',outcome:'correct',occurredAt:at}));
  assert.equal(wordPace(s,r,seen,at).left,0);
  assert.ok(wordPace(s,r,seen,later).left>0);
 }
});
test('daily mix validates every transition, weights grammar errors and keeps candidate audio unscored',()=>{
 let s=ok(startMix(initial(r),r,'mix','seed',at,clips));
 const count=()=>s.run.plan.filter(p=>item(r,p).kind==='grammar').length;
 const original=count(),skills=new Set();
 while(s.run.stage==='practice'){
  while(introductionPending(s.run))s=ok(acknowledgeIntroduction(s,r));
  const q=item(r,s.run.plan[s.run.cursor]);
  skills.add(q.modality==='audio'?'audio':q.kind);
  if(q.modality==='audio')s=ok(playbackComplete(s,r,q.recordingId));
  s=answer(s,q.kind==='grammar'?'not_sure':'correct');
  const id=s.run.mix.traces[s.run.cursor];
  if(id){
   s=ok(startReconstruction(s,r,'trace-'+id,id,at));
   s=ok(endReconstruction(s,at,false));
  }
  s=ok(next(s,r,at));
 }
 assert.equal(skills.size,5);
 assert.equal(s.reconstruct.history.length,1);
 assert.ok(!eligibleObservations(s,r).some(e=>e.modality==='audio'));
 s=ok(startMix(ok(closeReview(s)),r,'second','seed',at,clips));
 assert.ok(count()>original);
 assert.ok(s.run.mix.freshCount<=1);
});

import {pathPoints,strokeCue} from '../build/packages/learning-engine/stroke-guide.js';
test('all course strokes fit the writing pad and accept canonical input',()=>{
 for(const g of COURSE_GUIDES)g.paths.forEach((path,i)=>{
  const points=pathPoints(path);
  assert.ok(points.flat().every(v=>v>=0&&v<=100),g.hanzi);
  assert.equal(strokeCue(points,g.paths,i),'accepted',g.hanzi);
 });
});

import {scenes,speakingPlan,nextScene} from '../build/packages/learning-engine/speaking.js';
test('every conversation has two complete paths and traceable text',()=>{
 assert.equal(new Set(scenes.map(x=>x[1])).size,16);
 for(const scene of scenes){
  for(const branch of scene.slice(3))assert.equal(branch.filter(Boolean).length,4);
  for(const c of JSON.stringify(scene).match(/\p{Script=Han}/gu))assert.ok(COURSE_GUIDES.some(g=>g.hanzi===c),c);
 }
 const log=[];
 for(let i=0;i<16;i++){
  const id=String(nextScene(log,'everyday'));
  assert.ok(!log.some(x=>x.id===id));
  log.push({mode:'scene',id,at,easy:true,support:false});
 }
 assert.deepEqual(speakingPlan([],'new'),['read','reply']);
 log.at(-1).easy=false;
 assert.equal(speakingPlan(log,'everyday').filter(x=>x==='scene').length,2);
});
test('speaking self-ratings survive validation and cannot advance scored recall',()=>{
 const s=initial(r),mark={mode:'reply',id:'0',at,easy:true,support:false};
 const rated=ok({...s,preferences:{theme:'light',asked:false,weeklyPlan:null,summaryWeek:null,sound:'speak',speaking:[mark]}});
 assert.equal(eligibleObservations(rated,r).length,0);
 assert.throws(()=>ok({...rated,preferences:{...rated.preferences,speaking:[{...mark,id:'-1'}]}}));
});
import {delayedRecall} from '../build/packages/learning-engine/rehearsal.js';
test('delayed recall counts the first qualifying attempt, without credit for a hint or a retry',()=>{
 const word={itemId:'practice-he',targetId:'he',mode:'practice',outcome:'correct',firstAttempt:true,occurredAt:at};
 const nextDay={...word,occurredAt:later};
 assert.deepEqual(delayedRecall([word,word],r),{correct:0,reviewed:0});
 assert.deepEqual(delayedRecall([word,nextDay],r),{correct:1,reviewed:1});
 assert.deepEqual(delayedRecall([word,{...nextDay,hintLevel:1},nextDay],r),{correct:0,reviewed:1});
});

import {courseRelease,corpus} from '../build/packages/learning-engine/course.js';
import {intent,readingFeedback} from '../build/apps/web/coach.js';
test('all four levels receive stage-specific daily plans across tasks',()=>{
 const full=courseRelease(r);
 validateRelease(full,true);
 assert.equal(corpus.chars.length,3000);
 assert.equal(corpus.chars.filter(c=>!COURSE_GUIDES.some(g=>g.hanzi===c)).length,8);
 const recordings=full.items.flatMap(q=>q.recordingId?[q.recordingId]:[]);
 for(const [band,level] of ['new','short','everyday','complex'].entries()){
  const start={...initial(full),preferences:{onboarding:{step:'done',focus:'reading',level},asked:false,theme:'light',weeklyPlan:null,summaryWeek:null}};
  const state=validateSnapshot(startMix(start,full,'mix','seed',at,recordings),full);
  const items=state.run.plan.map(p=>item(full,p));
  assert.ok(items.every(q=>(q.band??0)===band));
  assert.equal(new Set(items.map(q=>q.modality==='audio'?'listening':q.kind)).size,5);
  if(level==='complex')assert.ok(items.some(q=>['执行','项目','风险','并非','仔细'].includes(q.stimulus)));
 }
});
test('speech routing can abstain and rejects unreliable corrections',()=>{
 assert.equal(intent(10,'没空，我要加班'),1);
 assert.equal(intent(10,'有空啊'),0);
 assert.equal(intent(10,'我想吃面条'),undefined);
 const a={text:'我想水',spans:[]};
 assert.match(readingFeedback('我想喝水',a,a),/No correction/);
});
