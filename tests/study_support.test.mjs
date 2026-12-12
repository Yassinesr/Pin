// Learning audit 2026-12-11: attempt before help (C1). Support never states the answer or glosses word by word.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {cueLevels,answerText,classifyItem} from '../build/packages/learning-engine/content.js';
import {adaptiveCompleteRelease as r} from '../build/packages/learning-engine/adaptive-complete-release.js';
import * as E from '../build/packages/learning-engine/session.js';
const at='2026-12-11T10:00:00.000Z';
function practiceWithCue(){let s=E.start(E.initial(r),r,'run','seed',at,[],'sentence');for(let i=0;i<40&&s.run;i++){if(s.run.stage!=='practice')break;if(E.introductionPending(s.run)){s=E.acknowledgeIntroduction(s,r);continue;}const q=E.item(r,s.run.plan[s.run.cursor]);if(!s.run.feedback&&cueLevels(q).length&&s.run.hint===0)return s;s=s.run.feedback?E.next(s,r,at):E.confirm(E.draft(s,'not_sure'),r,'x'+i,at);}return null;}
test('no learner-visible cue states the answer or is a word-by-word gloss',()=>{for(const q of r.items){const hints=q.hints??[];for(const l of cueLevels(q)){const h=hints[l-1];assert.notEqual(h.trim(),String(answerText(q)).trim(),q.id);assert.ok(!(q.options??[]).includes(h),q.id);assert.doesNotMatch(h,/(^|;\s*)\S+ = /,q.id);}}});
test('every hinted practice item keeps at least one sentence-level cue',()=>{for(const q of r.items.filter(q=>q.hints?.length&&q.bank==='practice'&&['sentence','grammar','construction'].includes(q.kind)))assert.ok(cueLevels(q).length>=1,q.id);});
test('help is available only after Not sure, and clears the draft for a fresh attempt',()=>{let s=practiceWithCue();assert.ok(s,'found practice item with cue');assert.throws(()=>E.reveal(s,r),/Not sure first/);assert.throws(()=>E.reveal(E.draft(s,0),r),/Not sure first/);const after=E.reveal(E.draft(s,'not_sure'),r);assert.ok(after.run.hint>0);assert.equal(after.run.draft,null);assert.equal(after.run.events.length,s.run.events.length);});
test('Show the answer records a neutral Not sure, never correct with help',()=>{let s=practiceWithCue();assert.throws(()=>E.showAnswer(s,r,'e1',at));const done=E.showAnswer(E.draft(s,'not_sure'),r,'e1',at);const e=done.run.events.at(-1);assert.equal(e.outcome,'not_sure');assert.equal(e.hintLevel,0);assert.equal(done.run.feedback,true);});
test('an assisted correct answer is never rated by the scheduler',()=>{let s=practiceWithCue();s=E.reveal(E.draft(s,'not_sure'),r);const q=E.item(r,s.run.plan[s.run.cursor]);const v=s.run.plan[s.run.cursor].options.indexOf(q.answer);s=E.confirm(E.draft(s,v),r,'e2',at);assert.equal(s.run.events.at(-1).outcome,'correct');assert.ok(s.run.events.at(-1).hintLevel>0);assert.equal([...E.cards(s,r).values()].length,0);});
import {independence} from '../build/packages/learning-engine/study-support.js';
import {changePreferences,validPlanCue} from '../build/packages/learning-engine/preferences.js';
import {validateSnapshot} from '../build/packages/local-storage/backup.js';
const ev=(o)=>({mode:'practice',firstAttempt:true,outcome:'correct',hintLevel:0,occurredAt:'2026-12-01T10:00:00.000Z',...o});
test('"on your own" needs unhinted correct answers on two separate days',()=>{
 assert.equal(independence([]).status,'none');
 assert.equal(independence([ev({outcome:'incorrect'})]).status,'attempted');
 assert.equal(independence([ev({outcome:'not_sure'})]).status,'attempted');
 assert.equal(independence([ev({hintLevel:1})]).status,'with-help');
 assert.equal(independence([ev({}),ev({occurredAt:'2026-12-01T11:00:00.000Z'})]).status,'once');
 assert.equal(independence([ev({}),ev({occurredAt:'2026-12-03T11:00:00.000Z'})]).status,'independent');
 assert.equal(independence([ev({}),ev({occurredAt:'2026-12-03T11:00:00.000Z',outcome:'not_sure'})]).status,'once');
 assert.equal(independence([ev({}),ev({occurredAt:'2026-12-03T11:00:00.000Z',mode:'first_look'})]).status,'once');
});
test('practice cue is optional, short, and survives backup validation',()=>{
 assert.ok(validPlanCue(null));assert.ok(validPlanCue('after breakfast'));assert.ok(!validPlanCue(''));assert.ok(!validPlanCue(' padded'));assert.ok(!validPlanCue('x'.repeat(61)));
 const s=changePreferences(E.initial(r),{planCue:'after breakfast'});assert.equal(s.preferences.planCue,'after breakfast');
 assert.throws(()=>changePreferences(E.initial(r),{planCue:'x'.repeat(61)}));
 assert.doesNotThrow(()=>validateSnapshot(s,r));
 assert.throws(()=>validateSnapshot({...s,preferences:{...s.preferences,planCue:42}},r));
});
import {CHOOSE,BUILD,LISTEN,TONES,recordingManifest} from '../build/packages/learning-engine/study-additions.js';
import {APPROVED_RECORDINGS} from '../build/packages/learning-engine/audio-approved.generated.js';
test('production and building items are additive, valid and draft',()=>{
 const add=r.items.filter(q=>/-(produce|build)$/.test(q.id));assert.equal(add.length,CHOOSE.length+BUILD.length);
 for(const q of add){assert.equal(q.bank,'practice');assert.equal(q.modality,'written');const src=r.items.find(x=>x.family===q.family&&x.kind==='sentence');assert.ok(src,q.id);}
 for(const q of add.filter(q=>q.kind==='grammar')){assert.match(q.options[q.answer],/\p{Script=Han}/u);assert.equal(new Set(q.options).size,4);}
});
test('every build accepts its intended order and rejects the extra tile order',()=>{for(const b of BUILD){const q=r.items.find(x=>x.id.endsWith('-build')&&x.stimulus===`Build: ${b.en}`);assert.ok(q,b.source);assert.equal(classifyItem(q,[...b.order]),'correct');}});
test('listening placeholders exist in two practice voices and stay hidden until approved',()=>{
 const audio=r.items.filter(q=>q.modality==='audio'&&q.recordingId?.startsWith('pin-'));assert.equal(audio.length,(LISTEN.length+TONES.length)*2);
 for(const q of audio){assert.ok(['A','B'].includes(q.voice));assert.equal(q.bank,'practice');assert.equal(q.audioStatus,APPROVED_RECORDINGS[q.recordingId]?'approved':'draft');}
 assert.equal(recordingManifest(r).length,audio.length);
 if(!Object.keys(APPROVED_RECORDINGS).length){assert.throws(()=>E.start(E.initial(r),r,'run','seed',at,[],'listening'),/No eligible/);}
});
test('an approved recording makes its listening item available',()=>{
 const id='pin-listen-s1-practice-001-A';const approved={...r,items:r.items.map(q=>q.recordingId===id?{...q,audioStatus:'approved'}:q)};
 const s=E.start(E.initial(approved),approved,'run','seed',at,[id],'listening');assert.ok(s.run);
 assert.equal(s.run.focus,'listening');/* without approval the same call throws No eligible local items (test above) */
});

