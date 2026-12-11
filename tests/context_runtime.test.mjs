import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contextualRelease as r} from '../build/packages/learning-engine/contextual-release.js';
import {validateRelease} from '../build/packages/learning-engine/content.js';
import {JOURNEYS,chooseJourney,nextJourney,journeyById,journeyResult,members} from '../build/packages/learning-engine/journeys.js';
import {initial,start,confirm,draft,reveal,nextCue,next,item,introductionPending,closeReview,cards,eligibleObservations,finish} from '../build/packages/learning-engine/session.js';
import {contextEvidence,languageEvidence} from '../build/packages/learning-engine/identity.js';
import {validateSnapshot} from '../build/packages/local-storage/backup.js';
const now='2026-12-06T12:00:00Z',tomorrow='2026-12-07T12:00:00Z',old='2026-11-20T12:00:00Z';
const scenarios=[
  [
    "zero",
    [],
    "2026-12-06T12:00:00Z",
    "get-a-drink"
  ],
  [
    "strong relevant reading",
    [
      {
        "itemId": "v2-reason",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-12-06T12:00:00Z"
      }
    ],
    "2026-12-06T12:00:00Z",
    "explain-a-choice"
  ],
  [
    "fragile baseline",
    [
      {
        "itemId": "v2-request--beverage-water",
        "outcome": "not_sure",
        "hintLevel": 0,
        "occurredAt": "2026-12-06T12:00:00Z"
      }
    ],
    "2026-12-06T12:00:00Z",
    "get-a-drink"
  ],
  [
    "completed water",
    [
      {
        "itemId": "v2-journey-water-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-12-06T12:00:00Z"
      }
    ],
    "2026-12-06T12:00:00Z",
    "choose-a-drink"
  ],
  [
    "completed with support",
    [
      {
        "itemId": "v2-journey-water-close",
        "outcome": "correct",
        "hintLevel": 2,
        "occurredAt": "2026-12-06T12:00:00Z"
      }
    ],
    "2026-12-06T12:00:00Z",
    "friendly-encounter"
  ],
  [
    "uncertain final",
    [
      {
        "itemId": "v2-journey-water-close",
        "outcome": "not_sure",
        "hintLevel": 0,
        "occurredAt": "2026-12-06T12:00:00Z"
      }
    ],
    "2026-12-06T12:00:00Z",
    "friendly-encounter"
  ],
  [
    "previous failures",
    [
      {
        "itemId": "v2-journey-water-close",
        "outcome": "incorrect",
        "hintLevel": 0,
        "occurredAt": "2026-11-20T12:00:00Z"
      },
      {
        "itemId": "v2-journey-social-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-11-20T12:00:00Z"
      }
    ],
    "2026-12-06T12:00:00Z",
    "get-a-drink"
  ],
  [
    "known everything today",
    [
      {
        "itemId": "v2-journey-water-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-12-06T12:00:00Z"
      },
      {
        "itemId": "v2-journey-social-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-12-06T12:00:00Z"
      },
      {
        "itemId": "v2-journey-preference-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-12-06T12:00:00Z"
      },
      {
        "itemId": "v2-journey-reason-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-12-06T12:00:00Z"
      }
    ],
    "2026-12-06T12:00:00Z",
    null
  ],
  [
    "returning after absence",
    [
      {
        "itemId": "v2-journey-water-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-11-20T12:00:00Z"
      },
      {
        "itemId": "v2-journey-social-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-11-20T12:00:00Z"
      },
      {
        "itemId": "v2-journey-preference-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-11-20T12:00:00Z"
      },
      {
        "itemId": "v2-journey-reason-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-11-20T12:00:00Z"
      }
    ],
    "2026-12-06T12:00:00Z",
    "choose-a-drink"
  ],
  [
    "next day after support",
    [
      {
        "itemId": "v2-journey-water-close",
        "outcome": "correct",
        "hintLevel": 1,
        "occurredAt": "2026-11-20T12:00:00Z"
      },
      {
        "itemId": "v2-journey-social-close",
        "outcome": "correct",
        "hintLevel": 0,
        "occurredAt": "2026-11-20T12:00:00Z"
      }
    ],
    "2026-12-07T12:00:00Z",
    "get-a-drink"
  ]
];
const outcomes=[['correct',0],['correct',1],['incorrect',0],['not_sure',0]];
function respond(s,outcome,hint,n){s=JSON.parse(JSON.stringify(s));assert.equal(introductionPending(s.run),undefined);for(let k=0;k<hint;k++){const q0=item(r,s.run.plan[s.run.cursor]);if(nextCue(q0,s.run.hint)===null)break;s=reveal(draft(s,'not_sure'),r);}const q=item(r,s.run.plan[s.run.cursor]),p=s.run.plan[s.run.cursor];const selection=outcome==='not_sure'?'not_sure':p.options.indexOf(outcome==='correct'?q.answer:(q.answer+1)%4);const v=confirm(draft(s,selection),r,s.run.id+'-event-'+n,now);assert.equal(v.run.events.at(-1).outcome,outcome);validateSnapshot(v,r);return v;}
function complete(s){while(s.run.stage==='practice'){s=respond(s,'correct',0,s.run.events.length);s=next(s,r,now);validateSnapshot(s,r);}return s;}
test('all reachable learner response branches in real session, saved state and evidence',()=>{validateRelease(r,true);assert.throws(()=>validateRelease(r));let root=initial(r),paths=0;const visited=[];for(let n=0;n<4;n++){const s=start(root,r,'journey-'+n,'seed',now);const j=journeyById(s.run.journeyId);assert.ok(j);visited.push(j.id);const walk=(state)=>{validateSnapshot(state,r);assert.deepEqual(start(state,r,'unused','seed',now),state);if(state.run.stage==='review'){assert.equal(state.run.events[0].itemId,j.opening);assert.equal(state.run.events.at(-1).itemId,j.closing);assert.equal(new Set(state.run.events.map(e=>e.itemId)).size,state.run.events.length);assert.ok(state.run.events.length<=6);assert.equal(cards(state,r).size,0);assert.ok(languageEvidence(state,r).rows.filter(x=>x.id.startsWith('v2:')).every(x=>x.observations.length===0));assert.ok(contextEvidence(state,r).length>0);assert.notEqual(journeyResult(j,state.run.events).status,'unfinished');validateSnapshot(closeReview(state),r);paths++;return;}assert.ok(members(j).includes(state.run.plan[state.run.cursor].itemId));for(const [o,h] of outcomes){const answered=respond(state,o,h,state.run.events.length);const resumed=JSON.parse(JSON.stringify(answered));validateSnapshot(resumed,r);walk(next(resumed,r,now));}};walk(s);root=closeReview(complete(s));}
assert.equal(new Set(visited).size,4);assert.equal(paths,1120);assert.throws(()=>start(root,r,'exhausted','seed',now));assert.ok(start(root,r,'return','seed',tomorrow).run.journeyId);});
test('profile, readiness, revisit and sparse content selection',()=>{for(const [label,history,at,want] of scenarios)assert.equal(chooseJourney(r.items,history,at)?.id,want??undefined,label);assert.equal(chooseJourney([],[],now),undefined);assert.equal(chooseJourney(r.items.filter(q=>JOURNEYS.some(j=>q.id===j.opening)),[],now),undefined);});
test('early end and saved plan integrity',()=>{let s=start(initial(r),r,'early','seed',now);const j=journeyById(s.run.journeyId);s=respond(s,'not_sure',0,0);assert.equal(journeyResult(j,s.run.events).status,'unfinished');const broken=structuredClone(s);broken.run.journeyId='friendly-encounter';assert.throws(()=>validateSnapshot(broken,r));s=finish(s,now);assert.equal(journeyResult(j,s.run.events).status,'unfinished');validateSnapshot(s,r);});
test('isolated recognition still requires probes and context fixture cannot publish',()=>{const s=start(initial(r),r,'recognition','seed',now,[],'recognition');assert.equal(s.run.stage,'first_look');assert.ok(s.run.plan.every(p=>item(r,p).bank==='probe'));const q=r.items.find(q=>q.context);assert.throws(()=>validateRelease({...r,items:r.items.map(x=>x.id===q.id?{...x,context:{...q.context,required:['missing']}}:x)},true));assert.throws(()=>validateRelease({...r,status:'approved'},true));});
