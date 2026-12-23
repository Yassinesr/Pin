import {practiceProgress} from "./contexts.js";
import type {Snapshot,Event} from './session.js';
import type {Release,Item} from './content.js';
export const levelNames=['new','short','everyday','complex'] as const;
export const baseLevel=(s:Snapshot)=>s.preferences?.placement?.base??Math.max(0,levelNames.findIndex(x=>x===s.preferences?.onboarding?.level));
export const domain=(q:Item)=>q.modality==='audio'?'listening':q.kind??'sentence';
export function levelFor(s:Snapshot,r:Release,events:readonly Event[],key:string){
 return practiceLevel(s,r,events,key).band;
}
export function practiceLevel(s:Snapshot,r:Release,events:readonly Event[],key:string){
 const p=s.preferences?.placement;
 let band=p?.skills[key]??baseLevel(s);
 const byId=new Map(r.items.map(q=>[q.id,q]));
 let good=0,miss=0,observed=false;
 for(const e of events){
  if(e.mode!=='practice'||(p&&e.occurredAt<=p.at)||['skipped','technical_failure'].includes(e.outcome))continue;
  const q=byId.get(e.itemId);
  if(!q||domain(q)!==key||(q.band??0)!==band)continue;
  if(e.outcome==='correct'&&!e.hintLevel&&!e.replayCount)good++;else miss++;
  if(good+miss<6)continue;
  observed=true;
  if(good===6&&band<3)band++;
  if(miss>=4&&band>0)band--;
  good=miss=0;
 }
 const practice=practiceProgress(s,key,band);
 return {band:practice.band,estimated:!observed&&!practice.observed};
}
