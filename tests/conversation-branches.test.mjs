import test from 'node:test';
import assert from 'node:assert/strict';
import {courseRelease} from '../build/packages/learning-engine/course.js';
import {adaptiveCompleteRelease} from '../build/packages/learning-engine/adaptive-complete-release.js';
import {initial,eligibleObservations} from '../build/packages/learning-engine/session.js';
import {branches,tips} from '../build/packages/learning-engine/branches.js';
import {scenes} from '../build/packages/learning-engine/scene-library.js';
import {turn,matchesBranch,replyField} from '../build/packages/learning-engine/continuations.js';
import {active,beginScene,continueScene,updateEntry,editPersonal,queueReply,removeReply,rateReply,reviewTurn,hasReply} from '../build/packages/learning-engine/encounters.js';
import {validateSnapshot,exportBackup,importBackup} from '../build/packages/local-storage/backup.js';
import {followUp,savedReplies} from '../build/apps/web/follow-up.js';
const release=courseRelease(adaptiveCompleteRelease),at='2026-12-01T10:00:00.000Z';
const load=s=>validateSnapshot(JSON.parse(JSON.stringify(s)),release);
const next=(s,action,guess)=>load(continueScene(s,action,guess));
const ask=(scene='coffee')=>next(updateEntry(beginScene(initial(release),'one',scene,at),
 {phase:'example',first:'match',attempts:1,plays:1,response:'thought'}),'more');
const render=s=>followUp(s,active(s),false,()=>undefined);
test('all scenes offer distinct paths, a matching closing and a compatible return without new evidence',()=>{
 assert.deepEqual(Object.keys(branches).sort(),scenes.map(s=>s.id).sort());
 for(const {id} of scenes){
  const b=branches[id],s=ask(id);
  assert(tips[id]?.length>20,id);
  assert(!render(s).includes('How these replies differ'));
  assert(render(next(next(s,'support'),'compare')).includes('class="reply-guide" open'));
  for(const phrase of [b.reply,...b.aliases])assert(matchesBranch(id,phrase),id+' '+phrase);
  assert.equal(matchesBranch(id,turn(id,2)[2]),false,id);
  const choice=next(s,'compare',b.reply),spoken=next(next(s,'compare'),'switch');
  assert.deepEqual(choice,spoken);
  assert.equal(active(next(choice,'switch')).continuation.branch,undefined);
  const closing=next(choice,'more');
  assert.equal(active(closing).continuation.branch,true);
  assert.notEqual(b.closing[0],turn(id,3)[0]);
  assert.notEqual(b.closing[0],b.reworded[0]);
  assert(render(closing).includes(b.closing[0]));
  assert(!render(closing).includes('utterance own'));
  const done=next(closing,'compare');
  assert(render(done).includes(b.closing[2]));
  const saved=load(queueReply(done,at)),ref=saved.journal.replies[0];
  assert.deepEqual(reviewTurn(ref),[...b.reworded,...b.closing.slice(2)]);
  assert.deepEqual(eligibleObservations(saved,release),[]);
 }
});
test('complete phrases can include politeness, uncertainty never triggers a keyword match',()=>{
 assert(matchesBranch('coffee',' 我在这儿喝，谢谢！ '));
 assert(matchesBranch('building','我不在家'));
 for(const text of ['我在家','还不知道我在不在家','我不在家吗？','我不在家才怪',''])assert(!matchesBranch('building',text));
 for(const text of ['不在这里喝','不要堂食','在这里喝还是带走','我带走','来杯美式'])assert(!matchesBranch('coffee',text));
 const raw='我想坐窗边，<b>private</b>';
 const compared=next(ask(),'compare',raw);
 assert(!JSON.stringify(compared).includes('private'));
 assert.equal(active(compared).continuation.branch,undefined);
 assert.equal(active(next(compared,'switch')).continuation.branch,true);
});
test('a retry hides the model, retains the chosen closing, and a fresh second reply can change direction',()=>{
 const first=ask(),choice=next(next(first,'support'),'compare','堂食');
 assert.throws(()=>next(first,'switch'));assert.throws(()=>next(first,'retry'));
 const reset=next(choice,'retry');
 assert.deepEqual(reset,first);
 assert(!render(reset).includes('reply-paths'));
 const other=next(next(reset,'compare','带走'),'more');
 assert.equal(active(other).continuation.branch,undefined);
 const last=next(choice,'more');
 assert.throws(()=>next(last,'switch'));
 assert.deepEqual(next(next(next(last,'support'),'compare'),'retry'),last);
 assert.equal(replyField(3,true),'alternate');
});
test('reviews and personal replies keep each closing separate through backup and retirement',async()=>{
 const a=next(ask(),'compare'),b=next(a,'switch');
 assert.deepEqual(queueReply(a,at).journal.replies,queueReply(b,at).journal.replies);
 const third=next(next(b,'more'),'compare');
 const mine=load(editPersonal(third,'coffee',{third:'原来的回答',alternate:'新的回答'},at));
 assert(render(mine).includes('新的回答'));assert(!render(mine).includes('原来的回答'));
 const both=savedReplies(mine,'coffee');
 for(const text of ['原来的回答','新的回答',turn('coffee',3)[0],branches.coffee.closing[0]])assert(both.includes(text));
 const ref={scene:'coffee',round:3,at};
 const s=load(queueReply({...mine,journal:{...mine.journal,replies:[ref]}},at));
 assert.equal(s.journal.replies.length,2);
 assert.deepEqual(await importBackup(await exportBackup(s,release),release),s);
 assert(hasReply(s,'coffee',active(s).continuation));
 assert.deepEqual(removeReply(s,'coffee',3,true).journal.replies,[ref]);
 assert.deepEqual(removeReply(s,'coffee',3).journal.replies,[{...ref,branch:true}]);
 const due=load({...s,journal:{...s.journal,replies:[ref,{...ref,branch:true,step:2}]}});
 assert.deepEqual(rateReply(due,due.journal.replies[1],true,'2026-12-09T10:00:00.000Z').journal.replies,[ref]);
});
test('reject invalid branch state and preserve older profiles',()=>{
 const s=ask(),j=s.journal;
 for(const branch of [false,1,'anything',true])assert.throws(()=>load(updateEntry(s,{continuation:{...active(s).continuation,branch}})));
 for(const ref of [{scene:'coffee',at,round:2,branch:true},{scene:'coffee',at,round:3,branch:'other'}])
  assert.throws(()=>load({...s,journal:{...j,replies:[ref]}}));
 assert.throws(()=>load(editPersonal(s,'coffee',{alternate:'a'.repeat(241)},at)));
 assert.deepEqual(load(s),s);
});

