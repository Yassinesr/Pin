import type {Release,Item} from './content.js';
import type {Event} from './session.js';
import {sceneById,scenes,type Scene} from './scene-library.js';
import {starterItem} from './starter-adaptive.js';
import {shuffled} from './shuffle.js';

export type SceneContext={id:string; support:boolean; listening:boolean; familiar:boolean};
export const scenePolicy={maxWords:2,maxReviews:4,maxTasks:7};
const patternId=(s:Scene)=>'exchange-'+s.id;

// Add practice-only reconstructions of the source questions. The printed order is
// one exact quotation, never a claim that other spontaneous replies are wrong.
export function withScenes(base:Release):Release{
 if(base.status!=='draft')throw Error('Scene exercises require language review before promotion');
 const items=[...base.items],targets=[...base.targets],introductions={...base.introductions};
 if(!items.some(q=>q.stimulus==='糖'&&q.kind==='recognition')){
  const targetId='scene-sugar',id='s1-scene-sugar';
  targets.push({id:targetId,isolated:false,pairEligible:false});
  introductions[targetId]={hanzi:'糖',meaning:'sugar',pinyin:'táng',example:scenes[0].prompt,translation:scenes[0].english};
  items.push({id,family:id,version:'1',bank:'practice',kind:'recognition',modality:'written',band:0,
    targetId,stimulus:'糖',prompt:'Which ingredient is this?',options:['sugar','milk','salt','ice'],answer:0,explanation:'糖 · táng · sugar',hints:[]});
 }
 for(const s of scenes){
  const order=s.chunks.split(' '),targetId=patternId(s);
  if(order.join('')!==s.prompt.replace(/？$/,'')||new Set([...order,s.extra]).size!==order.length+1)throw Error('Invalid scene '+s.id);
  targets.push({id:targetId,isolated:false,pairEligible:false});
  items.push({id:targetId,family:targetId,targetId,version:'1',bank:'practice',kind:'construction',modality:'written',band:s.band,
    prompt:'Rebuild the original question',stimulus:s.english,answer:0,options:[],tiles:shuffled([...order,s.extra],s.id),
    acceptedOrders:[order],explanation:s.prompt,hints:[s.key+' · '+s.meaning,s.prompt]});
 }
 return {...base,items,targets,introductions};
}

// Resolve whole, curated senses against the actual release, never substrings.
export function sceneTargets(r:Release,scene:Scene){
 const words=scene.words.split(' ');
 const items=words.flatMap(word=>{
  const q=r.items.find(q=>q.bank==='practice'&&q.kind==='recognition'&&q.modality==='written'&&starterItem(q)&&q.stimulus===word);
  return q?[q]:[];
 });
 return {items,ids:[patternId(scene),...items.map(q=>q.targetId)]};
}

export function scenePlan(r:Release,context:SceneContext,events:readonly Event[],due:Item[],left:number,minutes:number){
 const scene=sceneById(context.id);
 if(!scene)throw Error('Unknown scene');
 const {items,ids}=sceneTargets(r,scene);
 const question=r.items.find(q=>q.id===patternId(scene));
 if(!question)throw Error('Missing scene practice');
 const latest=new Map(events.filter(e=>e.mode==='practice'&&e.modality==='written').map(e=>[e.targetId,e]));
 const reviews=new Set(due.map(q=>q.targetId));
 const words:Item[]=[];
 let freshCount=0;
 for(const q of items){
  const last=latest.get(q.targetId);
  if(reviews.has(q.targetId))continue;
  if(last?.outcome==='correct'&&!last.hintLevel)continue;
  if(!last){
   if(freshCount>=left||context.familiar&&!context.support||context.listening&&!context.support)continue;
   freshCount++;
  }
  words.push(q);
  if(words.length>=(context.support?scenePolicy.maxWords:1))break;
 }
 const related=due.filter(q=>ids.includes(q.targetId));
 const budget=Math.min(scenePolicy.maxTasks,Math.max(2,Math.round(minutes*1.5)));
 // Only the reconstruction replays the original question. Reserve it when
 // listening is the focus or reviews could otherwise crowd it out.
 const listenFirst=context.listening&&(!context.support||due.length>=budget-1);
 // When no card covers the expression, practice it in its full sentence
 // before introducing a component word. Keep scheduled reviews in place.
 const hasKey=items.some(q=>q.stimulus===scene.key);
 const anchor=listenFirst?question:related[0]??(hasKey?words[0]:undefined)??question;
 const held=due.filter(q=>q.targetId!==anchor.targetId);
 const selected=[anchor,...held.slice(0,budget-1)];
 for(const q of [question,...words]){
  if(selected.length<budget&&!selected.includes(q)&&!(q===question&&context.familiar&&!context.support&&anchor!==question))selected.push(q);
 }
 return {selected,ids,scene};
}
