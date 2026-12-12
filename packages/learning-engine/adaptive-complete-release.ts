import {extendWords} from './lexical-extension.js';
import {corpusInformedRelease} from './corpus-informed-release.js';
import {adaptiveStarterBank} from './starter-adaptive.generated.js';
import {validateRelease,type Release} from './content.js';
import {studyAdditions} from './study-additions.js';
// Additive catalog: retain every existing item/version and its evidence.
const baseRelease:Release={
 ...corpusInformedRelease,id:'local-adaptive-starter-draft-2',lineageVersion:2,starterLearning:true,
 targets:[...corpusInformedRelease.targets,...adaptiveStarterBank.targets],
 items:[...corpusInformedRelease.items,...adaptiveStarterBank.items],
 introductions:{...corpusInformedRelease.introductions,...adaptiveStarterBank.introductions}
};
// Learning audit 2026-12-11: additive production, guided building and listening placeholders (draft, review pending).
const additions=studyAdditions(baseRelease);
export const adaptiveCompleteRelease:Release={...baseRelease,items:[...baseRelease.items,...additions.items,...extendWords(baseRelease)]};
validateRelease(adaptiveCompleteRelease,true);
