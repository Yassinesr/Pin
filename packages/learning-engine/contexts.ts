import data from './contexts.generated.js';
import type {Snapshot} from './session.js';
export const bank:{pairs:[string,string,string,string,string,string][],cuts:string[],examples:Record<string,number[]>,roles:[string,string,string][],frames:[string,string,number[]][]}=JSON.parse(data);
export const modes=['sentence','listening','construction','grammar','speaking'] as const;
export type Skill=typeof modes[number];
export type Mark={skill:Skill;id:number;at:string;band:number;correct:boolean;help:boolean;ms:number};
export function validContexts(log:readonly Mark[]){
 return Array.isArray(log)&&log.length<=1000&&log.every(m=>m&&modes.includes(m.skill)&&Number.isInteger(m.id)&&m.id>=0&&m.id<(m.skill==='speaking'?bank.roles.length:bank.pairs.length)&&typeof m.at==='string'&&Number.isFinite(Date.parse(m.at))&&Number.isInteger(m.band)&&m.band>=0&&m.band<=3&&typeof m.correct==='boolean'&&typeof m.help==='boolean'&&Number.isInteger(m.ms)&&m.ms>=0&&m.ms<=600000);
}
export function words(i:number){
 let pos=0;
 return [...bank.cuts[i]].map(c=>bank.pairs[i][0].slice(pos,pos+=+c)).filter(t=>/\p{Script=Han}/u.test(t));
}
const tokens=bank.pairs.map((_,i)=>words(i));
const frequency=new Map<string,number>();
for(const line of tokens)for(const w of line)frequency.set(w,(frequency.get(w)||0)+1);
export const framesById=new Map<number,number[]>();
bank.frames.forEach(([, ,ids],f)=>ids.forEach(i=>framesById.set(i,[...(framesById.get(i)||[]),f])));
export function practiceBand(s:Snapshot,key:string,band:number){
 return practiceProgress(s,key,band).band;
}
export function practiceProgress(s:Snapshot,key:string,band:number){
 let observed=false;
 const since=s.preferences?.placement?.at??'';
 const scores:Array<[boolean,boolean]>=[];
 if(key==='writing')for(const e of s.reconstruct?.history??[]){
  if(e.endedAt>since&&e.status==='completed'&&e.recallSubmitted&&e.reflection)scores.push([e.reflection==='similar'&&!e.assistedSteps&&!e.recallRetries,e.kind==='delayed']);
 }
 if(key==='speaking')for(const e of s.preferences?.speaking??[])if(e.at>since)scores.push([e.easy&&!e.support,false]);
 let points=0,count=0;
 function add(pass:boolean,delayed:boolean,slow=false){
  points+=pass?(slow ? 0.5 : delayed ? 1.5 : 1):-1;
  if(++count===6){
     observed=true;
   if(points>=4)band=Math.min(3,band+1);
   if(points<=-2)band=Math.max(0,band-1);
   count=points=0;
  }
 }
 scores.forEach(([pass,delay])=>add(pass,delay));
 const last=new Map<number,number>();
 for(const e of s.preferences?.contexts??[]){
  if(e.skill!==key||e.at<=since||e.band!==band)continue;
  const t=Date.parse(e.at),prior=last.get(e.id);
  last.set(e.id,t);
  if(prior!==undefined&&t-prior<86400000)continue;
  add(e.correct&&!e.help,prior!==undefined,e.ms>12000+tokens[e.id].length*3000);
 }
 return {band,observed};
}
export function chooseContextItem(skill:Skill,band:number,log:readonly Mark[],known:Set<string>,now:number,focus=''){
 const speaking=skill==='speaking',recent=new Set(log.filter(e=>(e.skill==='speaking')===speaking).slice(-12).map(e=>e.id));
 const prior=new Map(log.filter(e=>e.skill===skill).map(e=>[e.id,e]));
 const understood=new Set(log.filter(e=>['sentence','listening'].includes(e.skill)&&e.correct&&!e.help).map(e=>e.id));
 const focused=new Set(bank.examples[focus]??[]);
 let best=-Infinity,id=-1;
 for(let i=0;i<(speaking?bank.roles.length:bank.pairs.length);i++){
  if(skill==='grammar'&&!framesById.has(i)||skill==='construction'&&tokens[i].length<2)continue;
  const tier=speaking?Math.floor((i%10)*.4):Math.floor(i/3750);
  const prev=prior.get(i),due=prev&&now-Date.parse(prev.at)>=86400000*(prev.correct&&!prev.help?5:1);
  const unknown=speaking?0:tokens[i].filter(w=>!known.has(w)&&frequency.get(w)!<[100,40,10,3][band]).length;
  const score=-Math.abs(tier-band)*100-(recent.has(i)?200:0)+(due?prev.help||!prev.correct?38:15:prev?-55:0)
    +(focused.has(i)?60:0)+(skill==='construction'&&understood.has(i)?18:0)-Math.max(0,unknown-1)*10+((i*137+log.length*197)%991)/991;
  if(score>best){best=score;id=i}
 }
 return id;
}
