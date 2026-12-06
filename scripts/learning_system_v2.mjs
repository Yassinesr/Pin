// Pure offline reference contract; draft intentions are never scored runtime items.
const need=(v,m)=>{if(!v)throw Error(m)};
const uniq=a=>[...new Set(a)];
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const time=t=>typeof t==="string"&&Number.isFinite(Date.parse(t));
const status="draft-reference-only";
export const key=(kind,id)=>JSON.stringify([kind,id]);
export function graph(source,bank){
 need(source.id===bank.id&&bank.status==="draft","Draft identity mismatch");
 const senses=new Map(source.senses.map(s=>[s.id,s])),grammar=new Map(source.grammar.map(g=>[g.id,g]));
 const chars=uniq(source.senses.flatMap(s=>[...s.hanzi])).sort(cmp).map(hanzi=>({id:"han:"+hanzi,hanzi,senses:source.senses.filter(s=>s.hanzi.includes(hanzi)).map(s=>s.id)}));
 const bySense=new Map(source.senses.map(s=>[s.id,[]]));
 for(const c of bank.contexts){
  need(c.required.every(s=>senses.has(s))&&c.targetIds.every(s=>c.required.includes(s))&&c.grammar.every(g=>grammar.has(g)),"Invalid context graph");
  for(const s of c.targetIds)bySense.get(s).push(c);
 }
 return {status,releaseId:source.id,senses,grammar,chars,bySense,contexts:bank.contexts,dialogues:bank.dialogues};
}
export function learner(g,events=[],introductions=[]){
 const groups=new Set(g.contexts.map(c=>c.diversityGroup)),chars=new Set(g.chars.map(c=>c.id));
 const valid=(k,id)=>({"character-recognition":chars,"character-reconstruction":chars,"written-sense":g.senses,"spoken-sense":g.senses,"written-grammar":g.grammar,"spoken-grammar":g.grammar,"guided-construction":g.grammar,"written-comprehension":groups,"spoken-comprehension":groups})[k]?.has(id);
 const skills=new Map(),seen=new Set();
 const get=(k,id)=>skills.get(key(k,id))??{state:"unobserved",correct:0,incorrect:0,uncertain:0,assisted:0,dates:[],families:[]};
 for(const i of introductions){need(valid(i.kind,i.id),"Unknown introduction");skills.set(key(i.kind,i.id),{...get(i.kind,i.id),state:"introduced"});}
 for(const e of events){
  need(valid(e.kind,e.id)&&typeof e.eventId==="string"&&e.eventId&&!seen.has(e.eventId)&&time(e.at)&&typeof e.family==="string"&&e.family&&["practice","first_look","check","placement"].includes(e.mode)&&["correct","incorrect","not_sure","skipped","technical_failure"].includes(e.outcome)&&typeof e.firstAttempt==="boolean"&&Number.isInteger(e.hintLevel)&&e.hintLevel>=0&&e.hintLevel<=3,"Invalid observation");
  seen.add(e.eventId);
  // completedEligibleSet is supplied only by an independently validated runtime adapter (not implemented here).
  if(e.mode!=="practice"&&e.completedEligibleSet!==true||!e.firstAttempt||["skipped","technical_failure"].includes(e.outcome))continue;
  const p=get(e.kind,e.id);
  if(e.hintLevel||e.kind==="character-reconstruction"){skills.set(key(e.kind,e.id),{...p,assisted:p.assisted+1});continue;}
  const correct=e.outcome==="correct",dates=uniq([...p.dates,...(correct?[e.at.slice(0,10)]:[])]),families=uniq([...p.families,...(correct?[e.family]:[])]);
  skills.set(key(e.kind,e.id),{...p,correct:p.correct+Number(correct),incorrect:p.incorrect+Number(e.outcome==="incorrect"),uncertain:p.uncertain+Number(e.outcome==="not_sure"),dates,families,last:e.at,state:!correct?"fragile":dates.length>=2&&families.length>=2?"demonstrated":"observed"});
 }
 return {get,known:(k,id)=>get(k,id).state==="demonstrated",skills};
}
export function needs(c,l,modality="written"){
 need(["written","spoken"].includes(modality),"Invalid modality");
 return {senses:c.required.filter(s=>!l.known(modality+"-sense",s)),characters:modality==="written"?c.characters.map(ch=>"han:"+ch).filter(id=>!l.known("character-recognition",id)):[],grammar:c.grammar.filter(id=>!l.known(modality+"-grammar",id)),words:c.wordTokens,segments:c.clauseSegments};
}
export const defaults={senses:2,characters:4,grammar:1,words:12,segments:2,activities:12,due:4};
export function plan(g,l,{at,policy=defaults,interests=[],exposedGroups=[],due=[],guideIds=[],audioIds=[],surfaceRanks=[]}={}){
 need(time(at)&&Object.keys(defaults).every(k=>Number.isInteger(policy[k])&&policy[k]>=0)&&policy.activities<=24,"Invalid policy");
 const activities=[],demand=[],used=new Set(exposedGroups),interest=new Set(interests),guides=new Set(guideIds),audio=new Set(audioIds),ranks=new Map(surfaceRanks.map(r=>[r.word,r.rank]));
 const push=a=>{if(activities.length<policy.activities)activities.push({...a,scored:false});};
 const seen=new Set();
 for(const d of [...due].sort((a,b)=>Date.parse(a.dueAt)-Date.parse(b.dueAt)||cmp(a.id,b.id))){
  const k=key(d.kind,d.id);if(seen.size>=policy.due||seen.has(k)||!time(d.dueAt)||Date.parse(d.dueAt)>Date.parse(at)||!g.senses.has(d.id)||!["written-sense","spoken-sense"].includes(d.kind))continue;
  seen.add(k);if(d.kind==="spoken-sense"&&!audio.has("sense:"+d.id)){demand.push({kind:"audio",target:d.id});continue;}
  push({kind:"retrieve",target:d.id,skill:d.kind,reason:"due-retrieval"});
 }
 const reachable=n=>Object.keys(n).every(k=>Array.isArray(n[k])?n[k].length<=policy[k]:n[k]<=policy[k]);
 const candidates=[];
 for(const c of g.contexts){const n=needs(c,l);if(!reachable(n))continue;
  for(const target of c.targetIds){
   const state=l.get("written-sense",target).state;
   const kind=state==="fragile"?"repair":state!=="demonstrated"?"acquire":n.grammar.length?"grammar":n.characters.length?"character":!used.has(c.diversityGroup)?"transfer":null;
   if(!kind)continue;
   const priority=({repair:5,acquire:4,grammar:3,character:3,transfer:2})[kind]+Number(interest.has(c.scene))+Number(!used.has(c.diversityGroup));
   candidates.push({c,n,target,kind,priority,rank:ranks.get(g.senses.get(target).hanzi)??Infinity});
  }
 }
 candidates.sort((a,b)=>b.priority-a.priority||a.n.senses.length-b.n.senses.length||a.n.grammar.length-b.n.grammar.length||a.n.characters.length-b.n.characters.length||a.rank-b.rank||a.n.words-b.n.words||cmp(a.c.id,b.c.id)||cmp(a.target,b.target));
 const selected=candidates[0];
 if(selected){
  const {c,n,target,kind}=selected;
  push({kind:"encounter",context:c.id,target,scene:c.scene,intent:c.intent,reason:kind,needs:n});
  if(n.senses.length||n.characters.length||n.grammar.length)push({kind:"reveal",context:c.id,needs:n});
  const ch=n.characters.find(id=>guides.has(id));if(ch)push({kind:"offer-reconstruct",character:ch,context:c.id});
  if(kind==="acquire"||kind==="repair")push({kind:"targeted-practice",context:c.id,target,skill:"written-sense"});
  if(n.grammar.length)push({kind:"grammar-practice",context:c.id,grammar:n.grammar});
  const next=g.bySense.get(target).filter(x=>x.diversityGroup!==c.diversityGroup&&!used.has(x.diversityGroup)&&reachable(needs(x,l))).sort((a,b)=>a.wordTokens-b.wordTokens||cmp(a.id,b.id))[0];
  if(next)push({kind:"apply-supported",context:next.id,target,needs:needs(next,l),reason:"different-use"});
  else demand.push({kind:"context-diversity",target,group:c.diversityGroup,scene:c.scene});
  if(audio.has(c.id)&&!l.known("spoken-sense",target))push({kind:"listen-supported",context:c.id,target,needs:needs(c,l,"spoken")});
  else if(!audio.has(c.id))demand.push({kind:"audio",context:c.id});
 }else demand.push({kind:"reachable-context",reason:"no-safe-context"});
 return {status,releaseId:g.releaseId,activities,demand,scoredItems:0,reason:selected?.kind??"no-reachable-context"};
}
export function contentDemand(g){return [...g.senses.values()].map(s=>({sense:s.id,surface:s.hanzi,groups:uniq(g.bySense.get(s.id).map(c=>c.diversityGroup)).length})).filter(x=>x.groups<3).sort((a,b)=>a.groups-b.groups||cmp(a.sense,b.sense));}
