import {test} from 'node:test';
import assert from 'node:assert/strict';
import {experienceRelease as r} from '../build/packages/learning-engine/contextual-release.js';
import {initial,start,draft,draftTiles,confirm,next,item,closeReview,finish,cards} from '../build/packages/learning-engine/session.js';
import {validateSnapshot} from '../build/packages/local-storage/backup.js';
const at='2026-12-10T12:00:00Z';
function answer(s,id,answerCorrect=true){
 const p=s.run.plan[s.run.cursor],q=item(r,p);
 s=q.kind==='construction'&&answerCorrect?draftTiles(s,r,[...q.acceptedOrders[0]]):draft(s,answerCorrect?p.options.indexOf(q.answer):'not_sure');
 s=confirm(s,r,id,at);validateSnapshot(s,r);
 return validateSnapshot(next(s,r,at),r);
}
test('time budget is used by actual session runtime and survives backup validation',()=>{
 let s=start(initial(r),r,'r','seed',at,[],undefined,{availableMinutes:1});
 assert.equal(s.run.adaptiveBudget.itemLimit,1);
 s=validateSnapshot(s,r);
 s=answer(s,'e');
 assert.equal(s.run.stage,'review');assert.equal(s.run.adaptiveStop,'practice-budget');
 assert.equal(s.run.early,true);assert.equal(s.run.events.length,1);
 assert.equal(closeReview(s).history[0].adaptiveBudget.itemLimit,1);
});
test('unbounded practice keeps the existing journey closure and guidance',()=>{
 let s=start(initial(r),r,'r','seed',at,[],undefined,{});
 const opening=s.run.journeyId;
 s=answer(s,'e1');assert.equal(s.run.stage,'practice');
 s=answer(s,'e2');assert.equal(s.run.stage,'review');
 assert.equal(s.run.journeyId,opening);assert.equal(s.run.events.length,2);
 assert.equal(s.run.adaptiveStop,undefined);
});
test('legacy sessions and new sessions without adaptation retain existing semantics',()=>{
 const s=start(initial(r),r,'r','seed',at);
 assert.equal(s.run.adaptiveBudget,undefined);
 assert.equal(validateSnapshot(s,r).run.stage,'practice');
});

test('adaptive support never automatically reveals an otherwise unaided final application',()=>{
 let s=start(initial(r),r,'r','seed',at,[],undefined,{});
 s=answer(s,'e1',false);assert.equal(s.run.stage,'practice');assert.ok(s.run.hint>0);
 s=answer(s,'e2');assert.equal(s.run.stage,'practice');assert.equal(s.run.hint,0);
 s=answer(s,'e3');assert.equal(s.run.stage,'review');assert.equal(s.run.events.length,3);
});

test('adaptive saved plans reject invalid practice budgets',()=>{
 const s=start(initial(r),r,'budget-validation','seed',at,[],undefined,{availableMinutes:1});
 assert.throws(()=>validateSnapshot({...s,run:{...s.run,adaptiveBudget:{...s.run.adaptiveBudget,itemLimit:25}}},r));
 assert.throws(()=>validateSnapshot({...s,run:{...s.run,adaptiveStop:'practice-budget'}},r));
});

test('actual adaptive run retains a concrete objective tied to its initial practice item',()=>{
 let s=start(initial(r),r,'objective','seed',at,[],undefined,{});
 const q=item(r,s.run.plan[0]),objective=s.run.adaptiveObjective;
 assert.equal(objective.itemId,q.id);assert.equal(objective.itemVersion,q.version);assert.equal(objective.kind,'discover');
 validateSnapshot(s,r);
 assert.throws(()=>validateSnapshot({...s,run:{...s.run,adaptiveObjective:{...objective,itemId:'different'}}},r));
 s=answer(s,'objective-e1');assert.deepEqual(s.run.adaptiveObjective,objective);
 s=answer(s,'objective-e2');assert.deepEqual(closeReview(s).history[0].adaptiveObjective,objective);
});

test('everyday practice includes genuinely due written retrieval without bypassing eligibility',()=>{
 let s=start(initial(r),r,'word-discovery','seed',at,[],'recognition',{});
 assert.equal(s.run.stage,'first_look');assert.equal(s.run.adaptiveObjective,undefined);
 let n=0;
 while(s.run.stage==='first_look'){
  const p=s.run.plan[s.run.cursor],q=item(r,p);
  s=confirm(draft(s,p.options.indexOf(q.answer)),r,'probe-'+(++n),at);
 }
 s=next(s,r,at);assert.equal(s.run.stage,'practice');
 const p=s.run.plan[0],q=item(r,p);assert.equal(q.kind,'recognition');
 s=confirm(draft(s,p.options.indexOf(q.answer)),r,'word-answer',at);
 s=closeReview(finish(s,at));validateSnapshot(s,r);
 assert.equal(cards(s,r).size,1);
 const card=[...cards(s,r).values()][0];
 const later=new Date(Date.parse(card.dueAt)+1000).toISOString();
 const review=start(s,r,'everyday-review','seed',later,[],undefined,{});
 assert.equal(review.run.stage,'practice');assert.equal(review.run.journeyId,undefined);
 assert.equal(review.run.adaptiveObjective.kind,'review');assert.equal(review.run.plan.length,1);
 assert.equal(item(r,review.run.plan[0]).targetId,q.targetId);
 assert.equal(item(r,review.run.plan[0]).modality,'written');
 validateSnapshot(review,r);
 const before=start(s,r,'not-due','seed',at,[],undefined,{});
 assert.ok(before.run.journeyId);assert.notEqual(before.run.adaptiveObjective.kind,'review');
});
