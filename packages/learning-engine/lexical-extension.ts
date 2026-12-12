import type {Item,Release} from './content.js';
// Give existing sentence-only senses their own recognition and recall cards.
export function extendWords(r:Release):Item[]{
 const entries=Object.entries(r.introductions??{}).filter(([id])=>id.startsWith('starter-'));
 const known=new Set(r.items.filter(q=>q.kind==='recognition').map(q=>q.stimulus));
 return entries.flatMap(([targetId,w],index)=>{
  if(known.has(w.hanzi))return [];
  const id='s1-word-'+targetId;
  const options=[w.meaning];
  for(let i=1;options.length<4&&i<entries.length;i++){
   const other=entries[(index+i*13)%entries.length][1];
   if(!options.includes(other.meaning)&&!['想要','会能可以','不没','几多少','认识知道明白','读看'].some(group=>group.includes(w.hanzi)&&group.includes(other.hanzi)))options.push(other.meaning);
  }
  return [{id,family:id,version:'1',kind:'recognition',targetId,targetIds:[targetId],bank:'practice',modality:'written',stimulus:w.hanzi,prompt:'Choose the meaning.',options,answer:0,hints:[],explanation:w.example+' · '+w.translation} as Item];
 });
}
