import {eligibleObservations,completeCheck,item,type Snapshot,type Run} from './session.js';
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
 const e=eligibleObservations(s,r);const rows=r.targets.map(t=>{const q=r.items.find(q=>q.targetId===t.id&&q.kind==='recognition'&&q.modality==='written');return {id:t.id,hanzi:q?.stimulus??r.vocabulary?.[t.id]?.hanzi??r.introductions?.[t.id]?.hanzi??t.id,meaning:q?.options[q.answer]??r.vocabulary?.[t.id]?.meaning??r.introductions?.[t.id]?.meaning??'',introduced:!!s.introducedTargets?.includes(t.id),observations:e.filter(x=>x.targetId===t.id&&r.items.some(q=>q.id===x.itemId&&q.version===x.itemVersion&&q.kind==='recognition'))};});
 const constructions=[...new Set(r.items.map(q=>q.constructionId).filter((x):x is string=>!!x))].map(id=>({id,observations:e.filter(x=>r.items.some(q=>q.id===x.itemId&&q.version===x.itemVersion&&q.constructionId===id)).map(x=>({...x,task:taskLabel(r.items.find(q=>q.id===x.itemId&&q.version===x.itemVersion)!)}))}));
 return {rows,constructions};
}

/** Completed check only. Keep unlike tasks/modalities separate; no composite result. */
export function checkSummary(run:Run,r:Release){
 if(!completeCheck(run))return null;
 const groups=new Map<string,{label:string;total:number;correct:number;uncertain:number;incorrect:number}>();
 const pairs=new Map<string,{written?:string;audio?:string}>();
 for(const e of run.events){const q=r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion);if(!q)return null;
  const label=q.kind==='recognition'?(q.modality==='audio'?'Words by ear':'Words in writing'):q.modality==='audio'?'Sentences by ear':q.kind==='grammar'?'Grammar in context':'Sentences in writing';
  const g=groups.get(label)??{label,total:0,correct:0,uncertain:0,incorrect:0};g.total++;if(e.outcome==='correct')g.correct++;else if(e.outcome==='not_sure')g.uncertain++;else g.incorrect++;groups.set(label,g);
  if(q.kind==='recognition'){const p=pairs.get(q.targetId)??{};p[q.modality]=e.outcome;pairs.set(q.targetId,p);}
 }
 const matched={total:0,both:0,writtenOnly:0,audioOnly:0,neither:0,uncertain:0};
 for(const p of pairs.values()){if(!p.written||!p.audio)continue;matched.total++;if(p.written==='not_sure'||p.audio==='not_sure')matched.uncertain++;else if(p.written==='correct'&&p.audio==='correct')matched.both++;else if(p.written==='correct')matched.writtenOnly++;else if(p.audio==='correct')matched.audioOnly++;else matched.neither++;}
 return {groups:[...groups.values()],matched};
}

/** Context responses are comprehension observations; never assign them to every constituent word or construction. */
export function contextEvidence(s:Snapshot,r:Release){const rows=new Map<string,{group:string;scene:string;intent:string;events:import('./session.js').Event[]}>();for(const e of eligibleObservations(s,r)){const q=r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion);if(!q?.context||q.kind==='construction')continue;const c=q.context;const k=JSON.stringify([c.group,c.intent]);const row=rows.get(k)??{group:c.group,scene:c.scene,intent:c.intent,events:[]};row.events.push(e);rows.set(k,row);}return [...rows.values()];}

/** Display equivalent spellings/glosses once. Do not merge sense IDs or scheduler evidence. */
export function vocabularyDisplay(s:Snapshot,r:Release){
 const rows=languageEvidence(s,r).rows;
 const groups=new Map<string,{hanzi:string;meaning:string;entries:(typeof rows)[number][]}>();
 for(const row of rows){
  const key=JSON.stringify([row.hanzi.normalize('NFC'),row.meaning.trim().toLowerCase()]);
  const current=groups.get(key)??{hanzi:row.hanzi,meaning:row.meaning,entries:[]};
  current.entries.push(row);groups.set(key,current);
 }
 return [...groups.values()];
}
