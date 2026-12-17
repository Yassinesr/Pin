import {withScenes} from './scene-plan.js';
import {bank} from './contexts.js';
import type {Item,Release,Intro} from './content.js';
import source from './lexicon.generated.js';
import {lessons} from './levels.js';
type Entry=[string,string,string,number,number];
export const corpus: {course:Entry[];lex:Entry[];chars:string[];missing:string[]}=JSON.parse(source);
export const bands=['Starting','Everyday basics','Independent','Advanced'];
export function courseRelease(base:Release):Release{
 const items=[...base.items],targets=[...base.targets],introductions:Record<string,Intro>={...base.introductions};
 const used=new Set(items.filter(x=>x.kind==='recognition').map(x=>x.stimulus));
 corpus.course.forEach(([hanzi,pinyin,meaning,rank],i)=>{
  if(used.has(hanzi))return;
  const targetId='corpus-'+rank,id='s1-'+targetId;
  const topic=lessons.find(l=>i>=[0,90,320,800][l.band]&&l.text.includes(hanzi)&&!['把门','没收','天才','会儿','一会','三次'].includes(hanzi));
  const band=topic?.band??(i<180?0:i<650?1:i<1650?2:3);
  targets.push({id:targetId,isolated:false,pairEligible:false});
  const answers=[meaning];
  for(let j=1;j<50&&answers.length<4;j++){
   const other=corpus.course[(i+j*37)%corpus.course.length][2];
   if(!answers.some(a=>a.toLowerCase()===other.toLowerCase()))answers.push(other);
  }
  const contextId=topic?undefined:bank.examples[hanzi]?.[0];
  const example=topic??(contextId===undefined?undefined:{text:bank.pairs[contextId][0],en:bank.pairs[contextId][1]});
  introductions[targetId]={contextId,hanzi,pinyin,meaning,example:example?.text??'',translation:example?.en??''};
  items.push({id,band,version:'1',family:id,kind:'recognition',targetId,bank:'practice',modality:'written',stimulus:hanzi,prompt:'Choose a dictionary meaning.',options:answers,answer:0,explanation:hanzi+' · '+pinyin+' · '+meaning,hints:[]});
 });
 lessons.forEach(({band,text,en,note,tiles,gap,wrong},i)=>{
  const targetId='pattern-'+i,family='s1-stage-'+i;
  targets.push({id:targetId,isolated:false,pairEligible:false});
  const options=[en,...[1,4,8].map(n=>lessons[band*12+(i+n)%12].en)];
  const common:Item={id:family,band,version:'1',family,targetId,bank:'practice',modality:'written',kind:'sentence',prompt:'What does this mean?',stimulus:text,options,answer:0,explanation:en+' '+note,hints:[note,en]};
  items.push(common,{...common,id:family+'-audio',modality:'audio',prompt:'What did you hear?',audioStatus:'draft',audioPath:'audio/'+family+'.mp3',recordingId:family,voice:'A'},
   {...common,id:family+'-grammar',kind:'grammar',prompt:'Complete the sentence.',stimulus:tiles.map((w,k)=>k===gap?'＿＿':w).join(''),options:[tiles[gap],...wrong],explanation:text+' '+note,hints:[en,note]});
  const order=tiles.map(t=>t.replace(/[。，？]/g,''));
  const extra=wrong.find(w=>!order.includes(w))!;
  items.push({...common,id:family+'-build',kind:'construction',prompt:'Build the sentence.',stimulus:en,options:[],tiles:[...order,extra].sort((a,b)=>a.localeCompare(b,'zh')),acceptedOrders:[order],explanation:text+' '+note,hints:[note,text]});
 });
 return withScenes({...base,targets,items,introductions});
}
