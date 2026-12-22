import type {Item,Release} from './content.js';
import type {Event,Snapshot} from './session.js';
import {eligibleObservations} from './session.js';

export type Mark={event:string;step:number;at:number};
export type Rehearsal={event:Event;question:Item;due:number;step:number};
const day=86400000;
export const rehearsalDue=(at:number,step:number)=>at+day*[1,3,7][step];

export function validMarks(list:unknown):list is Mark[]{
 return Array.isArray(list)&&list.length<=500&&new Set(list.map(m=>m?.event)).size===list.length&&
  list.every(m=>m&&typeof m.event==='string'&&m.event.length>0&&m.event.length<=256&&
    Number.isInteger(m.step)&&m.step>=0&&m.step<=3&&Number.isSafeInteger(m.at)&&m.at>=0&&m.at<8e15);
}

// Only revisit previously submitted written practice. A self-rating never becomes
// a scheduler observation. Later unaided success retires a prompt automatically.
export function rehearsalQueue(s:Snapshot,r:Release):Rehearsal[]{
 const items=new Map(r.items.map(q=>[JSON.stringify([q.id,q.version]),q]));
 const marks=new Map(s.preferences?.rehearsals?.map(m=>[m.event,m]));
 const latest=new Map<string,Rehearsal>();
 for(const event of eligibleObservations(s,r)){
  if(event.mode!=='practice'||event.modality!=='written')continue;
  const question=items.get(JSON.stringify([event.itemId,event.itemVersion]));
  if(!question||question.bank!=='practice'||question.kind!=='sentence'||!/[\p{Script=Han}]/u.test(question.stimulus))continue;
  const key=question.stimulus;
  latest.delete(key);
  if(event.outcome==='correct'&&!event.hintLevel)continue;
  const mark=marks.get(event.id);
  if(mark?.step===3)continue;
  const step=mark?.step??0;
  const due=rehearsalDue(mark?.at??Date.parse(event.occurredAt),step);
  latest.set(key,{event,question,due,step});
 }
 return [...latest.values()].sort((a,b)=>a.due-b.due);
}

export function rateRecall(s:Snapshot,card:Rehearsal,remembered:boolean,at:number):Mark[]{
 if(card.due>at)throw Error('This message is not due yet.');
 const keep=(s.preferences?.rehearsals??[]).filter(m=>m.event!==card.event.id);
 return [...keep.slice(-499),{event:card.event.id,step:remembered?card.step+1:0,at}];
}

// One delayed attempt per written word, with no intervening direct word drill.
// This measures recall on that task only, without implying spoken proficiency.
export function delayedRecall(history:readonly Event[],r:Release){
 const words=new Set(r.items.filter(q=>q.kind==='recognition'&&q.bank==='practice'&&q.modality==='written').map(q=>q.id));
 const previous=new Map<string,number>(),seen=new Set<string>();
 let correct=0;
 for(const e of history){
  if(!words.has(e.itemId)||e.mode!=='practice'||!e.firstAttempt||['skipped','technical_failure'].includes(e.outcome))continue;
  const at=Date.parse(e.occurredAt),last=previous.get(e.targetId);
  previous.set(e.targetId,at);
  if(last===undefined||at-last<day||seen.has(e.targetId))continue;
  seen.add(e.targetId);
  if(e.outcome==='correct'&&!e.hintLevel)correct++;
 }
 return {correct,reviewed:seen.size};
}
