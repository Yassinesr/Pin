import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DefaultScheduler,Rating} from 'ts-fsrs';
import {fsrsScheduler,fsrsOptions,FSRS_VERSION} from '../build/packages/learning-engine/fsrs.js';
import {baseline,deriveCards,cardKey} from '../build/packages/learning-engine/scheduler.js';
import {fixture as r} from '../build/packages/learning-engine/content.js';
import * as E from '../build/packages/learning-engine/session.js';
const t='2026-01-01T12:00:00.000Z';
const event=(id,patch={})=>({id,sessionId:'s',itemId:'p-book',targetId:'book',modality:'written',mode:'practice',outcome:'correct',firstAttempt:true,hintLevel:0,occurredAt:t,...patch});
test('real library parity over Good/Again and early/late reviews',async()=>{
 const direct=await DefaultScheduler(fsrsOptions);
 const seq=[['Good',t],['Again','2026-01-01T12:01:00.000Z'],['Good','2026-01-01T12:20:00.000Z'],['Good','2026-01-10T12:00:00.000Z']];
 let native=direct.newCard({cardId:'book',now:new Date(t)}),card;
 for(const [grade,at] of seq){
  native=direct.review({card:native,grade:grade==='Good'?Rating.Good:Rating.Again,now:new Date(at)}).card;
  card=fsrsScheduler.step(card,'book',grade,at);
  assert.equal(card.dueAt,native.dueAt.toISOString());assert.equal(card.repetitions,native.reps);assert.deepEqual(card.native,native);
 }
 assert.equal(card.nativeScheduler,FSRS_VERSION);assert.throws(()=>fsrsScheduler.step(baseline.step(undefined,'book','Good',t),'book','Good',t));
});
test('only eligible independent recognition updates FSRS; modalities remain separate',()=>{
 const valid=[event('a'),event('b',{modality:'audio',outcome:'not_sure'}),event('c',{outcome:'incorrect',occurredAt:'2026-01-02T12:00:00.000Z'})];
 const ignored=[event('d',{hintLevel:1}),event('e',{mode:'first_look'}),event('f',{mode:'check'}),event('g',{mode:'placement'}),event('h',{firstAttempt:false}),event('i',{outcome:'skipped'}),event('j',{outcome:'technical_failure'}),event('k',{itemId:'sentence'})];
 const eligible=e=>e.itemId==='p-book';
 const a=deriveCards(valid,eligible,fsrsScheduler),b=deriveCards([...valid,...ignored],eligible,fsrsScheduler);
 assert.deepEqual(a,b);assert.equal(a.size,2);assert.equal(a.get(cardKey(valid[0])).repetitions,2);
 assert.deepEqual(a,deriveCards(valid,eligible,fsrsScheduler));assert.throws(()=>deriveCards([valid[0],valid[0]],eligible,fsrsScheduler));
});
test('clock regression is clamped; old events not mutated',()=>{
 const source=[event('a'),event('b',{occurredAt:'2025-12-30T00:00:00.000Z'})],before=JSON.stringify(source);
 const c=deriveCards(source,()=>true,fsrsScheduler);assert.equal([...c.values()][0].lastAt,t);assert.equal(JSON.stringify(source),before);
});
test('new sessions pin FSRS; old in-progress plans remain unchanged',()=>{
 const start=E.start(E.initial(r),r,'s','seed',t);
 assert.equal(start.run.schedulerVersion,FSRS_VERSION);
 const old={...start,run:{...start.run,schedulerVersion:baseline.version}};
 assert.deepEqual(E.start(old,r,'new','other',t),old);
 assert.deepEqual(E.cards(old,r),deriveCards([],()=>true,baseline));
});
