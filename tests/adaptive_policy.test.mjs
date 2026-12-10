import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deriveAdaptiveProfile,adaptiveBudget,contextualBurden,adaptiveRank,adaptiveHint,practiceBudgetReached,validAdaptiveBudget,reviseAdaptiveBudget,noveltyBudget,noveltyOverflow,chooseAdaptiveNext,objectiveKind,makeAdaptiveObjective,validAdaptiveObjective,adaptivePreference} from '../build/packages/learning-engine/adaptive-policy.js';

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

test('novelty budget changes with recent performance and counts distinct new characters',()=>{
 const cold=deriveAdaptiveProfile(r,[],at),expert=deriveAdaptiveProfile(r,other.map((q,i)=>event(q,i)),at);
 assert.equal(noveltyBudget(cold).characters,5);assert.ok(noveltyBudget(expert).characters>noveltyBudget(cold).characters);
 assert.equal(contextualBurden({...short,stimulus:'水水水'},cold).unfamiliarCharacters,1);
 assert.ok(noveltyOverflow(long,cold)>0);assert.equal(noveltyOverflow(long,expert),0);
});
test('next-item selection adapts length without moving due recognition, transfer or answered slots',()=>{
 const review={...makeItem('review','好'),kind:'recognition',hints:[]};
 const applied=makeItem('application','我喜欢茶','application');
 const byId=new Map([short,long,review,applied,...other].map(q=>[q.id,q]));
 const slot=(q,flags={})=>({itemId:q.id,itemVersion:q.version,options:[0,1,2,3],...flags});
 const plan=[slot(other[0]),slot(long),slot(review),slot(short),slot(applied,{transfer:true})];
 const lookup=s=>byId.get(s.itemId),clash=(a,b)=>a.targetId===b.targetId||a.family===b.family;
 const cold=deriveAdaptiveProfile(r,[],at),expert=deriveAdaptiveProfile(r,other.map((q,i)=>event(q,i)),at);
 const changed=chooseAdaptiveNext(plan,0,lookup,cold,clash);
 assert.deepEqual(changed.map(s=>s.itemId),[other[0].id,short.id,review.id,long.id,applied.id]);
 assert.equal(changed[0],plan[0]);assert.equal(changed[2],plan[2]);assert.equal(changed[4],plan[4]);
 assert.equal(chooseAdaptiveNext(plan,0,lookup,expert,clash),plan);
 assert.equal(chooseAdaptiveNext(plan,1,lookup,cold,clash),plan);
 assert.equal(chooseAdaptiveNext(plan,0,lookup,cold,(a,b)=>a.id===other[0].id&&b.id===short.id||clash(a,b)),plan);
 const protectedPlan=[plan[0],{...plan[1],guard:true},...plan.slice(2)];
 assert.equal(chooseAdaptiveNext(protectedPlan,0,lookup,cold,clash),protectedPlan);
});

test('direct skills, not broad proficiency or constituent exposure, choose the learning objective',()=>{
 const word={...makeItem('word','水','drink'),kind:'recognition',hints:[]};
 const spoken={...word,id:'spoken',family:'spoken',modality:'audio'};
 const grammar={...makeItem('grammar','没喝水','drink'),kind:'grammar',constructionId:'negation'};
 const context={...short,context:{required:['drink'],characters:['我','喝','水'],grammar:['negation'],group:'drink-request',intent:'request'}};
 const variant={...context,id:'variant',family:'variant'};
 const rel={items:[word,spoken,grammar,context,variant,...other]};
 const observed=deriveAdaptiveProfile(rel,[...other.map((q,i)=>event(q,i)),event(context,9),event(word,10,'not_sure')],at);
 assert.equal(objectiveKind(word,observed),'repair');
 assert.equal(objectiveKind(word,observed,true),'review');
 assert.equal(objectiveKind(grammar,observed),'discover');
 assert.equal(objectiveKind(variant,observed),'transfer');
 assert.equal(objectiveKind(context,observed),'practice');
 assert.equal(objectiveKind(spoken,deriveAdaptiveProfile(rel,[event(word,1)],at,'audio')),'discover');
 const objective=makeAdaptiveObjective(word,observed);
 assert.equal(validAdaptiveObjective(objective,word),true);
 assert.equal(validAdaptiveObjective({...objective,itemId:'forged'},word),false);
 assert.equal(validAdaptiveObjective({...objective,kind:'review'},context),false);
 const cold=deriveAdaptiveProfile(rel,[],at);
 const fragile=deriveAdaptiveProfile(rel,[event(word,0,'incorrect')],at);
 assert.ok(adaptivePreference(word,fragile)<adaptivePreference(word,cold));
});

test('unseen item never starts with a full word gloss just because the learner is struggling',()=>{
 const p=deriveAdaptiveProfile(r,[event(short,0,'incorrect'),event(other[0],1,'incorrect'),event(other[1],2,'not_sure')],at);
 assert.equal(p.level,'consolidate');
 assert.equal(adaptiveHint(long,p),0);
 assert.equal(adaptiveHint(long,p,1),1);
 assert.equal(adaptiveHint(short,p),1);
});
