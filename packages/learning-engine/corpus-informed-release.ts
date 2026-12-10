// Separate opt-in draft catalog. Never replace pinned definitions or migrate evidence implicitly.
import {experienceRelease,expandedPracticalRelease} from './contextual-release.js';
import {corpusPracticalExpansion} from './corpus-practical.generated.js';
import {corpusRevisions,corpusIntroductions} from './corpus-revisions.generated.js';
import {validateRelease,type Release,type Item} from './content.js';
import {journeyPrompt} from './journeys.js';
const revisions=new Map(corpusRevisions.map(x=>[x.id,x]));
if(revisions.size!==corpusRevisions.length)throw Error('Duplicate revision');
const items=experienceRelease.items.map(q=>{
 const rev=revisions.get(q.id);if(!rev)return q;
 const v=rev.item;
 if(rev.priorVersion!==q.version||Number(v.version)<=Number(q.version)||v.id!==q.id||v.family!==q.family||v.bank!==q.bank||v.targetId!==q.targetId||v.modality!==q.modality||v.kind!==q.kind||v.stimulus!==q.stimulus||v.answer!==q.answer||v.options[v.answer]!==q.options[q.answer]||JSON.stringify(v.acceptedOrders)!==JSON.stringify(q.acceptedOrders))throw Error('Invalid editorial revision: '+q.id);
 return v;
});
if(corpusRevisions.some(x=>!experienceRelease.items.some(q=>q.id===x.id)))throw Error('Unresolved revision');
export const corpusInformedRelease:Release={
 ...experienceRelease,id:'local-corpus-informed-draft-1',lineageId:'local-corpus-informed',lineageVersion:1,compatibleFrom:1,status:'draft',
 targets:[...experienceRelease.targets,...corpusPracticalExpansion.targets],
 vocabulary:{...experienceRelease.vocabulary,...corpusPracticalExpansion.vocabulary},
 introductions:{...experienceRelease.introductions,...corpusIntroductions},
 items:[...items,...corpusPracticalExpansion.items],journeys:corpusPracticalExpansion.journeys
};
validateRelease(corpusInformedRelease,true);
export function corpusJourneyPrompt(q:Item):string {
 const old=expandedPracticalRelease.items.find(x=>x.id===q.id);
 return old&&old.prompt!==q.prompt?q.prompt:journeyPrompt(q);
}
