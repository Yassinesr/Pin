import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bank} from '../build/packages/learning-engine/contexts.js';
import {level,suggest,respond,lengthFor,localTip,validTalk} from '../build/packages/learning-engine/dialogue.js';
import {surface,diagnose,quality,contour} from '../build/apps/web/pronunciation.js';
test('pronunciation signals use sandhi and decline silent, clipped and uncertain recordings',()=>{
 assert.deepEqual(surface('你好').map(x=>x.tone),[2,3]);
 assert.deepEqual(surface('不是').map(x=>x.tone),[2,4]);
 assert.equal(surface('一杯')[0].tone,4);
 assert.ok(quality(new Float32Array(5000)));assert.ok(quality(new Float32Array(4000).fill(1)));
 const tone=Float32Array.from({length:16000},(_,i)=>.3*Math.sin(2*Math.PI*(130*i/16000+38*(i/16000)**2)));
 const pitch=contour(tone,0,1);assert.equal(pitch.length,6);assert.ok(pitch[5]>pitch[0]+3);
 const a={samples:tone,text:'买',spans:[{word:'买',start:0,end:1,conf:.99}]};
 assert.match(diagnose('买',a,a).html,/svg/);
 assert.match(diagnose('来',a).note,/initial/);
 assert.match(diagnose('美',a).note,/final/);
 assert.match(diagnose('买',{...a,spans:[]}).note,/Uncertain/);
});
test('all 1,500 level and prompt combinations sustain the planned turn count',()=>{
 for(let n=0;n<6;n++)bank.roles.forEach(([,prompt,model],i)=>{
  const h=[];let q=prompt;
  for(let j=0;j<lengthFor(n);j++){h.push({q,a:model});q=respond(i,n,h);assert.ok(q?.length)}
 });
 assert.match(respond(0,3,[{a:'大杯多少钱'}]),/二十八/);
 assert.match(localTip([{a:'我要一个拿铁'}]),/杯/);
 assert.match(respond(0,3,[{a:'我要一杯拿铁'},{a:'中杯就行'}]),/冰/);
 assert.equal(respond(1,1,[{q:'要糖吗？',a:'没听清'}]),'要糖吗？');
});
test('only spoken attempts change oral difficulty and due prompts return',()=>{
 const time=Date.now(),m={id:0,at:new Date(time).toISOString(),level:1,turns:3,help:0,easy:true,spoken:3};
 assert.ok(validTalk([m]));assert.ok(!validTalk([{...m,spoken:4}]));
 assert.equal(level(Array(4).fill(m),1),2);
 assert.equal(level(Array(4).fill({...m,spoken:0}),1),1);
 assert.equal(level(Array(2).fill({...m,easy:false}),1),0);
 assert.notEqual(suggest([m],0,time),0);assert.equal(suggest([m],0,time+8*86400000),0);
});
