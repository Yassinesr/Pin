import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {compileContexts,contextBurden,reachableContexts} from '../scripts/context_core.mjs';
import {buildQueue,validateReviews} from '../scripts/context_review.mjs';
import {checkExpanded} from './context_expanded_checks.mjs';
test('expanded contexts and version-bound review',()=>console.log(checkExpanded(JSON.parse(readFileSync(new URL('../content/context_frames_expanded.json',import.meta.url),'utf8')),compileContexts,contextBurden,reachableContexts,buildQueue,validateReviews,s=>createHash('sha256').update(s).digest('hex'))));
