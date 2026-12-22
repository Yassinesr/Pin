import {sceneTopics} from '../../packages/learning-engine/scene-library.js';

export function topicChoices(topics:string[]=[]){
 return '<fieldset class="topic-choices"><legend>Where will you use Mandarin?</legend>'+
  sceneTopics.map((topic,i)=>'<label><input type="checkbox" name="topic" value="'+i+'" '+(topics.includes(topic)?'checked':'')+'><span>'+topic+'</span></label>').join('')+
  '</fieldset><small>Choose any, or leave all unchecked for a mix. Due reviews stay in your plan.</small>';
}
export function selectedTopics(root:ParentNode){
 return Array.from(root.querySelectorAll<HTMLInputElement>('[name=topic]:checked'),el=>sceneTopics[Number(el.value)]);
}
export function editTopics(topics:string[],save:(topics:string[])=>void){
 const dialog=document.createElement('dialog');
 dialog.className='entry-editor';
 dialog.setAttribute('aria-labelledby','topic-title');
 dialog.innerHTML='<form method="dialog"><header><h2 id="topic-title">My topics</h2><button value="cancel">Cancel</button></header>'+
  topicChoices(topics)+'<button value="save" class="primary">Save topics</button></form>';
 dialog.onclose=()=>{
  if(dialog.returnValue==='save')save(selectedTopics(dialog));
  dialog.remove();
 };
 document.body.append(dialog);dialog.showModal();
}
