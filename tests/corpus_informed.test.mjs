import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileContexts} from '../scripts/context_core.mjs';
import {refineBank} from '../scripts/context_refined.mjs';
import {practicalPack,taskReviewQueue} from '../scripts/practical_expansion.mjs';
import {refinedQueue,checkRefinedReviews} from '../scripts/context_refined_review.mjs';
import {validateReviews} from '../scripts/context_review.mjs';
import {createHash} from 'node:crypto';
import {corpusInformedRelease as r,corpusJourneyPrompt} from '../build/packages/learning-engine/corpus-informed-release.js';
import {expandedPracticalRelease as old} from '../build/packages/learning-engine/contextual-release.js';
import {identityRelease,validateRelease} from '../build/packages/learning-engine/content.js';
import {initial,start,item,draft,confirm,next,closeReview,eligibleObservations} from '../build/packages/learning-engine/session.js';
import {validateSnapshot} from '../build/packages/local-storage/backup.js';
import {loadCorpusDraft} from '../build/packages/local-storage/corpus-draft.js';
const read=p=>JSON.parse(readFileSync(new URL('../review/corpus-informed/'+p,import.meta.url),'utf8'));
const at='2026-12-10T12:00:00Z';
test('corrected default is draft, with pinned versions and context-preserving revisions',()=>{
 validateRelease(r,true);assert.throws(()=>validateRelease(r));assert.throws(()=>validateRelease({...r,status:'approved'}));
 assert.equal(r.items.length,old.items.length);assert.equal(r.journeys.length,5);
 let bumped=0;
 for(const q of r.items){const p=old.items.find(x=>x.id===q.id);assert.ok(p);assert.equal(q.family,p.family);assert.equal(q.bank,p.bank);assert.equal(q.targetId,p.targetId);if(JSON.stringify(q)!==JSON.stringify(p)){assert.ok(Number(q.version)>Number(p.version));bumped++;}}
 assert.equal(bumped,15);assert.equal(r.items.find(q=>q.id==='life-reason-friend-close').stimulus,'我今天不想喝咖啡，因为我想喝水。');
 assert.match(corpusJourneyPrompt(r.items.find(q=>q.id==='v2-drink-water')),/hands you a glass/);
 assert.match(r.introductions['v2:because'].usageNote,/why question/);
 assert.throws(()=>validateSnapshot(initial(old),r));assert.throws(()=>validateSnapshot(initial(r),old));
});
test('owner-authorized old test snapshot reset is atomic, monotonic and one-time',async()=>{
 let snapshot={...initial(identityRelease),revision:17,exposures:['obsolete-test-family'],completedPracticeDates:[at],sampleSeen:true};
 let commits=0;
 const store={load:async()=>snapshot,commit:async(expected,n)=>{assert.equal(expected,snapshot.revision);assert.equal(n.revision,expected);commits++;return snapshot={...n,revision:expected+1};}};
 const first=await loadCorpusDraft(store);assert.equal(first.catalogId,r.id);assert.equal(first.revision,18);assert.deepEqual(first.history,[]);assert.deepEqual(first.exposures,[]);assert.deepEqual(first.completedPracticeDates,[]);assert.equal(eligibleObservations(first,r).length,0);assert.equal(first.sampleSeen,undefined);
 assert.deepEqual(await loadCorpusDraft(store),first);assert.equal(commits,1);
 snapshot={...initial(identityRelease),lineageId:'unrecognized',revision:19};await assert.rejects(loadCorpusDraft(store));assert.equal(commits,1);
 // Pre-lineage draft snapshot: same disposable test store, older identity fields.
 const {catalogId,lineageId,minLineageVersion,...oldShape}=initial(identityRelease);
 snapshot={...oldShape,releaseId:catalogId,revision:20};
 const legacy=await loadCorpusDraft(store);assert.equal(legacy.catalogId,r.id);assert.equal(legacy.revision,21);assert.deepEqual(legacy.history,[]);assert.equal(commits,2);
 snapshot={...oldShape,releaseId:'unrecognized-release',revision:22};await assert.rejects(loadCorpusDraft(store));assert.equal(commits,2);

});
test('corpus-informed practical review queue is regenerated and pending',()=>{
 const s=read('content/practical_expansion_source.json'),spec=read('content/practical_expansion_tasks.json'),b=refineBank(s,compileContexts(s)),p=practicalPack(s,b,spec),hash=x=>createHash('sha256').update(x).digest('hex');
 assert.equal(s.grammar.length,29);assert.equal(b.contexts.length,69);assert.equal(p.items.length,15);
 assert.equal(b.contexts.find(c=>c.id==='greeting-how-are-you').text,'你好吗？');assert.equal(b.contexts.find(c=>c.id==='decline-cannot').text,'我不能。');
 const q=taskReviewQueue(s,b,spec,p,refinedQueue(s,b,hash),hash);assert.equal(q.length,211);assert.deepEqual(checkRefinedReviews(q,[],validateReviews).counts,{pending:211,rejected:0,blocked:0,'review-attested':0});
});
test('corrected default can complete an adaptive journey without importing old evidence',()=>{
 let s=initial(r);s=start(s,r,'new','seed',at,[],undefined,{});assert.ok(s.run.journeyId);
 let serial=0;while(s.run.stage==='practice'){assert.ok(serial<4);const p=s.run.plan[s.run.cursor],q=item(r,p);assert.equal(q.bank,'practice');s=confirm(draft(s,'not_sure'),r,'event-'+(++serial),at);validateSnapshot(s,r);s=next(s,r,at);validateSnapshot(s,r);}
 assert.equal(s.run.stage,'review');s=closeReview(s);validateSnapshot(s,r);assert.ok(eligibleObservations(s,r).every(e=>e.releaseId===r.id));
});
