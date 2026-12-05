import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contextualRelease as r} from '../build/packages/learning-engine/contextual-release.js';
import {validateRelease} from '../build/packages/learning-engine/content.js';
import {initial,start,confirm,draft,reveal,next,item,introductionPending,acknowledgeIntroduction,closeReview,cards,eligibleObservations} from '../build/packages/learning-engine/session.js';
import {contextEvidence,languageEvidence} from '../build/packages/learning-engine/identity.js';
import {validateSnapshot} from '../build/packages/local-storage/backup.js';
const now='2026-12-06T12:00:00Z';
function intro(s){while(s.run&&introductionPending(s.run))s=acknowledgeIntroduction(s,r);return s;}
function answer(s,n,assisted=false){s=intro(s);if(assisted)s=reveal(s,r);const q=item(r,s.run.plan[s.run.cursor]);return confirm(draft(s,s.run.plan[s.run.cursor].options.indexOf(q.answer)),r,'event-'+n,now);}
test('v2 context path from zero, real state machine and backup validation',()=>{validateRelease(r,true);assert.throws(()=>validateRelease(r));let s=start(initial(r),r,'run','seed',now);assert.equal(s.run.stage,'practice');assert.equal(item(r,s.run.plan[0]).stimulus,'你好！');assert.equal(s.run.events.length,0);validateSnapshot(s,r);let texts=[];for(let i=0;i<6&&s.run.stage==='practice';i++){texts.push(item(r,s.run.plan[s.run.cursor]).stimulus);s=answer(s,i,true);validateSnapshot(s,r);s=next(s,r,now);validateSnapshot(s,r);}assert.equal(s.run.stage,'review');assert.ok(texts.includes('我想喝水。'));assert.ok(s.run.events.length<=6);assert.equal(cards(s,r).size,0);assert.ok(contextEvidence(s,r).length>0);assert.ok(languageEvidence(s,r).rows.filter(x=>x.id.startsWith('v2:')).every(x=>x.observations.length===0));s=closeReview(s);validateSnapshot(s,r);assert.ok(eligibleObservations(s,r).length>0);});
test('context profile does not remove required isolated recognition probes',()=>{const s=start(initial(r),r,'recognition','seed',now,[],'recognition');assert.equal(s.run.stage,'first_look');assert.ok(s.run.plan.every(p=>item(r,p).bank==='probe'));});
test('context release rejects incompatible references and cannot publish',()=>{const q=r.items.find(q=>q.context);assert.throws(()=>validateRelease({...r,items:r.items.map(x=>x.id===q.id?{...x,context:{...q.context,required:['missing']}}:x)},true));assert.throws(()=>validateRelease({...r,status:'approved'},true));});
