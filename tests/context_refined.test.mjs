import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import {compileContexts} from '../scripts/context_core.mjs';
import {refineBank,burden,selectPractice} from '../scripts/context_refined.mjs';
import {refinedQueue,checkRefinedReviews} from '../scripts/context_refined_review.mjs';
import {validateReviews} from '../scripts/context_review.mjs';
import {checkRefinement} from './context_refined_checks.mjs';
test('refined context planning and transitive review',()=>console.log(checkRefinement(JSON.parse(readFileSync(new URL('../content/context_frames_refined.json',import.meta.url),'utf8')),compileContexts,refineBank,burden,selectPractice,refinedQueue,checkRefinedReviews,validateReviews,s=>createHash('sha256').update(s).digest('hex'))));
