import type {Item,Release} from './content.js';
import type {Target,ProbeEvidence} from './index.js';
import {firstLookNeeded} from './index.js';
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
 const first=pairs.map((p,i)=>i%2?p.a:p.w),second=pairs.map((p,i)=>i%2?p.w:p.a);
 return [...first,...singles,...second];
}
