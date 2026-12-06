import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {projectLearner} from '../build/packages/learning-engine/learner-intelligence.js';

describe('Evidence Projection (Phase 2)', ()=>{
 it('includes events from available items', ()=>{
  const release={
   id:'release-1',
   items:[{
    id:'item-1',
    version:1,
    family:'family-1',
    modality:'written',
    targetId:'target-1',
    kind:'recognition'
   }]
  };
  const events=[{
   id:'event-1',
   releaseId:'release-1',
   itemId:'item-1',
   itemVersion:1,
   familyId:'family-1',
   modality:'written',
   targetId:'target-1',
   firstAttempt:true,
   outcome:'correct',
   hintLevel:0,
   occurredAt:'2026-01-01T12:00:00Z'
  }];

  const result=projectLearner(release,events);

  assert.equal(result.skills.length,1,'Should include one skill observation');
  assert.equal(result.skills[0].correct,1,'Should count the correct event');
  assert.equal(result.retiredObservations,0,'Should have no retired observations');
 });

 it('excludes events from missing items and increments retiredObservations', ()=>{
  const release={
   id:'release-2',
   items:[{
    id:'item-1',
    version:1,
    family:'family-1',
    modality:'written',
    targetId:'target-1',
    kind:'recognition'
   }]
  };
  const events=[
   {
    id:'event-1',
    releaseId:'release-2',
    itemId:'item-1',
    itemVersion:1,
    familyId:'family-1',
    modality:'written',
    targetId:'target-1',
    firstAttempt:true,
    outcome:'correct',
    hintLevel:0,
    occurredAt:'2026-01-01T12:00:00Z'
   },
   {
    id:'event-2',
    releaseId:'release-1',
    itemId:'item-999',
    itemVersion:1,
    familyId:'family-999',
    modality:'written',
    targetId:'target-999',
    firstAttempt:true,
    outcome:'correct',
    hintLevel:0,
    occurredAt:'2026-01-01T13:00:00Z'
   }
  ];

  const result=projectLearner(release,events);

  assert.equal(result.skills.length,1,'Should include only the available item');
  assert.equal(result.retiredObservations,1,'Should count one retired observation');
 });

 it('resolves historical events with different releaseId via item lookup', ()=>{
  const release={
   id:'release-3',
   items:[
    {
     id:'item-1',
     version:1,
     family:'family-1',
     modality:'written',
     targetId:'target-1',
     kind:'recognition'
    },
    {
     id:'item-2',
     version:1,
     family:'family-2',
     modality:'spoken',
     targetId:'target-2',
     kind:'recognition'
    }
   ]
  };
  const events=[
   {
    id:'event-1',
    releaseId:'release-1',
    itemId:'item-1',
    itemVersion:1,
    familyId:'family-1',
    modality:'written',
    targetId:'target-1',
    firstAttempt:true,
    outcome:'correct',
    hintLevel:0,
    occurredAt:'2026-01-01T12:00:00Z'
   },
   {
    id:'event-2',
    releaseId:'release-2',
    itemId:'item-2',
    itemVersion:1,
    familyId:'family-2',
    modality:'spoken',
    targetId:'target-2',
    firstAttempt:true,
    outcome:'incorrect',
    hintLevel:0,
    occurredAt:'2026-01-01T13:00:00Z'
   },
   {
    id:'event-3',
    releaseId:'release-1',
    itemId:'item-999',
    itemVersion:1,
    familyId:'family-999',
    modality:'written',
    targetId:'target-999',
    firstAttempt:true,
    outcome:'correct',
    hintLevel:0,
    occurredAt:'2026-01-01T14:00:00Z'
   }
  ];

  const result=projectLearner(release,events);

  assert.equal(result.skills.length,2,'Should include two skills from available items');
  assert.equal(result.retiredObservations,1,'Should count one retired observation');

  const writtenSkill=result.skills.find(s=>s.dimension==='written-word');
  const spokenSkill=result.skills.find(s=>s.dimension==='spoken-word');

  assert.ok(writtenSkill,'Should have written-word skill');
  assert.ok(spokenSkill,'Should have spoken-word skill');
  assert.equal(writtenSkill.correct,1,'Should count correct event from release-1');
  assert.equal(spokenSkill.incorrect,1,'Should count incorrect event from release-2');
 });
});