test('water prompts withhold direct glosses and punctuation-only answers',()=>{
 for(const id of ['life-water-home-open','life-water-home-help']){
  const question=r.items.find(item=>item.id===id);
  assert.deepEqual(cueLevels(question),[2]);
  assert.equal(E.nextCue(question,0),2);
  assert.equal(E.nextCue(question,1),null);
 }
});

test('guided transfer survives backup without becoming assessment evidence',async()=>{
 const {exportBackup,importBackup}=await import('../build/packages/local-storage/backup.js');
 const onboarding={guided:true,focus:'reading',level:'everyday',step:'done',transfer:true,
   firstExampleAnswer:3,answer:2,revisitAfter:at,revisited:true,revisitAnswer:1};
 const state=changePreferences(E.initial(r),{onboarding,pinyin:true});
 const restored=await importBackup(await exportBackup(state,r),r);
 assert.deepEqual(restored.preferences.onboarding,onboarding);
 assert.deepEqual(E.eligibleObservations(restored,r),[]);
 assert.equal(E.cards(restored,r).size,0);
});

test('legacy guided profiles remain valid and impossible transfer answers are rejected',()=>{
 const legacy={guided:true,focus:'reading',level:'everyday',step:'done',answer:0,revisitAfter:at,revisited:true};
 const load=patch=>validateSnapshot(changePreferences(E.initial(r),{onboarding:{...legacy,...patch}}),r);
 assert.doesNotThrow(()=>load({}));
 for(const patch of [{transfer:true},{firstExampleAnswer:2},{revisitAnswer:4},
   {revisitAnswer:1,revisited:false},{transfer:true,firstExampleAnswer:-1},{revisitAnswer:'1'}]){
   assert.throws(()=>load(patch),/Invalid onboarding progress/);
 }
});

test('spoken tā does not require guessing which pronoun was written',()=>{
 const items=r.items.filter(q=>q.recordingId?.startsWith('pin-listen-s1-practice-004-'));
 assert.equal(items.length,2);
 for(const q of items){
  assert.equal(q.options[q.answer],'At the hospital.');
  assert.ok(q.options.every(o=>!/^s?he /i.test(o)));
 }
});

import {rehearsalQueue,rateRecall} from '../build/packages/learning-engine/rehearsal.js';
test('missed sentence recall spaces self-ratings and keeps them out of scored history',async()=>{
 const {exportBackup,importBackup}=await import('../build/packages/local-storage/backup.js');
 let s=E.confirm(E.draft(practiceWithCue(),'not_sure'),r,'missed-sentence',at);
 const day=86400000;
 const events=E.eligibleObservations(s,r);
 const queue=()=>rehearsalQueue(s,r).find(c=>c.event.id==='missed-sentence');
 assert.equal(queue().due,Date.parse(at)+day);
 assert.throws(()=>rateRecall(s,queue(),true,Date.parse(at)));
 for(const [remembered,days] of [[false,1],[true,3],[true,7],[true,null]]){
  const time=queue().due;
  s=changePreferences(s,{rehearsals:rateRecall(s,queue(),remembered,time)});
  s=await importBackup(await exportBackup(s,r),r);
  assert.deepEqual(E.eligibleObservations(s,r),events);
  assert.equal(queue()?.due,days?time+days*day:undefined);
 }
});
test('invalid rehearsal intervals and duplicated ratings cannot enter a profile',()=>{
 const mark={event:'a',step:1,at:Date.parse(at)};
 for(const rehearsals of [[mark,mark],[{...mark,step:7}],[{...mark,at:-1}],[null]]){
  assert.throws(()=>validateSnapshot(changePreferences(E.initial(r),{rehearsals}),r),/Invalid review history/);
 }
});
