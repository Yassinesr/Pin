import {shuffled} from '../../packages/learning-engine/shuffle.js';
import {icon,wordmark} from './symbols.js';
import {freehand} from './context.js';
import {scenes,type Scene} from './scene-library.js';
import {audioModes} from './mix-controls.js';
import type {Sound} from '../../packages/learning-engine/speaking.js';

type Clip=(line:string)=>string|undefined;
export const sceneCount=scenes.length;
export const sceneTopicCount=new Set(scenes.map(scene=>scene.group)).size;
const question=(text:string)=>text.endsWith('？')?text:text+'？';
const inOrder=(seed:string,scene:Scene)=>({
 topics:shuffled([...scene.alternatives,scene.topic],seed+scene.id),
 replies:shuffled([scene.reply,scene.other],seed+scene.id+'-reply')
});

export function exchange(index:number,py:boolean,again=false){
 const s=scenes[index];
 return `<section class="keepsake"><div class="eyebrow">${icon('messages')} ${s.place} · Sample exchange</div>
  <div class="bubble"><b lang="zh-Hans">${question(s.prompt)}</b>${py?'<small lang="zh-Latn">'+s.reading+'</small>':''}<p>${s.english}</p></div>
  <div class="bubble mine"><b lang="zh-Hans">${s.reply}</b>${py?'<small lang="zh-Latn">'+s.sound+'</small>':''}<p>${s.translation}</p></div>
  ${again?'<button class="secondary" data-action="repeat-exchange">'+icon('repeat')+'Try the exchange again</button>':''}</section>`;
}

export function sceneDeck(index:number,mode:Sound,primary=true){
 const s=scenes[index];
 const label={quiet:'Read + choose',listen:'Listen + choose',speak:'Listen + speak'}[mode];
 return `<div class="scene-deck">
  <div class="scene-toolbar" role="group" aria-label="Choose a scene">
   <button data-action="browse-scenes" aria-haspopup="dialog">${icon('grid')} All ${sceneCount} scenes</button>
   <button data-action="scene-prev" aria-label="Previous scene">${icon('chevron')}</button>
   <button data-action="scene-next" aria-label="Next scene">${icon('chevron')}</button>
  </div>
  <div class="cover setting-${s.art}">
    <div class="place">${icon('pin')}${s.place}</div>
    <h1 tabindex="-1">${s.title}</h1>
    <p>${s.summary}</p>
    <button class="${primary?'primary':'secondary'}" data-action="scene-preview">${icon(mode==='quiet'?'proof':mode)}${label}</button>
  </div>
 </div>`;
}

const fold=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
const searchTerms=scenes.map(s=>fold([s.title,s.place,s.group,s.summary,s.english,s.prompt,s.reply,s.reading,s.sound,s.translation,s.goal].join(' ')));
export function browseScenes(current:number,select:(index:number)=>void){
 const dialog=document.createElement('dialog');
 dialog.className='scene-picker';
 dialog.setAttribute('aria-labelledby','scene-picker-title');
 dialog.innerHTML=`<header><h2 id="scene-picker-title">Everyday scenes</h2><button autofocus>Close</button></header>
  <div class="scene-search">
    <label>${icon('search')}<input type="search" placeholder="Find a scene" aria-label="Search scenes in English, Chinese or pinyin" autocomplete="off"></label>
    <select aria-label="Filter by topic"><option value="">All topics</option>${[...new Set(scenes.map(s=>s.group))].sort().map(group=>'<option>'+group+'</option>').join('')}</select>
  </div>
  <div class="scene-count"><small role="status"></small><button data-reset hidden>Clear filters</button></div>
  <div class="scene-results"></div>`;
 const results=dialog.querySelector<HTMLElement>('.scene-results')!;
 const filter=dialog.querySelector('select')!, search=dialog.querySelector('input')!;
 const reset=dialog.querySelector<HTMLButtonElement>('[data-reset]')!;
 function update(){
   const term=fold(search.value);
   const matches=scenes.map((scene,index)=>({scene,index})).filter(({scene,index})=>
     (!filter.value||scene.group===filter.value)&&searchTerms[index].includes(term));
   results.innerHTML=matches.map(({scene:s,index})=>`<button data-index="${index}" ${current===index?'aria-current="true"':''}>
      <i aria-hidden="true" class="thumbnail setting-${s.art}"></i>
      <span>${s.title}<small>${s.place}</small></span>${icon(current===index?'done':'chevron')}
    </button>`).join('');
   dialog.querySelector('[role=status]')!.textContent=matches.length===1?'1 scene':matches.length?matches.length+' scenes':'No scenes found';
   reset.hidden=!search.value&&!filter.value;
   results.scrollTop=0;
 }
 search.oninput=filter.onchange=update;
 reset.onclick=()=>{filter.value=search.value='';update();search.focus()};
 dialog.querySelector('header button')!.addEventListener('click',()=>dialog.close());
 results.onclick=e=>{
   const button=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-index]');
   if(!button)return;
   dialog.close();
   select(Number(button.dataset.index));
 };
 dialog.onclose=()=>dialog.remove();
 update();
 document.body.append(dialog);
 dialog.showModal();
}

