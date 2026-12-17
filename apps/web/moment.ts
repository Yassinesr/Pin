import {icon} from './symbols.js';
import {scenes} from './scene-library.js';
import type {Sound} from '../../packages/learning-engine/speaking.js';

export const sceneCount=scenes.length;
export const sceneTopicCount=new Set(scenes.map(scene=>scene.group)).size;
export function sceneDeck(index:number,mode:Sound,again=false){
 const s=scenes[index];
 const label=again?'Recall my reply':'Start learning';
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
    <button class="primary" data-action="scene-preview">${icon(mode==='quiet'?'proof':mode)}${label}</button>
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
