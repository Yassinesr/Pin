import type {Item,Release} from './content.js';
import type {Target,ProbeEvidence} from './index.js';
import {firstLookNeeded} from './index.js';
export const PAIR_MIN_INTERVENING=4;
export const audioReady=(q:Item)=>q.modality==='written'||(q.audioStatus==='approved'&&!!q.audioPath&&!!q.recordingId);
/** Deterministic balanced pair order; halves differ by <=1, separation n-1.
 * If any required pair member is unavailable, defer the entire target. */
export function buildFirstLook(targets:readonly Target[],release:Release,evidence:readonly ProbeEvidence[],maxWords=6):Item[]{
 const pairs:{w:Item;a:Item}[]=[], singles:Item[]=[];let count=0;
 for(const t of targets){if(count>=maxWords)break;if(!t.isolated||!firstLookNeeded(t,evidence).length)continue;
  const w=release.items.find(q=>q.bank==='probe'&&q.targetId===t.id&&q.modality==='written');if(!w)continue;
  if(!t.pairEligible){singles.push(w);count++;continue;}
  const a=release.items.find(q=>q.bank==='probe'&&q.targetId===t.id&&q.modality==='audio'&&q.voice==='C'&&audioReady(q));if(!a)continue;
  const wSet=[...w.options].sort(),aSet=[...a.options].sort();if(wSet.some((v,i)=>v!==aSet[i])||w.options[w.answer]!==a.options[a.answer])continue;
  pairs.push({w,a});count++;
 }
 return separate(pairs,singles);
}
function separate(pairs:readonly {w:Item;a:Item}[],singles:readonly Item[]):Item[]{
 const first=pairs.map((p,i)=>i%2?p.a:p.w),second=pairs.map((p,i)=>i%2?p.w:p.a);
 const plan=[...first,...singles,...second];
 // Four intervening prompts when feasible; smaller sets maximize the attainable gap.
 const required=Math.min(PAIR_MIN_INTERVENING,Math.max(0,pairs.length+singles.length-1));
 for(const p of pairs){if(Math.abs(plan.indexOf(p.w)-plan.indexOf(p.a))-1<required)throw Error('Probe separation invariant');}
 return plan;
}

/** Matched periodic checks use only the already eligible, unexposed check bank.
 * Reserve whole pairs before contextual items. Defaults are development limits, not a new approved check size. */
export function buildMatchedCheck(targets:readonly Target[],items:readonly Item[],maxPairs=6,maxContexts=5):Item[]{
 const pairs:{w:Item;a:Item}[]=[],families=new Set<string>();
 const unused=(q:Item)=>q.bank==='check'&&!families.has(q.family);
 for(const t of targets){if(pairs.length>=maxPairs)break;if(!t.isolated||!t.pairEligible)continue;
  const candidates=items.filter(q=>unused(q)&&q.kind==='recognition'&&q.targetId===t.id);
  let found:{w:Item;a:Item}|undefined;
  for(const w of candidates.filter(q=>q.modality==='written')){const a=candidates.find(q=>q.modality==='audio'&&q.voice==='C'&&audioReady(q)&&q.options.length===w.options.length&&[...q.options].sort().every((v,i)=>v===[...w.options].sort()[i])&&q.options[q.answer]===w.options[w.answer]);if(a){found={w,a};break;}}
  if(found){pairs.push(found);families.add(found.w.family);families.add(found.a.family);}
 }
 const contexts:Item[]=[];for(const q of items){if(contexts.length>=maxContexts)break;if(unused(q)&&q.kind!=='recognition'&&q.kind!=='construction'){contexts.push(q);families.add(q.family);}}
 return separate(pairs,contexts);
}
