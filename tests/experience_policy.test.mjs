import {test} from 'node:test';
import assert from 'node:assert/strict';
import {experienceRelease as r,contextualRelease as old} from '../build/packages/learning-engine/contextual-release.js';
import {validateRelease,classifyItem} from '../build/packages/learning-engine/content.js';
import {EXPERIENCE_JOURNEYS,journeyById,journeyResult} from '../build/packages/learning-engine/journeys.js';
import {nextExperienceStep,experienceHint,selectExperience} from '../build/packages/learning-engine/experience-policy.js';
import {initial,start,draft,draftTiles,confirm,next,item,closeReview,cards} from '../build/packages/learning-engine/session.js';
import {validateSnapshot} from '../build/packages/local-storage/backup.js';
const time=d=>new Date(Date.UTC(2026,11,6+d,12)).toISOString();
let serial=0;
function journey(s,d,behavior){const at=time(d);s=start(s,r,'r'+(++serial),'seed',at);const id=s.run.journeyId,trace=[];validateSnapshot(s,r);
while(s.run.stage==='practice'){const run=s.run,p=run.plan[run.cursor],q=item(r,p);trace.push({id:q.id,hint:run.hint});const response=behavior(q,run);s=Array.isArray(response)?draftTiles(s,r,response):draft(s,response==='not_sure'?response:p.options.indexOf(response));validateSnapshot(s,r);s=confirm(s,r,'e'+(++serial),at);validateSnapshot(s,r);s=next(s,r,at);validateSnapshot(s,r);}
const result=journeyResult(journeyById(id),s.run.events);return {s:closeReview(s),id,trace,result};}
const right=q=>q.kind==='construction'?[...q.acceptedOrders[0]]:q.answer;
test('additive catalog, old saved profile and new release gate',()=>{validateRelease(old,true);validateRelease(r,true);assert.throws(()=>validateRelease(r));assert.deepEqual(r.items.slice(0,old.items.length),old.items);const s=start(initial(old),old,'legacy','seed',time(0));validateSnapshot(s,r);assert.equal(s.run.journeyPolicy,'learner-v1');assert.equal(EXPERIENCE_JOURNEYS.length,8);});
test('confident learner moves to useful application without redundant questions, spaced variant',()=>{const a=journey(initial(r),0,right);assert.equal(a.id,'life-water-home');assert.equal(a.trace.length,2);assert.equal(a.result.status,'independent-practice');assert.equal(cards(a.s,r).size,0);const b=journey(a.s,0,right),c=journey(b.s,0,right),d=journey(c.s,0,right);assert.equal(b.id,'life-choice-cafe');assert.equal(c.id,'life-reason-friend');assert.equal(d.id,'life-social-door');assert.throws(()=>start(d.s,r,'same','seed',time(1)));const e=journey(d.s,3,right);assert.equal(e.id,'life-water-cafe');assert.notEqual(e.trace[0].id,a.trace[0].id);});
test('uncertain learner receives contextual guidance and an unspoiled final application, next day different situation',()=>{const a=journey(initial(r),0,()=> 'not_sure');assert.equal(a.trace.length,3);assert.deepEqual(a.trace.map(x=>x.hint),[0,1,0]);assert.equal(a.result.status,'needs-revisit');const b=journey(a.s,0,()=> 'not_sure');assert.equal(b.id,'life-social-door');const c=journey(b.s,1,()=> 'not_sure');assert.equal(c.id,'life-water-cafe');assert.deepEqual(c.trace.map(x=>x.hint),[0,1,0]);});
test('guided correct is not independent and cannot unlock linked destination',()=>{const a=journey(initial(r),0,(q,run)=>run.cursor===0?'not_sure':run.hint?right(q):'not_sure');assert.notEqual(a.result.status,'independent-practice');const nextRun=start(a.s,r,'next','seed',time(0));assert.equal(nextRun.run.journeyId,'life-social-door');});
test('all experience routes close within scenario; guidance never counted as unaided',()=>{let n=0;for(const j of EXPERIENCE_JOURNEYS){function walk(events=[]){const id=nextExperienceStep(j,events);if(!id){assert.equal(events.at(-1).itemId,j.closing);assert.ok(events.length<=3);n++;return;}for(const outcome of ['correct','incorrect','not_sure'])for(const hintLevel of [experienceHint(j,id,events),3])walk([...events,{itemId:id,outcome,hintLevel,occurredAt:time(0)}]);}walk();}assert.ok(n>1000);});

test('two unresolved alternatives stop the repetition loop rather than manufacture progress',()=>{let s=initial(r);for(const day of [0,1]){for(let n=0;n<2;n++)s=journey(s,day,()=> 'not_sure').s;}assert.throws(()=>start(s,r,'loop','seed',time(2)));assert.throws(()=>start(s,r,'loop-later','seed',time(30)));});

test('a miss in the teaching step does not expose the final application answer before a response',()=>{
 const a=journey(initial(r),0,(q,run)=>run.cursor<2?'not_sure':right(q));
 assert.deepEqual(a.trace.map(x=>x.hint),[0,1,0]);
 assert.equal(a.result.status,'independent-practice');
 assert.equal(a.s.history[0].events.at(-1).hintLevel,0);
});