import {followUpDrills,keyDrill} from '../build/apps/web/encounter.js';
import {sceneTargets,scenePlan} from '../build/packages/learning-engine/scene-plan.js';
import {hasProgress} from '../build/packages/local-storage/backup.js';
import {practiceLevel} from '../build/packages/learning-engine/placement.js';
import {requestsRepeat,conversationLevel} from '../build/packages/learning-engine/dialogue.js';

test('unknown typed replies require an explicit choice even after a backup round trip',async()=>{
 for(const text of ['我不想带走。','我想在店里喝。']){
  assert.equal(active(next(ask(),'compare',text)).continuation.branch,true);
 }
 const s=next(ask(),'compare','可以在这儿喝吗？');
 assert.equal(active(s).continuation.undecided,true);
 assert.doesNotMatch(render(s),/aria-pressed="true"|Next question|Hear reply/);
 assert.equal((render(s).match(/Continue with/g)??[]).length,2);
 assert.throws(()=>next(s,'more'));
 assert.equal(active(next(next(s,'original'),'more')).continuation.branch,undefined);
 assert.equal(active(next(next(s,'switch'),'more')).continuation.branch,true);
 assert.deepEqual(next(s,'retry'),ask());
 assert.deepEqual(await importBackup(await exportBackup(s,release),release),s);
 assert.throws(()=>load(updateEntry(s,{continuation:{...active(s).continuation,branch:true}})));
});

test('all scenes adapt optional recall to help and chosen path without creating scored events',()=>{
 for(const scene of scenes){
  const {id}=scene,first=ask(id),plain=next(next(first,'compare'),'more');
  assert.equal(followUpDrills(active(plain),false),'');
  const supported=next(next(next(first,'support'),'compare'),'more');
  const onlySecond=followUpDrills(active(supported),false);
  assert(onlySecond.includes(turn(id,2)[0]),id);
  const both=next(next(supported,'support'),'compare');
  assert(followUpDrills(active(both),false).includes(turn(id,3,true)[0]),id);
  const other=next(next(first,'compare',branches[id].reply),'more');
  assert(followUpDrills(active(other),false).includes(turn(id,3,true,true)[0]),id);
  assert.deepEqual(eligibleObservations(both,release),[]);
  const {items}=sceneTargets(release,scene);
  if(!items.some(q=>q.stimulus===scene.key)){
   const plan=scenePlan(release,{id,support:true,familiar:false,listening:false},[],[],24,5);
   assert.equal(plan.selected[0].id,'exchange-'+id,id);
  }
  if(items.length===1||!items.some(q=>q.stimulus===scene.key)){
   const drill=keyDrill(release,scene,false);
   assert(drill.includes(scene.key)&&drill.includes(scene.meaning),id);
  }
 }
});

