import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bank,words,modes,chooseContextItem,practiceBand,validContexts} from '../build/packages/learning-engine/contexts.js';
import {corpus,courseRelease} from '../build/packages/learning-engine/course.js';
import {adaptiveCompleteRelease} from '../build/packages/learning-engine/adaptive-complete-release.js';
test('course reach and attribution',()=>{
 const r=courseRelease(adaptiveCompleteRelease);
 const active=new Set(r.items.filter(q=>q.bank==='practice'&&q.kind==='recognition').map(q=>q.stimulus));
 console.log('Distinct active vocabulary',active.size);
 assert.ok(active.size>=5000);
 assert.equal(new Set(bank.pairs.map(a=>a[0])).size,15000);
 assert.equal(new Set(bank.roles.map(a=>a[1])).size,150);
 assert.ok(new Set(bank.frames.map(a=>a[1])).size>=300);
 for(const [w,,ids] of bank.frames)assert.ok(ids.length&&ids.every(id=>bank.pairs[id][0].includes(w)));
 bank.pairs.forEach(([zh,en,a,b,c,d],i)=>{assert.ok(en&&a&&b&&c&&d);assert.equal(words(i).join(''),zh.replace(/[。，！？、]/gu,''))});
 assert.equal(corpus.chars.length,3000);
});
test('each starting level gets all skills and avoids immediate repeats',()=>{
 for(const skill of modes)for(let level=0;level<4;level++){
  const log=[];
  for(let j=0;j<5;j++){
   const id=chooseContextItem(skill,level,log,new Set(),Date.now());
   assert.equal(skill==='speaking'?Math.floor(id%10*.4):Math.floor(id/3750),level);
   assert.ok(!log.some(m=>m.id===id));log.push({skill,id,at:new Date().toISOString()});
  }
 }
});
test('separate levels, help, timing, duplicates and malformed logs',()=>{
 const log=Array.from({length:6},(_,id)=>({id,skill:'sentence',at:new Date().toISOString(),ms:1000,correct:true,help:false,band:1}));
 const band=(contexts,k='sentence')=>practiceBand({preferences:{contexts}},k,1);
 assert.ok(validContexts(log));assert.ok(!validContexts([{...log[0],id:15000}]));
 assert.equal(band(log),2);assert.equal(band(log,'speaking'),1);assert.equal(band(log.map(m=>({...m,help:true}))),0);
 assert.equal(band(log.map(m=>({...m,ms:120000}))),1);assert.equal(band(log.map(()=>log[0])),1);
});
