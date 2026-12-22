import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {courseRelease} from '../build/packages/learning-engine/course.js';
import {adaptiveCompleteRelease} from '../build/packages/learning-engine/adaptive-complete-release.js';
import {scenes} from '../build/packages/learning-engine/scene-library.js';
import {changePreferences} from '../build/packages/learning-engine/preferences.js';
import {shuffled} from '../build/packages/learning-engine/shuffle.js';
import {sceneTargets} from '../build/packages/learning-engine/scene-plan.js';
import {startMix,item,initial,draft,confirm,next,closeReview,acknowledgeIntroduction,introductionPending,cards,finish} from '../build/packages/learning-engine/session.js';
import {validateSnapshot} from '../build/packages/local-storage/backup.js';
const r=courseRelease(adaptiveCompleteRelease);
const now='2026-01-01T10:00:00Z',later='2026-04-04T10:00:00Z';
const start=(id,state=initial(r),at=now,extra={})=>startMix(state,r,id,'test',at,[],undefined,{id,support:true,listening:false,familiar:false,...extra});
test('whole scene terms, intact quotations, exact indexed recordings and a relevant first item',()=>{
 const voices=JSON.parse(readFileSync('apps/web/reviewed-voices.json','utf8'));
 assert.equal(scenes.length,new Set(scenes.map(s=>s.id)).size);
 for(const scene of scenes){
  const {items,ids}=sceneTargets(r,scene);
  assert(items.length,scene.id);
  for(const word of items)assert([scene.prompt,scene.reply].some(t=>t.includes(word.stimulus)),scene.id+' '+word.stimulus);
  assert.equal(new Set([scene.topic,...scene.alternatives]).size,3);
  assert(voices[scene.prompt]&&voices[scene.reply],scene.id);
  const state=validateSnapshot(start(scene.id),r);
  assert(ids.includes(item(r,state.run.plan[0]).targetId));
  assert(state.run.plan.every(p=>item(r,p).bank==='practice'));
  assert.deepEqual(state.run.plan,validateSnapshot(JSON.parse(JSON.stringify(state)),r).run.plan);
 }
});
test('existing cards keep their schedule and overdue items get reserved before optional extras',()=>{
 let s=start('coffee');
 if(introductionPending(s.run))s=acknowledgeIntroduction(s,r);
 const q=item(r,s.run.plan[0]);
 assert.equal(q.stimulus,'糖');
 s=confirm(draft(s,s.run.plan[0].options.indexOf(q.answer)),r,'answered',now);
 assert.throws(()=>confirm(s,r,'again',now));
 s=closeReview(finish(s,now));
 const before=[...cards(s,r)];
 assert.equal(before.length,1);
 const resumed=validateSnapshot(start('guest',s,later),r);
 assert.deepEqual([...cards(resumed,r)],before);
 assert.equal(item(r,resumed.run.plan[1]).stimulus,'糖');
 assert.equal(start('guest',initial(r),later,{support:false,familiar:true}).run.plan.length,1);
 assert.throws(()=>validateSnapshot({...resumed,run:{...resumed.run,sceneId:'unknown'}},r));
});
test('positions across sessions are balanced and repeatable',()=>{
 for(const n of [2,3,4,6]){
  const input=Array.from({length:n},(_,i)=>i),counts=input.map(()=>0);
  for(let i=0;i<12000;i++){
   const seed='visit'+i+'coffee';
   const a=shuffled(input,seed);
   assert.deepEqual(a,shuffled(input,seed));
   assert.equal(new Set(a).size,n);
   counts[a.indexOf(0)]++;
  }
  assert(counts.every(c=>Math.abs(c-12000/n)<12000/n*.08),counts.join(','));
 }
});

test('a short listening session preserves audio reconstruction and the oldest due word',()=>{
 let s=start('coffee');
 if(introductionPending(s.run))s=acknowledgeIntroduction(s,r);
 const q=item(r,s.run.plan[0]);
 s=closeReview(finish(confirm(draft(s,s.run.plan[0].options.indexOf(q.answer)),r,'answer',now),now));
 s=changePreferences(s,{studyMinutes:1});
 for(const support of [false,true]){
  const plan=startMix(s,r,'return','test',later,[],undefined,{id:'coffee',support,listening:true,familiar:!support}).run.plan;
  assert.deepEqual(plan.map(p=>p.itemId),['exchange-coffee',q.id]);
 }
});
