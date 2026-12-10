import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deriveAdaptiveProfile,adaptiveBudget,contextualBurden,adaptiveRank,adaptiveHint,practiceBudgetReached,validAdaptiveBudget,reviseAdaptiveBudget} from '../build/packages/learning-engine/adaptive-policy.js';

const at='2026-12-10T12:00:00Z';
const makeItem=(id,stimulus,targetId=id,modality='written')=>({id,version:'1',family:id,bank:'practice',targetId,modality,kind:'sentence',stimulus,hints:['word','structure','meaning']});
const short=makeItem('short','我喝水','drink');
const long=makeItem('long','我今天想喝一杯热茶','drink');
const other=Array.from({length:8},(_,i)=>makeItem('q'+i,'我今天想喝一杯热茶','target'+i));
const audio=makeItem('audio','我喝水','drink','audio');
const r={items:[short,long,audio,...other]};
const event=(q,i,outcome='correct',hintLevel=0,override={})=>({id:'e'+i,sessionId:'run',itemId:q.id,itemVersion:q.version,familyId:q.family,targetId:q.targetId,modality:q.modality,mode:'practice',outcome,hintLevel,firstAttempt:true,occurredAt:new Date(Date.parse(at)-600000+i*30000).toISOString(),...override});
test('cold learner receives short, low-novelty material; known language permits longer material',()=>{
 const beginner=deriveAdaptiveProfile(r,[],at);
 const experienced=deriveAdaptiveProfile(r,other.map((q,i)=>event(q,i)),at);
 assert.equal(beginner.level,'discover');assert.equal(experienced.level,'stretch');
 assert.ok(adaptiveRank(short,beginner)<adaptiveRank(long,beginner));
 assert.ok(adaptiveRank(long,experienced)<adaptiveRank(short,experienced));
 assert.ok(adaptiveBudget(beginner).itemLimit<adaptiveBudget(experienced).itemLimit);
 assert.equal(contextualBurden(long,experienced).unfamiliarCharacters,0);
});
test('struggle, support and time availability change practice dose without treating uncertainty as wrong',()=>{
 const struggling=deriveAdaptiveProfile(r,[event(short,0,'incorrect'),event(long,1,'not_sure'),event(other[0],2,'incorrect')],at);
 assert.equal(struggling.level,'consolidate');assert.equal(adaptiveHint(long,struggling),1);
 const steady=deriveAdaptiveProfile(r,other.slice(0,4).map((q,i)=>event(q,i)),at);
 assert.equal(steady.level,'steady');
 assert.ok(adaptiveBudget(steady,1).itemLimit<adaptiveBudget(steady).itemLimit);
 assert.equal(adaptiveHint({...short,kind:'recognition',hints:[]},struggling),0);
 assert.equal(adaptiveHint(audio,struggling),0);
});
test('separate modalities, deduplication, invalid provenance and future responses',()=>{
 const invalid=[event(audio,0),event(short,1,'correct',0,{itemVersion:'obsolete'}),event(short,2,'correct',0,{occurredAt:'2027-01-01T00:00:00Z'})];
 const p=deriveAdaptiveProfile(r,[...invalid,event(short,3),event(short,3)],at);
 assert.equal(p.recent.length,1);assert.equal(p.familiarCharacters.has('水'),true);
 const listening=deriveAdaptiveProfile(r,[event(short,3)],at,'audio');
 assert.equal(listening.recent.length,0);assert.equal(listening.familiarCharacters.size,0);
});
test('pacing uses bounded within-session response intervals and practice-only caps',()=>{
 const p=deriveAdaptiveProfile(r,other.map((q,i)=>event(q,i)),at);
 assert.equal(p.secondsPerItem,30);
 const budget=adaptiveBudget(p,1);
 assert.equal(budget.itemLimit,2);assert.ok(validAdaptiveBudget(budget));
 assert.equal(practiceBudgetReached([event(short,0),event(long,1,'correct',0,{mode:'check'})],budget),false);
 assert.equal(practiceBudgetReached([event(short,0),event(long,1)],budget),true);
 assert.equal(validAdaptiveBudget({...budget,itemLimit:25}),false);
 assert.throws(()=>adaptiveBudget(p,-1));
});

test('a struggling visit reduces the dose, without rewriting answered work or punishing a single uncertain response',()=>{
 const established=deriveAdaptiveProfile(r,other.map((q,i)=>event(q,i)),at);
 const initial=adaptiveBudget(established);
 const difficult=[event(short,10,'incorrect'),event(long,11,'not_sure'),event(other[0],12,'incorrect')];
 const profile=deriveAdaptiveProfile(r,difficult,at);
 const reduced=reviseAdaptiveBudget(initial,profile,difficult);
 assert.equal(reduced.itemLimit,4);assert.equal(reduced.level,'consolidate');
 assert.deepEqual(reviseAdaptiveBudget(initial,profile,difficult.slice(0,1)),initial);
 const committed=[...difficult,...difficult.map((e,i)=>({...e,id:'extra'+i}))];
 assert.ok(reviseAdaptiveBudget(initial,profile,committed).itemLimit>=committed.length);
});
