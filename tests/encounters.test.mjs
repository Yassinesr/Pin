import test from 'node:test';
import assert from 'node:assert/strict';
import {courseRelease} from '../build/packages/learning-engine/course.js';
import {adaptiveCompleteRelease} from '../build/packages/learning-engine/adaptive-complete-release.js';
import {initial,item,draft,confirm,next,finish,draftTiles,acknowledgeIntroduction,introductionPending,eligibleObservations} from '../build/packages/learning-engine/session.js';
import {beginScene,active,updateEntry,strengthen,returnToScene,endScene,editPersonal,related,recommendScene,evidence} from '../build/packages/learning-engine/encounters.js';
import {sceneById} from '../build/packages/learning-engine/scene-library.js';
import {changePreferences} from '../build/packages/learning-engine/preferences.js';
import {validateSnapshot,exportBackup,importBackup} from '../build/packages/local-storage/backup.js';
const r=courseRelease(adaptiveCompleteRelease),day1='2026-01-01T10:00:00Z',day2='2026-01-10T11:00:00Z';
const ok=s=>validateSnapshot(JSON.parse(JSON.stringify(s)),r);
const first=()=>ok(beginScene(initial(r),'one','coffee',day1));
const engage=(s,patch={})=>ok(updateEntry(s,{phase:'example',plays:1,first:'match',attempts:1,response:'thought',...patch}));
function practice(state,time){
 let s=ok(strengthen(state,r,time));
 while(s.run.stage==='practice'){
  if(introductionPending(s.run))s=ok(acknowledgeIntroduction(s,r));
  const q=item(r,s.run.plan[s.run.cursor]);
  s=ok(q.kind==='construction'?draftTiles(s,r,q.acceptedOrders[0]):draft(s,s.run.plan[s.run.cursor].options.indexOf(q.answer)));
  s=ok(confirm(s,r,s.run.id+s.run.cursor,time));
  s=ok(returnToScene(next(s,r,time)));
 }
 assert.equal(active(s).phase,'return');
 return ok(endScene(ok(updateEntry(s,{phase:'ending',rating:'remembered'}))));
}
test('old schema, support history, independent topic recognition and return on a later visit',async()=>{
 const legacy=initial(r);assert.deepEqual(ok(legacy),legacy);
 const firstVisit=practice(engage(first(),{transcript:true,response:'shown'}),day1);
 assert.equal(firstVisit.journal.visits.length,1);
 assert.equal(recommendScene(firstVisit,r,day2).id,'coffee');
 const second=practice(engage(ok(beginScene(firstVisit,'two','coffee',day2))),day2);
 const messages=evidence(second,second.journal.visits[1]).join(' ');
 assert.match(messages,/Last time you opened/);assert.match(messages,/day or more/);
 assert.equal(related(second,sceneById('coffee')).reply,'不用了谢谢');
 assert.deepEqual(await importBackup(await exportBackup(second,r),r),second);
 assert.throws(()=>endScene(second));
 assert.throws(()=>ok({...second,journal:{...second.journal,visits:[...second.journal.visits,second.journal.visits[0]]}}));
});
test('saving, editing and deleting a personal example is independent of objective evidence',()=>{
 let s=ok(editPersonal(first(),'coffee',{saved:true,example:'<example>',challenge:'used'},day1));
 assert.equal(eligibleObservations(s,r).length,0);
 assert.equal(initial(r).journal,undefined);
 assert.throws(()=>ok(editPersonal(s,'coffee',{example:'x'.repeat(241)},day1)));
 s=ok(editPersonal(s,'coffee',{example:'不用谢谢'},day1));
 assert.equal(s.journal.personal.length,1);
 assert.equal(ok(editPersonal(s,'coffee',null,day2)).journal.personal.length,0);
});
test('quiet, interrupted and early-ended sessions cannot invent completed conversations',()=>{
 let s=beginScene(changePreferences(initial(r),{sound:'quiet'}),'quiet','coffee',day1);
 assert.throws(()=>engage(s));
 s=engage(s,{plays:0});
 const saved=ok(strengthen(s,r,day1));
 assert(!saved.run.plan.some(p=>item(r,p).modality==='audio'));
 assert.deepEqual(ok(saved),saved);
 const ended=ok(returnToScene(finish(saved,day1)));
 assert.equal(active(ended),undefined);
 assert.equal(ended.journal.visits.length,0);
 assert.equal(ended.completedPracticeDates.length,0);
});
