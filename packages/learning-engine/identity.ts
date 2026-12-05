import {eligibleObservations,item,type Snapshot,type Run} from './session.js';
import type {Release,Item} from './content.js';
export function taskLabel(q:Item){return q.kind==='construction'?'Guided construction':q.kind==='grammar'?'Grammar contrast':q.modality==='audio'?'Listening':q.kind==='recognition'?'Word recognition':'Sentence meaning';}
/** Preview only what is actually frozen; post-probe practice is not yet known. */
export function describePlan(run:Run,r:Release):{label:string;count:number}[]{
 if(run.stage==='review'||run.stage==='probe_review')return [{label:run.stage==='review'?'Session review':'First-look review',count:1}];
 const counts=new Map<string,number>();const remainingIntro=(run.introductions?.length??0)-(run.introductionCursor??0);if(remainingIntro>0)counts.set('Word introductions',remainingIntro);
 for(const p of run.plan.slice(run.cursor+(run.feedback?1:0))){const q=item(r,p);const label=run.stage==='first_look'?q.modality==='audio'?'Spoken first look':'Written first look':run.stage==='check'?'Independent '+taskLabel(q).toLowerCase():taskLabel(q);counts.set(label,(counts.get(label)??0)+1);}
 if(run.feedback)counts.set('Review current answer',1);return [...counts].map(([label,count])=>({label,count}));
}
export function languageEvidence(s:Snapshot,r:Release){
 const e=eligibleObservations(s,r);const rows=r.targets.map(t=>{const q=r.items.find(q=>q.targetId===t.id&&q.kind==='recognition'&&q.modality==='written');return {id:t.id,hanzi:q?.stimulus??t.id,meaning:q?.options[q.answer]??'',introduced:!!s.introducedTargets?.includes(t.id),observations:e.filter(x=>x.targetId===t.id&&r.items.some(q=>q.id===x.itemId&&q.version===x.itemVersion&&q.kind==='recognition'))};});
 const constructions=[...new Set(r.items.map(q=>q.constructionId).filter((x):x is string=>!!x))].map(id=>({id,observations:e.filter(x=>r.items.some(q=>q.id===x.itemId&&q.version===x.itemVersion&&q.constructionId===id)).map(x=>({...x,task:taskLabel(r.items.find(q=>q.id===x.itemId&&q.version===x.itemVersion)!)}))}));
 return {rows,constructions};
}
