import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {compileContexts} from '../scripts/context_core.mjs';
import {refineBank} from '../scripts/context_refined.mjs';
import {graph,learner,needs,plan,contentDemand,defaults} from '../scripts/learning_system_v2.mjs';
import {verify} from './learning_system_v2_checks.mjs';
test('unified reference',()=>{const s=JSON.parse(readFileSync(new URL('../content/context_frames_refined.json',import.meta.url),'utf8'));console.log(verify(s,refineBank(s,compileContexts(s)),graph,learner,needs,plan,contentDemand,defaults));});