test('empty journals do not block restore, independent activities do',()=>{
 const s=initial(release);
 assert(!hasProgress({...s,journal:{visits:[],personal:[]}}));
 for(const key of ['contexts','speaking','talk','retrieval','rehearsals','hanziFollowUps']){
  assert(hasProgress({...s,preferences:{[key]:[{}]}}),key);
 }
 assert(hasProgress({...s,preferences:{placement:{at}}}));
 assert(hasProgress(ask()));
});

test('clarification is separate from a reply and unobserved levels are estimates',()=>{
 for(const q of ['我没听懂，请重复。','请再说一遍','没听清','能不能再说一次？'])assert(requestsRepeat(q),q);
 for(const a of ['以后再说','我想喝水','请重复一遍，我要咖啡'])assert(!requestsRepeat(a),a);
 const placement={at,base:3,skills:{}},state={...initial(release),preferences:{placement}};
 assert.deepEqual(practiceLevel(state,release,[],'listening'),{band:3,estimated:true});
 assert(conversationLevel([],3).estimated);
 const contexts=Array.from({length:6},(_,id)=>({id,band:3,skill:'listening',at:'2026-12-02T00:00:00Z',correct:true,help:false,ms:1000}));
 state.preferences.contexts=contexts;
 assert(!practiceLevel(state,release,[],'listening').estimated);
 assert(practiceLevel(state,release,[],'speaking').estimated);
});

import {reviewExamples} from '../build/packages/learning-engine/encounters.js';
import {pronunciation} from '../build/apps/web/onboarding.js';
import {sceneReading} from '../build/apps/web/scene-readings.js';

test('silent and unfamiliar replies preserve both valid answers across the catalog',()=>{
 for(const {id} of scenes){
  const ref={scene:id,round:2,at},both=[turn(id,2),turn(id,2,false,true)];
  for(const attempt of ['','不太确定，我想想。'])assert.deepEqual(reviewExamples(ref,attempt),both,id);
  for(const line of both)assert.deepEqual(reviewExamples(ref,line[2]),[line],id);
  for(const alt of [true,false]){
   const closing={...ref,round:3,...(alt?{branch:true}:{})};
   assert.deepEqual(reviewExamples(closing),[reviewTurn(closing)]);
  }
 }
});

test('all authored readings survive reuse and all follow-up 儿 lines have explicit readings',()=>{
 for(const s of scenes){
  assert.equal(sceneReading(s.prompt),s.reading,s.id);
  assert.equal(sceneReading(s.reply),s.sound,s.id);
  for(const alt of [false,true])for(const [q,,a] of [turn(s.id,2,false,alt),turn(s.id,3,false,alt),turn(s.id,3,true,alt)]){
   for(const text of [q,a]){
    assert.equal(pronunciation(text,false),'');
    if(text.includes('儿')){
     assert(sceneReading(text),text);
     assert.doesNotMatch(pronunciation(text,true),/ ér\b| ér[.?, ]/u);
    }
   }
  }
 }
 assert.match(pronunciation('哪儿不懂？',true),/Nǎr bù dǒng/);
 assert.match(pronunciation('在这儿喝。',true),/zhèr/);
 assert.equal(sceneReading('女儿'),undefined);
});

test('whole requests for clarification preserve the turn, mixed replies and unrelated answers count',()=>{
 for(const line of ['我没听懂，请重复。','请说慢一点。','你能再说一遍吗？','可以再说一遍吗？','请您再说一遍。','请再说一遍。','对不起，请重复。','麻烦您再说一遍。','我没有听清楚。','我没听清。','说慢一点，谢谢。','能再讲一次吗？']){
  assert(requestsRepeat(line),line);
 }
 for(const line of ['谢谢','慢一点开车','明天再说','请再说一遍，我要一杯茶','请说慢一点，我要咖啡','我没听懂最后一个词','以后再说吧','没问题']){
  assert(!requestsRepeat(line),line);
 }
});
