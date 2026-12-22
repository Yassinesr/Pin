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
