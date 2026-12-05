/** Candidate integration: real ts-fsrs v6 API; no local imitation or fallback. */
import { DefaultScheduler, Rating } from 'ts-fsrs';
import type { Scheduler, Card } from './scheduler.js';

export const FSRS_VERSION='ts-fsrs-6.0.1/FSRS-7/pin-policy-v1';
export const fsrsOptions={
  version:'FSRS-7',
  desiredRetention:0.90,
  enableShortTerm:true,
  learningSteps:['1m','10m'],
  relearningSteps:['10m'],
  graduatingInterval:1,
  allowModelOverride:true,
  enableFuzz:false,
  maximumInterval:36500
} as const;
const engine=await DefaultScheduler(fsrsOptions);
type NativeCard=Parameters<typeof engine.review>[0]['card'];
export const fsrsScheduler:Scheduler={
  version:FSRS_VERSION,
  step(prior:Card|undefined,key,rating,at){
    const now=new Date(at);
    if(!Number.isFinite(now.getTime()))throw Error('Invalid event time');
    if(prior&&(prior.key!==key||prior.nativeScheduler!==FSRS_VERSION||!prior.native))throw Error('Incompatible scheduler state; replay original observations');
    const card=prior?prior.native as NativeCard:engine.newCard({cardId:key,now});
    const result=engine.review({card,grade:rating==='Good'?Rating.Good:Rating.Again,now}).card;
    const due=result.dueAt.getTime();
    if(!Number.isFinite(due)||due<now.getTime())throw Error('Invalid FSRS due date');
    return {key,dueAt:result.dueAt.toISOString(),intervalDays:(due-now.getTime())/86400000,repetitions:result.reps,lastAt:now.toISOString(),native:result,nativeScheduler:FSRS_VERSION};
  }
};
