import type {Snapshot,Event} from './session.js';
import type {Release} from './content.js';
import {bank} from './contexts.js';
export const channels=['recall','listen','apply','say'] as const;
export type Channel=typeof channels[number];
export type Retrieval={word:string;channel:Channel;at:string;result:'match'|'retry'|'help'|'self';ms:number;example?:number};
export type Memory={word:string;meaning:string;py:string;recognized:boolean;seen:number;last:number;attempts:Retrieval[]};
export function validRetrieval(log:readonly Retrieval[],r:Release){
 if(!Array.isArray(log)||log.length>2000)return false;
 const words=new Set(r.items.filter(q=>q.bank==='practice'&&q.kind==='recognition').map(q=>q.stimulus));
 return log.every(x=>x&&Object.keys(x).every(k=>['word','channel','at','result','ms','example'].includes(k))&&words.has(x.word)&&channels.includes(x.channel)&&typeof x.at==='string'&&Number.isFinite(Date.parse(x.at))&&['match','retry','help','self'].includes(x.result)&&(x.result!=='self'||x.channel==='say')&&(x.channel!=='say'||x.result!=='match')&&Number.isInteger(x.ms)&&x.ms>=0&&x.ms<=600000&&(x.channel==='apply'?Number.isInteger(x.example)&&bank.examples[x.word]?.includes(x.example!):x.example===undefined));
}
export function memories(s:Snapshot,r:Release,events:readonly Event[]){
 const items=new Map(r.items.filter(q=>q.kind==='recognition'&&q.bank==='practice'&&q.modality==='written').map(q=>[q.id,q]));
 const result=new Map<string,Memory>();
 for(const e of events){
  const q=items.get(e.itemId);
  if(!q||e.mode!=='practice'||!e.firstAttempt||['technical_failure','skipped'].includes(e.outcome))continue;
  const word=q.stimulus,intro=r.introductions?.[q.targetId];
  const m=result.get(word)??{word,meaning:intro?.meaning||q.options[q.answer],py:intro?.pinyin||'',recognized:false,seen:0,last:0,attempts:[]};
  m.recognized=e.outcome==='correct'&&!e.hintLevel;m.last=Date.parse(e.occurredAt);m.seen++;
  result.set(word,m);
 }
 for(const a of s.preferences?.retrieval??[])result.get(a.word)?.attempts.push(a);
 return [...result.values()];
}
export const day=86400000;
export function schedule(m:Memory,c:Channel){
 let days=0,at=0,independent=0,delayed=0;
 for(const a of m.attempts){
  if(a.channel!==c)continue;
  const t=Date.parse(a.at);
  if(a.result==='match'||a.result==='self'){
   if(a.result==='match'){independent++;if(t-(at||m.last)>=day)delayed++}
   if(!days||t-at>=day*.9)days=days<1?1:Math.min(45,days*(a.ms>18000?1.5:2.5));
  }else days=a.result==='help'?.5:.25;
  at=t;
 }
 return {due:at+days*day,days,independent,delayed,at};
}
export function queue(items:Memory[],now:number,sound:string,canHear:(w:string)=>boolean){
 const jobs:{m:Memory;channel:Channel;score:number;reason:string;example?:number}[]=[];
 for(const m of items){
  if(!m.recognized)continue;
  const last=m.attempts.at(-1);
  if(last&&now-Date.parse(last.at)<600000)continue;
  for(const channel of channels){
   if(channel==='listen'&&(sound==='quiet'||!canHear(m.word))||channel==='say'&&sound!=='speak')continue;
   const a=schedule(m,channel);
   if(a.due>now)continue;
   const examples=bank.examples[m.word]??[];
   const used=new Set(m.attempts.map(x=>x.example));
   const candidates=examples.filter(i=>bank.pairs[i][0].split(m.word).length===2&&!bank.pairs[i][1].includes(m.word));
   const example=candidates.find(i=>!used.has(i)&&i!==examples[0])??candidates.find(i=>!used.has(i))??candidates[0];
   if(channel==='apply'&&(example===undefined||!schedule(m,'recall').independent))continue;
   const overdue=a.at?Math.min(10,(now-a.due)/day):0;
   const reason=a.at?(a.days<1?'Revisit after help or a miss':'Check after a delay'):({recall:'Retrieve a word you recognized',listen:'Recognize it by ear',apply:'Use it in a sentence',say:'Say it from memory'})[channel];
   const score=a.at?30+overdue+(a.days<1?5:0):({recall:8,listen:7,apply:11,say:6})[channel]+Math.min(5,(now-m.last)/day);
   jobs.push({m,channel,score,reason,example:channel==='apply'?example:undefined});
  }
 }
 const seen=new Set<string>();
 return jobs.sort((a,b)=>b.score-a.score||a.m.last-b.m.last).filter(x=>!seen.has(x.m.word)&&seen.add(x.m.word));
}
export function pressure(s:Snapshot,key:string){
 const since=s.preferences?.placement?.at??'';
 const relevant=(s.preferences?.contexts??[]).filter(x=>x.skill===key&&x.at>since).slice(-8);
 const recall=(s.preferences?.retrieval??[]).filter(x=>x.at>since&&(key==='listening'?x.channel==='listen':key==='construction'&&['recall','apply'].includes(x.channel))).slice(-8);
 const failures=relevant.filter(x=>!x.correct||x.help).length+recall.filter(x=>x.result!=='match').length;
 return Math.min(2,3*failures/(2+relevant.length+recall.length));
}
