import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {compileContexts,contextBurden,reachableContexts} from '../scripts/context_core.mjs';
import {runChecks} from './context_core_checks.mjs';
test('offline contextual compiler and supported frontier fixture',()=>{const source=JSON.parse(readFileSync(new URL('../content/context_frames_fixture.json',import.meta.url),'utf8'));console.log(runChecks(compileContexts,contextBurden,reachableContexts,source));});