export function moment(host:HTMLElement,clip:Clip,exit:(index:number)=>void,start=0,mode:Sound='listen',pinyin=true,finish?:(scene:number,practice:boolean)=>void){
 const seed=crypto.randomUUID();
 const quiet=mode==='quiet', speaking=mode==='speak';
 const preview=start<0;
 let i=preview?0:start,step=0,reading=quiet,heard=false,recall=speaking,helped=false;
 let player:HTMLAudioElement|undefined;
 function stop(){
  player?.pause();player=undefined;
  host.querySelector('.sounds')?.classList.remove('sounds');
 }
 function play(line:string,target:string){
  if(quiet)return;
  stop();
  const src=clip(line),playButton=host.querySelector<HTMLElement>('[data-m="'+target+'"]');
  const failed=()=>{
   stop();
   if(step===0&&!reading){reading=true;draw()}
   host.querySelector('[role=status]')!.textContent='Audio unavailable. Read the line above.';
  };
  if(!src){failed();return}
  const a=player=new Audio(src);
  a.onerror=()=>{if(player===a)failed()};
  playButton?.classList.add('sounds');
  a.onended=()=>{if(player===a)stop()};
  a.play().catch(()=>{if(player===a)failed()});
 }
 function reset(){
  step=0;reading=quiet;heard=false;recall=speaking;helped=false;
 }
 const button=(id:string,label:string,cls='')=>'<button type="button" class="'+cls+'" data-m="'+id+'">'+label+'</button>';
 const wave='<span class="pulse" aria-hidden="true">'+[9,17,24,13,20,10].map((h,n)=>'<i style="height:'+h+'px;animation-delay:-'+n*.13+'s"></i>').join('')+'</span>';
 const pick=(items:string[])=>items.map((v,n)=>button(String(n),v,'pick')).join('');
 const playPrompt=quiet?'':button('play',icon('listen')+'Hear the question','light');
 function draw(){
  const s=scenes[i];
  const {topics,replies}=inOrder(seed,s);
  const phrase=`<div class="phrase" lang="zh-Hans">${question(s.prompt).replace(s.key,'<mark>'+s.key+'</mark>')}</div>`+
    (pinyin?'<div lang="zh-Latn">'+s.reading+'</div>':'');
  const title=step===0?'What are they asking about?':step===1?s.goal:recall?'Compare your reply':s.title;
  let body='';
  if(step===0){
   body=reading?phrase:button('play',wave+(heard?'Replay':'Listen'),'listen');
   if(!quiet)body+=button('mode',reading?'Listen instead':'Read instead','light');
   body+=heard||reading?pick(topics):'<p class="hint">Listen for the key word. You can replay the question.</p>';
  }else if(step===1){
   body=phrase+'<p>'+s.english+'</p>';
   if(recall){
    body+='<p>'+(speaking?'Try saying your reply aloud. The microphone stays off.':'Think of a reply in Mandarin.')+'</p>'+playPrompt+
     button('compare','Show a sample reply','listen')+button('options','Help me choose','light');
   }else{
    body+=pick(replies.map(v=>'<span lang="zh-Hans">'+v+'</span>'))+playPrompt+button('memory','Try without choices','light');
   }
  }else{
   const audio=quiet?'':button('play',icon('listen')+'Hear question')+button('answer',icon('listen')+'Hear reply');
   body='<div class="exchange-note">'+(recall?'One possible reply':helped?'You answered with a hint':'Your exchange')+'</div>'+
     phrase+'<p>'+s.english+'</p><div class="reply"><div lang="zh-Hans">'+s.reply+'</div>'+
     (pinyin?'<span lang="zh-Latn">'+s.sound+'</span><br>':'')+s.translation+'</div>'+
     '<div class="replay-tools" role="group" aria-label="Practice again">'+audio+button('ink',icon('write')+'Write '+s.write)+button('retry',icon('repeat')+'Try again')+'</div>';
   if(finish)body+=button('practice','Start daily mix · '+audioModes[mode].title+icon('next'),'listen')+
     button('remember','See in My Chinese','light');
   body+=button('next',preview&&i===2?'Continue to sign in':'Next scene '+icon('next'),finish?'light':'listen');
  }
  host.innerHTML=`<main class="moment">
    <header>${wordmark}${button('exit',preview?'Sign in':'Back to Today','light')}</header>
    <div class="spread">
     <div class="print setting-${s.art}"><div class="caption">${icon('pin')}${s.place}</div></div>
     <div class="copy${s.prompt.length>10?' long-prompt':''}">
      <div class="steps">${['Understand','Reply','Compare'].map((name,n)=>'<span class="'+(n<=step?'on':'')+'" '+(n===step?'aria-current="step"':'')+'>'+name+'</span>').join('')}</div>
      <h1 tabindex="-1">${title}</h1>${body}<div role="status"></div>
     </div>
    </div>
   </main>`;
  window.scrollTo(0,0);
  host.querySelector('h1')?.focus({preventScroll:true});
 }
 host.onclick=e=>{
  const el=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-m]');
  if(!el)return;
  const action=el.dataset.m!,s=scenes[i];
  stop();
  if(finish&&step===2&&(action==='practice'||action==='remember')){
   host.onclick=null;finish(i,action==='practice');return;
  }
  if(action==='exit'||(action==='next'&&preview&&i===2)){host.onclick=null;exit(i);return}
  if(action==='play'||action==='answer'){
   if(!heard&&!step){heard=true;draw();host.querySelector<HTMLElement>('[data-m=play]')?.focus({preventScroll:true})}
   play(action==='answer'?s.reply:s.prompt,action);return;
  }
  if(action==='ink'){freehand(s.write);return}
  if(action==='memory'||action==='options')recall=action==='memory';
  else if(action==='compare')step=2;
  else if(action==='retry')reset();
  else if(action==='mode'){
   reading=!reading;
   if(!reading){heard=true;draw();play(s.prompt,'play');return}
  }else if(action==='next'){i=(i+1)%sceneCount;reset()}
  else {
   const {topics,replies}=inOrder(seed,s);
   if(step===0?topics[Number(action)]===s.topic:replies[Number(action)]===s.reply)step++;
   else{
    helped=true;el.classList.add('wrong');
    host.querySelector('[role=status]')!.textContent=step===0?'The key word is '+s.key+' ('+s.meaning+'). Try again.':s.other+' means “'+s.otherMeaning+'” '+s.goal;
    return;
   }
  }
  draw();
 };
 draw();
}
