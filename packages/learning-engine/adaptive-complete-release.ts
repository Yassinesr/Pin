import {corpusInformedRelease} from './corpus-informed-release.js';
import {adaptiveStarterBank} from './starter-adaptive.generated.js';
import {validateRelease,type Release} from './content.js';
// Additive catalog: retain every existing item/version and its evidence.
export const adaptiveCompleteRelease:Release={
 ...corpusInformedRelease,id:'local-adaptive-starter-draft-2',lineageVersion:2,starterLearning:true,
 targets:[...corpusInformedRelease.targets,...adaptiveStarterBank.targets],
 items:[...corpusInformedRelease.items,...adaptiveStarterBank.items],
 introductions:{...corpusInformedRelease.introductions,...adaptiveStarterBank.introductions}
};
validateRelease(adaptiveCompleteRelease,true);
