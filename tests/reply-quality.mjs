// Behavioral checks for productive follow-ups. Run after compiling the app.
// The count measures working behaviors, never learning or product quality.
import assert from 'node:assert/strict';
import * as engine from '../build/packages/learning-engine/encounters.js';
import * as ui from '../build/apps/web/follow-up.js';
import {courseRelease} from '../build/packages/learning-engine/course.js';
import {adaptiveCompleteRelease} from '../build/packages/learning-engine/adaptive-complete-release.js';
import {initial,eligibleObservations} from '../build/packages/learning-engine/session.js';
import {validateSnapshot} from '../build/packages/local-storage/backup.js';
import {scenes} from '../build/packages/learning-engine/scene-library.js';
import {turn} from '../build/packages/learning-engine/continuations.js';
const at='2026-01-10T10:00:00Z',r=courseRelease(adaptiveCompleteRelease);
const entry=engine.continueScene(engine.updateEntry(engine.beginScene(initial(r),'sample','coffee',at),
 {phase:'example',first:'match',plays:1,attempts:1,response:'thought'}),'more');
const compared=engine.continueScene(entry,'compare');
const checkState=s=>validateSnapshot(JSON.parse(JSON.stringify(s)),r);
const render=(s,recorded=false)=>ui.followUp(s,engine.active(s),false,()=>recorded?'a.mp3':undefined);
let passed=0,attempted=0;
function check(title,fn){
 attempted++;
 try{fn();console.log('PASS',title);passed++}catch(e){console.log('FAIL',title,e.message.slice(0,130))}
}
check('No accidental answer reveal for any follow-up',()=>{
 for(const {id} of scenes)for(const round of [2,3])for(const variation of round===2?[false]:[true,false]){
  const s=engine.updateEntry(entry,{scene:id,continuation:{round,variation,compared:false,help:false}});
  assert(!render(s,true).includes(turn(id,round,variation)[2]));
  const after=render(engine.continueScene(s,'compare'),true);
  assert.match(after,/utterance own/);
  assert(after.replaceAll('，','').includes(turn(id,round,variation)[2].replaceAll('，','')));
 }
});
check('Local Mandarin only, excluding cloud and Cantonese voices',()=>{
 const voices=[{lang:'zh-CN',localService:false},{lang:'zh-HK',localService:true},{lang:'zh-CN',localService:true}];
 assert.equal(ui.localMandarin(voices),voices[2]);
 assert.equal(ui.localMandarin(voices.slice(0,2)),undefined);
 assert.equal(ui.localMandarin([{lang:'en-US',localService:true}]),undefined);
});
check('Unrecorded question offers labelled device voice and retains text',()=>{
 globalThis.speechSynthesis={getVoices:()=>[{lang:'zh-CN',localService:true}]};
 try{
  assert.match(render(entry),/device voice/i);
  assert.match(render(entry),/在这儿喝还是带走/);
  assert.doesNotMatch(render(entry,true),/device voice/i);
  assert.doesNotMatch(render(engine.updateEntry(entry,{mode:'quiet'})),/device voice/i);
 }finally{delete globalThis.speechSynthesis}
});
check('Exact wording feedback handles punctuation and meaningful differences',()=>{
 assert.equal(ui.compareWording(' 不用了，谢谢！','不用了谢谢'),'same');
 assert.equal(ui.compareWording('在这儿喝','我带走'),'different');
 assert.equal(ui.compareWording('。','我带走'),'empty');
 assert.equal(ui.compareWording('要','不要'),'different');
});
check('Try a written reply before seeing an example in any mode',()=>{
 for(const mode of ['listen','quiet','speak']){
  assert.match(render(engine.updateEntry(entry,{mode})),/textarea/);
  assert.doesNotMatch(render(engine.updateEntry(compared,{mode})),/textarea/);
 }
});
check('Optional recording only during spoken practice',()=>{
 assert.match(render(engine.updateEntry(entry,{mode:'speak'})),/record my reply/i);
 for(const mode of ['quiet','listen'])assert.doesNotMatch(render(engine.updateEntry(entry,{mode})),/record my reply/i);
});
check('Remember a request for practice without persisting text or adding scores',()=>{
 const saved=checkState(engine.queueReply(compared,at));
 assert.deepEqual(saved.journal.replies,[{scene:'coffee',round:2,at}]);
 assert.deepEqual(engine.queueReply(saved,at).journal.replies,saved.journal.replies);
 assert.deepEqual(eligibleObservations(saved,r),[]);
 assert.throws(()=>engine.queueReply(entry,at));
 assert.equal(engine.removeReply(saved,'coffee',2).journal.replies.length,0);
});
check('Reject invalid or duplicate review entries on import',()=>{
 const ref={scene:'coffee',round:2,at};
 for(const replies of [[ref,ref],[{...ref,round:4}],[{...ref,at:'never'}],[{...ref,scene:'absent'}],[{...ref,text:'private'}]])
  assert.throws(()=>checkState({...entry,journal:{...entry.journal,replies}}));
});
check('Change the closing wording in recall, keep the original answer private',()=>{
 const third=engine.continueScene(engine.continueScene(compared,'more'),'compare');
 const saved=engine.queueReply(engine.editPersonal(third,'coffee',{third:'private-version'},at),at);
 const question=engine.reviewQuestion(saved.journal.replies[0]);
 assert.equal(question,turn('coffee',3,true)[0]);
 assert(!question.includes('private-version'));
 const changed=engine.updateEntry(third,{continuation:{...third.journal.active.continuation,variation:true}});
 assert.equal(engine.reviewQuestion(engine.queueReply(changed,at).journal.replies[0]),turn('coffee',3,false)[0]);
});
console.log('Verified '+passed+' of '+attempted);
console.log(passed);
if(process.argv.includes('--require-all')&&passed!==attempted)process.exitCode=1;
