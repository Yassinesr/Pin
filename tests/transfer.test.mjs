import {test} from 'node:test';
import assert from 'node:assert/strict';
import {schedule,queue,validRetrieval,day,pressure,memories} from '../build/packages/learning-engine/transfer.js';
import {courseRelease} from '../build/packages/learning-engine/course.js';
import {adaptiveCompleteRelease} from '../build/packages/learning-engine/adaptive-complete-release.js';
import {bank} from '../build/packages/learning-engine/contexts.js';
const r=courseRelease(adaptiveCompleteRelease);
const q=r.items.find(x=>x.kind==='recognition'&&x.bank==='practice'&&x.modality==='written'&&bank.examples[x.stimulus]?.length>2);
const time=Date.UTC(2026,9,1);
const event={itemId:q.id,targetId:q.targetId,mode:'practice',firstAttempt:true,outcome:'correct',occurredAt:new Date(time).toISOString()};
const attempt=(days,result='match',channel='recall')=>({word:q.stimulus,result,channel,ms:3000,at:new Date(time+days*day).toISOString()});
const memory=(...retrieval)=>memories({preferences:{retrieval}},r,[event])[0];
test('recognition does not infer production, and assessments never populate practice memory',()=>{
 assert.equal(memories({},r,[{...event,mode:'check'},{...event,firstAttempt:false}]).length,0);
 assert.equal(schedule(memory(),'recall').independent,0);
 assert.equal(queue([memory()],time,'quiet',()=>true)[0].channel,'recall');
 assert.equal(queue([memory(attempt(0))],time+1000,'listen',()=>true).length,0);
 assert.equal(queue([memory(attempt(0))],time+day/2,'quiet',()=>true)[0].channel,'apply');
});
test('no delayed credit for help, speech ratings, immediate repeats or other channels',()=>{
 const m=memory(attempt(0),attempt(.1),attempt(2,'help'),attempt(3,'self','say'));
 assert.equal(schedule(m,'recall').delayed,0);assert.equal(schedule(m,'say').independent,0);
 assert.equal(schedule(memory(attempt(0),attempt(1)),'recall').days,2.5);
 assert.equal(schedule(memory(attempt(0),attempt(1)),'recall').delayed,1);
 assert.equal(queue([m],time+4*day,'quiet',()=>true)[0].channel,'recall');
});
test('new evidence changes only relevant practice weights and rejects invalid history',()=>{
 const s={preferences:{retrieval:[attempt(0,'retry')]}};
 assert.ok(pressure(s,'construction')>0);assert.equal(pressure(s,'grammar'),0);
 assert.ok(validRetrieval(s.preferences.retrieval,r));
 for(const mark of [{...attempt(1),text:'private'},attempt(1,'match','say'),attempt(1,'self'),attempt(1,'match','apply'),{...attempt(0),ms:-1}])assert.equal(validRetrieval([mark],r),false);
});
