import {queue,schedule,channels,type Memory,type Retrieval} from '../../packages/learning-engine/transfer.js';
import {bank} from '../../packages/learning-engine/contexts.js';
import {escapeText as esc,pronunciation} from './onboarding.js';
import {credit} from './context.js';
const labels={recall:'Recall',listen:'Listening',apply:'In context',say:'Speaking · self-rated'};
const button=(a:string,label:string,primary=false)=>'<button data-memory="'+a+'" class="'+(primary?'primary':'secondary')+'">'+esc(label)+'</button>';
export function memoryCard(items:Memory[],jobs:ReturnType<typeof queue>){
 if(!items.length)return '';
 const ready=items.filter(m=>m.recognized).length;
 const delayed=items.filter(m=>schedule(m,'recall').delayed).length;
 return '<section class="memory-card"><div class="eyebrow">From recognition to recall</div><h2>'+(jobs.length?esc(jobs[0].reason):'Give it time')+'</h2><p>'+ready+' recognized · '+delayed+' recalled after a day</p>'+
 (jobs.length?'<button data-action="memory-start" class="primary">Practice '+Math.min(5,jobs.length)+(jobs.length===1?' word':' words')+' <span aria-hidden="true">→</span></button>':'<small>New challenges appear as you learn and reviews become due.</small>')+
 '<button data-action="memory-map" class="secondary">See my words</button></section>';
}
export function transfer(items:Memory[],jobs:ReturnType<typeof queue>,map:boolean,py:boolean,clip:(text:string)=>string|undefined,save:(m:Retrieval)=>Promise<boolean>){
 const d=document.createElement('dialog');d.className='speech contexts word-studio';d.setAttribute('aria-label','Word practice');document.body.append(d);d.showModal();
 let player:HTMLAudioElement|undefined,index=0,correct=0;
 d.onclose=()=>{player?.pause();d.remove()};
 function show(title:string,body:string){
  d.innerHTML='<header><b>'+title+'</b>'+button('close','Close')+'</header>'+body+'<p role="status"></p>';
  d.scrollTop=0;
 }
 const word=(m:Memory)=>'<b lang="zh-Hans">'+esc(m.word)+'</b>'+pronunciation(m.word,py,m.py||undefined);
 if(map){
  show('My words','<h2>What comes back?</h2><p>Each skill tracks a different kind of practice.</p><input aria-label="Search my words" placeholder="Chinese, pinyin or English"><div id="mem-list"></div>');
  const input=d.querySelector('input')!,list=d.querySelector('#mem-list')!;
  function fill(limit=25){
   const fold=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s/g,'');
   const found=items.filter(m=>fold([m.word,m.meaning,m.py].join(' ')).includes(fold(input.value))).reverse();
   list.innerHTML=found.slice(0,limit).map(m=>'<details><summary>'+esc(m.word)+' · '+esc(m.meaning)+'</summary>'+word(m)+'<p>Latest recognition · '+(m.recognized?'Independent':'Revisit')+'</p>'+channels.map(c=>{
    const stats=schedule(m,c),last=m.attempts.filter(a=>a.channel===c).at(-1);
    return '<p>'+labels[c]+' · '+(!last?'Untried':last.result==='self'?'Comfortable':last.result==='help'?'With help':last.result==='retry'?'Try again':stats.delayed?'Recalled after a day':'Matched')+'</p>';
   }).join('')+'</details>').join('')+(found.length>limit?button('more','Show more'):found.length?'':'<p>No matches yet.</p>');
   const more=list.querySelector<HTMLButtonElement>('[data-memory=more]');if(more)more.onclick=()=>fill(limit+25);
  }
  input.oninput=()=>fill();fill();d.onclick=e=>{if((e.target as HTMLElement).dataset.memory==='close')d.close()};return;
 }
 const rounds=jobs.slice(0,5);
 function turn(){
  player?.pause();
  if(index>=rounds.length){
   show('Practice complete','<h2>'+correct+' independent '+(correct===1?'match':'matches')+'</h2><p>Speaking is self-rated separately. Pīn will bring these words back after a gap.</p>'+button('close','Done',true));
   d.onclick=e=>{if((e.target as HTMLElement).dataset.memory==='close')d.close()};return;
  }
  const {m,channel,example,reason}=rounds[index],listen=channel==='listen',say=channel==='say',row=example===undefined?null:bank.pairs[example];
  let help=false,plays=0,done=false,started=performance.now();
  const prompt=listen?'Write what you hear':say?'Say it aloud':row?'Fill the gap':'Can you recall the word?';
  show(labels[channel]+' · '+(index+1)+' / '+rounds.length,'<progress max="'+rounds.length+'" value="'+index+'"></progress><small>'+reason+'</small><h2>'+prompt+'</h2>'+
   (listen?button('play','Play word',true):row?'<article><b lang="zh-Hans">'+esc(row[0].replace(m.word,'＿＿'))+'</b><p>'+esc(row[1])+'</p></article>':'<article>'+esc(m.meaning)+'</article>')+
   (say?button('reveal','Compare with the word',true):'<form><input lang="zh-Hans" autocomplete="off" maxlength="24" aria-label="Chinese answer" placeholder="Type in Chinese"><button class="primary">Check</button></form><div id="cue"></div>'+button('hint','One hint')+button('retry','Show me the word')));
  function play(){
   const src=clip(m.word);if(!src)return;
   player?.pause();const active=player=new Audio(src);
   void active.play().then(()=>{if(active===player&&plays++)help=true}).catch(()=>{if(d.open&&active===player)d.querySelector('[role=status]')!.textContent='Audio unavailable. Close and retry later.'});
  }
  async function record(result:Retrieval['result']){
   if(done)return;
   if(listen&&!plays){d.querySelector('[role=status]')!.textContent='Play the word first.';return}
   done=true;player?.pause();
   const a:Retrieval={word:m.word,channel,at:new Date().toISOString(),result,ms:Math.min(600000,Math.round(performance.now()-started)),...(example===undefined?{}:{example})};
   const saved=await save(a);if(!d.open)return;
   if(!saved){done=false;d.querySelector('[role=status]')!.textContent='Could not save. Try again.';return}
   if(result==='match')correct++;
   show('Your word','<h2>'+(result==='match'?'You remembered it':result==='help'?'With a hint':result==='self'?'Self-check saved':'Compare your answer')+'</h2><article>'+word(m)+'<p>'+esc(m.meaning)+'</p>'+(row?esc(row[0]):'')+'</article>'+(row?credit(example!):'')+
    (result==='retry'?'<small>Other translations may work. This exercise checks the specific word you studied.</small>':'')+
    (clip(m.word)?button('play','Hear the word'):'')+button('next',index+1===rounds.length?'See summary':'Next word',true));
  }
  const form=d.querySelector('form');
  if(form)form.onsubmit=e=>{e.preventDefault();const value=form.querySelector('input')!.value.trim().replace(/[。，！？\s]/g,'');if(value)void record(value===m.word?help?'help':'match':'retry')};
  d.onclick=e=>{
   const a=(e.target as HTMLElement).dataset.memory;
   if(a==='close')return d.close();
   if(a==='next'){index++;turn();return}
   if(a==='play')return play();
   if(a==='hint'){help=true;d.querySelector('#cue')!.textContent=listen?m.meaning:py&&m.py?m.py:m.word.length+' characters';return}
   if(a==='reveal')return show('Self-check','<article>'+word(m)+'</article>'+(clip(m.word)?button('play','Hear the word'):'')+button('self','I could say it',true)+button('retry','I needed help'));
   if(a==='retry'||a==='self')void record(a);
  };
 }
 turn();
}
