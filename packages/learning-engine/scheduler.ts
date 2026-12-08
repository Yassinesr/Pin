import {retrievalRating,type Observation} from './index.js';
export type Rating='Good'|'Again';
export interface Card {key:string;dueAt:string;intervalDays:number;repetitions:number;lastAt:string;native?:unknown;nativeScheduler?:string}
export interface Scheduler {readonly version:string;step(prior:Card|undefined,key:string,rating:Rating,at:string):Card}
/** Transparent, provisional comparison baseline; NOT FSRS. No fitted parameters. */
export const baseline:Scheduler={version:'fixed-interval-baseline-v1',step(prior,key,rating,at){
 const ms=Date.parse(at);if(!Number.isFinite(ms))throw Error('Invalid event time');
 const days=rating==='Again'?0:!prior||prior.intervalDays===0?1:Math.min(30,prior.intervalDays*2);
 const wait=days===0?10*60_000:days*86400000;
 return {key,dueAt:new Date(ms+wait).toISOString(),intervalDays:days,repetitions:(prior?.repetitions??0)+1,lastAt:at};
}};
export const cardKey=(e:Pick<Observation,'targetId'|'modality'>)=>JSON.stringify([e.targetId,e.modality]);
export function deriveCards<T extends Observation & {occurredAt:string}>(events:readonly T[],eligible:(e:T)=>boolean,scheduler:Scheduler=baseline):ReadonlyMap<string,Card>{
 const cards=new Map<string,Card>(),seen=new Set<string>();
 // Local append order is canonical. Reject duplicate IDs instead of counting twice.
 for(const e of events){if(seen.has(e.id))throw Error('Duplicate event in replay');seen.add(e.id);const rating=retrievalRating(e,eligible(e));if(!rating)continue;const key=cardKey(e);const prev=cards.get(key);const at=prev&&Date.parse(prev.lastAt)>Date.parse(e.occurredAt)?prev.lastAt:e.occurredAt;cards.set(key,scheduler.step(prev,key,rating,at));}
 return cards;
}
