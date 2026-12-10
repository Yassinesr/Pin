import {corpusInformedRelease as legacyRelease} from '../learning-engine/corpus-informed-release.js';
import type {Release} from '../learning-engine/content.js';
import {initial,type Snapshot} from '../learning-engine/session.js';
import {validateSnapshot} from './backup.js';
import type {LocalStore} from './index.js';
// Owner confirmed the pre-release learner records are disposable test records.
// Reset only recognized previous draft catalogs in the current local store.
// Never migrate old answers into revised content or clear unrelated/unknown data.
const obsolete:Readonly<Record<string,string>>={
 'local-draft-2':'local-context-v2',
 'local-draft-3':'local-context-v2',
 'local-context-v2-draft-1':'local-context-v2',
 'local-practical-expansion-draft-1':'local-practical-expansion'
};
export async function loadCorpusDraft(store:Pick<LocalStore,'load'|'commit'>,release:Release=legacyRelease):Promise<Snapshot>{
 const prior=await store.load();
 if(!prior)return validateSnapshot(initial(release),release);
 // Pre-lineage schema-1 drafts stored releaseId rather than catalogId.
 const legacy=prior as Snapshot&{releaseId?:string};
 const oldId=prior.catalogId??legacy.releaseId;
 const known=typeof oldId==='string'&&Object.hasOwn(obsolete,oldId);
 const matchingIdentity=known&&(prior.lineageId===obsolete[oldId]||(!prior.lineageId&&(!legacy.releaseId||legacy.releaseId===oldId)));
 if(prior.schema===1&&matchingIdentity&&Number.isSafeInteger(prior.revision)&&prior.revision>=0&&prior.revision<Number.MAX_SAFE_INTEGER){
  return store.commit(prior.revision,validateSnapshot({...initial(release),revision:prior.revision},release));
 }
 const validated=validateSnapshot(prior,release);
 // Adopt the additive catalog atomically; never drop or reinterpret valid prior observations.
 if(prior.catalogId!==release.id&&release.starterLearning)return store.commit(prior.revision,{...validated,minLineageVersion:release.lineageVersion});
 return validated;
}
