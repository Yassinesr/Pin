import {shuffled} from '../../packages/learning-engine/shuffle.js';
import {bands,corpus} from '../../packages/learning-engine/course.js';
import {domain} from '../../packages/learning-engine/placement.js';
import type {Release} from '../../packages/learning-engine/content.js';
import type {Preferences} from '../../packages/learning-engine/preferences.js';
import {escapeText as esc} from './onboarding.js';
const button=(id:string,label:string)=>'<button class="secondary" data-pick="'+id+'">'+esc(label)+'</button>';
export function placement(r:Release,current:number,audio:Record<string,string>,save:(result:NonNullable<Preferences['placement']>)=>void){
 const d=document.createElement('dialog');d.className='speech';document.body.append(d);d.showModal();
 const skills:Record<string,number>={};
 let base=current,index=0,player:HTMLAudioElement|undefined;
 const tasks=['recognition','sentence','grammar',...(audio['我想喝水。']?['listening']:[])];
 const labels:Record<string,string>={recognition:'Vocabulary',sentence:'Reading',grammar:'Grammar',listening:'Listening'};
 const results:Record<string,boolean[]>={};
 const answered=new Set<string>();let buildChecked=false;
 const used=new Set<string>();
 const close=()=>{player?.pause();d.close()};
 d.onclose=()=>{player?.pause();d.remove()};
 function intro(){
  d.innerHTML='<h2>Where should we start?</h2><p>Pick a starting point. Try two questions per skill to adjust it. You can change this later.</p>'+
   bands.map((x,i)=>button(String(i),x+' · '+['谢谢！','我还没收到消息。','要是赶不上，我们就打车吧。','与其反复争论，不如先解决问题。'][i])).join('')+button('exit','Cancel');
  d.onclick=e=>{const a=(e.target as HTMLElement).dataset.pick;if(a==='exit')close();else if(a){base=Number(a);step()}};
 }
 function step(){
  player?.pause();player=undefined;d.scrollTop=0;
  if(index===tasks.length*2){
   skills.construction??=Math.min(skills.sentence,skills.grammar);
   d.innerHTML='<h2>Your practice levels</h2>'+tasks.map(k=>'<p>'+labels[k]+' · '+bands[skills[k]]+(!answered.has(k)?' (starting estimate)':'')+'</p>').join('')+
    '<small>These estimates adapt with practice. Skipped answers stay unscored.</small>'+(buildChecked?'<p>Sentence building · '+bands[skills.construction]+'</p>':button('build','Check sentence building'))+button('save','Use these levels')+button('exit','Cancel');
   d.onclick=e=>{const a=(e.target as HTMLElement).dataset.pick;if(a==='exit')close();if(a==='build')return probeBuild();if(a==='save'){close();save({base:skills.recognition,at:new Date().toISOString(),skills})}};
   return;
  }
  const k=tasks[index%tasks.length],attempts=results[k]??=[];
  const level=attempts.length?Math.max(0,Math.min(3,base+(attempts[0]?1:-1))):base;
  const pool=r.items.filter(q=>q.options.length===4&&q.bank==='practice'&&q.band===level&&domain(q)===k&&!used.has(q.family)&&(k!=='listening'||audio[q.stimulus]));
  const q=pool[Math.floor(Math.random()*pool.length)];
  if(!q){skills[k]??=base;index++;return step()}
  used.add(q.family);
  const choices=[0,1,2,3];
  for(let i=3;i>0;i--){const j=Math.floor(Math.random()*(i+1));[choices[i],choices[j]]=[choices[j],choices[i]]}
  const listen=k==='listening';
  d.innerHTML='<progress max="'+tasks.length*2+'" value="'+index+'"></progress><small>'+labels[k]+' · '+(index+1)+' / '+tasks.length*2+'</small><h2>'+esc(q.prompt)+'</h2>'+
   (listen?button('play','Play recording'):'<article lang="zh-Hans">'+esc(q.stimulus)+'</article>')+
   choices.map(i=>button(String(i),q.options[i])).join('')+button('pass','Not sure')+button('exit','Cancel');
  d.onclick=e=>{
   const a=(e.target as HTMLElement).dataset.pick;if(!a)return;
   if(a==='exit')return close();
   if(a==='play'){player?.pause();player=new Audio(audio[q.stimulus]);void player.play().catch(()=>{d.querySelector('h2')!.textContent='Playback failed. Try again or cancel.'});return}
   if(listen&&!player?.ended&&a!=='pass')return;
   if(a==='pass'){skills[k]??=base;index++;return step()}
   answered.add(k);
   attempts.push(Number(a)===q.answer);
   skills[k]=Math.max(0,Math.min(3,base+(attempts.length===2?attempts.filter(Boolean).length-1:0)));
   index++;step();
  };
 }
 function probeBuild(){
  const band=skills.construction;
  const pool=r.items.filter(q=>!q.id.startsWith('exchange-')&&q.bank==='practice'&&q.band===band&&q.kind==='construction'&&q.acceptedOrders?.length&&q.tiles?.length&&!used.has(q.family));
  const q=pool[Math.floor(Math.random()*pool.length)];
  if(!q)return step();
  used.add(q.family);
  const picked:number[]=[],order=shuffled(q.tiles!.map((_,i)=>i),crypto.randomUUID());
  function draw(){
   d.innerHTML='<small>Sentence building</small><h2>'+esc(q.stimulus)+'</h2><article lang="zh-Hans">'+esc(picked.map(i=>q.tiles![i]).join('')||'…')+'</article>'+
    order.map(i=>picked.includes(i)?'':button('t'+i,q.tiles![i])).join('')+
    (picked.length?button('undo','Undo')+button('check','Check order'):'')+button('skip','Keep estimate');
  }
  draw();
  d.onclick=e=>{
   const a=(e.target as HTMLElement).dataset.pick;if(!a)return;
   if(a==='skip')return step();
   if(a==='check'){
    const correct=q.acceptedOrders!.some(xs=>xs.join('')===picked.map(i=>q.tiles![i]).join(''));
    skills.construction=Math.max(0,Math.min(3,band+(correct?1:-1)));
    buildChecked=true;step();return;
   }
   if(a==='undo')picked.pop();else picked.push(Number(a.slice(1)));draw();
  };
 }
 intro();
}
export function librarySearch(value:string){
 const fold=(x:string)=>x.normalize('NFD').replace(/[\u0300-\u036f\s]/g,'').toLowerCase();
 const term=fold(value);
 const entries=term?corpus.lex.filter(([word,py,m])=>word.includes(value)||fold(py).includes(term)||m.toLowerCase().includes(value.toLowerCase())):corpus.lex;
 return '<small>'+entries.length.toLocaleString()+(entries.length===1?' match':' matches')+(entries.length>40?' · showing the first 40':'')+'</small>'+entries.slice(0,40).map(([word,py,m])=>'<article><b lang="zh-Hans">'+esc(word)+'</b> · '+esc(py)+'<p>'+esc(m)+'</p></article>').join('');
}
