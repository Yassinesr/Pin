import type {Snapshot} from '../../packages/learning-engine/session.js';
import {eligibleObservations} from '../../packages/learning-engine/session.js';
import type {Release} from '../../packages/learning-engine/content.js';
import {wordPace} from '../../packages/learning-engine/starter-adaptive.js';
import {escapeText as esc,pronunciation} from './onboarding.js';

export function recentWords(s:Snapshot,r:Release){
 const pace=wordPace(s,r,eligibleObservations(s,r),new Date().toISOString());
 const latest=[...pace.latest.values()].sort((a,b)=>Date.parse(b.occurredAt)-Date.parse(a.occurredAt));
 return latest.filter(e=>r.introductions?.[e.targetId]&&(!s.run||s.run.id===e.sessionId))
  .sort((a,b)=>Number(pace.weak.has(b.targetId))-Number(pace.weak.has(a.targetId)))
  .slice(0,5).map(e=>r.introductions![e.targetId]);
}

// A voluntary same-day rehearsal must not move an FSRS date or produce a test result.
export function openWordReview(s:Snapshot,r:Release,pinyin:boolean){
 const words=recentWords(s,r);
 if(!words.length)return;
 const dialog=document.createElement('dialog');
 dialog.className='word-round';
 document.body.append(dialog);
 dialog.onclose=()=>dialog.remove();
 let round=words,again:typeof words=[],i=0;
 function draw(shown=false){
  const word=round[i];
  const header='<header class="taskbar"><b>Pīn</b><button class="secondary" data-round="close">Close</button></header>';
  dialog.innerHTML=header+(!word?
   `<h1 tabindex="-1">Round complete</h1><p>${again.length?'You marked '+again.length+' to try again.':'Your next scheduled review stays the same.'}</p>
    <button class="primary" data-round="done">Done</button><button class="secondary" data-round="repeat">${again.length?'Practice marked words':'Repeat this set'}</button>`:
   `<div class="eyebrow">Word review · ${i+1} of ${round.length}</div>
    <h1 tabindex="-1" lang="zh-Hans">${esc(word.hanzi)}</h1>
    ${shown?`${pronunciation(word.hanzi,pinyin,word.pinyin)}<h2>${esc(word.meaning)}</h2>
     <article><b lang="zh-Hans">${esc(word.example)}</b>${pronunciation(word.example,pinyin)}<p>${esc(word.translation)}</p></article>
     <button class="primary" data-round="next">I remembered</button>
     <button class="secondary" data-round="again">Try this again</button>`:
     '<p>Recall the meaning before you look. This round is unscored.</p><button class="primary" data-round="show">Show meaning</button>'}`);
  dialog.querySelector('h1')?.focus();
 }
 dialog.onclick=event=>{
  const key=(event.target as HTMLElement).closest('button')?.dataset.round;
  if(key==='close'||key==='done')dialog.close();
  if(key==='show')draw(true);
  if(key==='next'||key==='again'){if(key==='again')again.push(round[i]);i++;draw();}
  if(key==='repeat'){if(again.length)round=again;again=[];i=0;draw();}
 };
 draw();dialog.showModal();
}
