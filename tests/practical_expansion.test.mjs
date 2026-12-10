import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileContexts} from '../scripts/context_core.mjs';
import {refineBank} from '../scripts/context_refined.mjs';
import {refinedQueue,checkRefinedReviews} from '../scripts/context_refined_review.mjs';
import {validateReviews} from '../scripts/context_review.mjs';
import {practicalPack,taskReviewQueue,generatedModule} from '../scripts/practical_expansion.mjs';
import {expandedPracticalRelease as r,experienceRelease as legacy} from '../build/packages/learning-engine/contextual-release.js';
import {practicalExpansion} from '../build/packages/learning-engine/practical-expansion.generated.js';
import {vocabularyDisplay} from '../build/packages/learning-engine/identity.js';
import {validateRelease} from '../build/packages/learning-engine/content.js';
import {journeyById,journeyResult} from '../build/packages/learning-engine/journeys.js';
import {initial,start,draft,draftTiles,confirm,next,item,closeReview,cards} from '../build/packages/learning-engine/session.js';
import {validateSnapshot} from '../build/packages/local-storage/backup.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const source=JSON.parse(read('content/practical_expansion_source.json')),spec=JSON.parse(read('content/practical_expansion_tasks.json'));
const build=s=>refineBank(s,compileContexts(s)),bank=build(source),hash=s=>createHash('sha256').update(s).digest('hex');
const pack=practicalPack(source,bank,spec),queue=taskReviewQueue(source,bank,spec,pack,refinedQueue(source,bank,hash),hash);
test('expanded authored source compiles deterministically into a separate draft-only runtime',()=>{
 assert.equal(source.senses.length,83);assert.equal(source.frames.length,45);assert.equal(bank.contexts.length,69);
 assert.equal(bank.dialogues.length,10);assert.equal(pack.items.length,15);assert.equal(pack.journeys.length,5);
 assert.deepEqual(pack,practicalExpansion);assert.equal(read('packages/learning-engine/practical-expansion.generated.ts').replace(/\r\n/g,'\n'),generatedModule(pack));
 for(const [id,mapped] of Object.entries(spec.reuse))assert.equal(source.senses.find(s=>s.id===id).hanzi,legacy.vocabulary[mapped].hanzi);
 validateRelease(r,true);assert.throws(()=>validateRelease(r));assert.throws(()=>validateRelease({...r,status:'approved'}));
 assert.deepEqual(r.items.slice(0,legacy.items.length),legacy.items);assert.ok(pack.items.every(q=>q.bank==='practice'&&q.modality==='written'&&q.options.length===4&&q.hints.length===3));
 assert.throws(()=>validateSnapshot(initial(legacy),r));assert.throws(()=>validateSnapshot(initial(r),legacy));
});
test('corrected dialogue sequences and word forms are present in the canonical output',()=>{
 const byId=new Map(bank.contexts.map(c=>[c.id,c]));
 assert.equal(byId.get('food-order-request--food-rice').text,'来一份米饭。');
 assert.equal(byId.get('decline-no-need').text,'不用了，谢谢。');
 assert.equal(source.senses.find(s=>s.id==='slowly').pinyin,'màn yì diǎn');
 assert.deepEqual(bank.dialogues.find(d=>d.id==='shopping-ask-price').turns.map(t=>t.context.text),['这个多少钱？','十块。']);
 assert.deepEqual(bank.dialogues.find(d=>d.id==='polite-decline').turns.map(t=>t.context.text),['你要茶吗？','不用了，谢谢。']);
});
test('task and journey review is transitive, hash-bound and does not authorize runtime publication',()=>{
 assert.equal(queue.length,221);
 const none=checkRefinedReviews(queue,[],validateReviews);assert.equal(none.counts.pending,221);assert.equal(none.counts['review-attested'],0);
 const approve=q=>({key:q.key,sha256:q.sha256,decision:'approved',reviewer:'SYNTHETIC TEST ONLY',date:'2026-12-10',notes:'Synthetic fixture; not human approval',checks:Object.fromEntries(q.criteria.map(c=>[c,true]))});
 const j=queue.find(q=>q.kind==='journey'),t=queue.find(q=>q.key===j.dependencies[0].key);
 const partial=checkRefinedReviews(queue,[approve(j),approve(t)],validateReviews);assert.equal(partial.rows.find(x=>x.key===j.key).state,'blocked');
 assert.equal(partial.rows.find(x=>x.key===t.key).state,'blocked');
 const all=checkRefinedReviews(queue,queue.map(approve),validateReviews);assert.equal(all.counts['review-attested'],221);assert.throws(()=>validateRelease(r));
 const changed=structuredClone(spec);changed.tasks[0].wrong[0]='A different distractor';
 const other=practicalPack(source,bank,changed),nextQueue=taskReviewQueue(source,bank,changed,other,refinedQueue(source,bank,hash),hash);
 assert.notEqual(nextQueue.find(q=>q.key===t.key).sha256,t.sha256);
 assert.notEqual(nextQueue.find(q=>q.key===j.key).sha256,j.sha256);
 assert.throws(()=>checkRefinedReviews(nextQueue,[approve(t)],validateReviews),/Stale review/);
});
test('real adaptive sessions can reach all five new journeys and preserve honest written-practice evidence',()=>{
 const at='2026-12-10T12:00:00Z';let serial=0,s=initial(r);
 const visited=new Set(),expanded=new Set();
 for(let n=0;n<12&&expanded.size<5;n++){
  s=start(s,r,'run-'+(++serial),'seed',at,[],undefined,{});const id=s.run.journeyId;assert.ok(id);assert.ok(!visited.has(id));visited.add(id);
  const j=journeyById(id,r);assert.ok(j);validateSnapshot(s,r);
  const newJourney=id.startsWith('practical:');if(newJourney)expanded.add(id);
  // Deliberately request support in new tasks; existing journeys exercise their correct path.
  while(s.run.stage==='practice'){
   const p=s.run.plan[s.run.cursor],q=item(r,p);
   const uncertain=newJourney&&s.run.cursor===0;
   s=uncertain?draft(s,'not_sure'):q.kind==='construction'?draftTiles(s,r,[...q.acceptedOrders[0]]):draft(s,p.options.indexOf(q.answer));
   s=confirm(s,r,'event-'+(++serial),at);validateSnapshot(s,r);
   s=next(s,r,at);validateSnapshot(s,r);
  }
  assert.equal(s.run.stage,'review');const result=journeyResult(j,s.run.events);
  if(newJourney){assert.equal(s.run.events.length,3);assert.equal(s.run.events[0].outcome,'not_sure');assert.ok(s.run.events[1].hintLevel>0);assert.ok(s.run.events.every(e=>e.mode==='practice'&&e.modality==='written'));}
  assert.ok(result.closing);s=closeReview(s);validateSnapshot(s,r);
 }
 assert.equal(expanded.size,5);assert.equal(cards(s,r).size,0);
});

test('equivalent vocabulary rows share a display entry, but retain their distinct identities',()=>{
 const today=vocabularyDisplay(initial(r),r).filter(row=>row.hanzi==='今天');
 assert.equal(today.length,1);
 assert.ok(today[0].entries.length===2);
 assert.equal(new Set(today[0].entries.map(x=>x.id)).size,2);
 assert.ok(today[0].entries.every(x=>!x.observations.length));
});
