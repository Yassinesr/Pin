// Governing criterion: Does this make something the learner previously couldn't understand or use become genuinely accessible?
// Evidence safeguard: Verify adaptive policy produces different, appropriate recommendations for different learner states without fabricating knowledge.

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  deriveLearnerContext,
  selectSessionObjective,
  estimateSessionLength,
  evaluateContinuation,
  recommendHintLevel,
  estimateNovelty,
  DEFAULT_PARAMETERS,
} from '../build/packages/learning-engine/adaptive-policy.js';

test('cold-start learner gets shorter session and first-look objective', () => {
  const context = {
    totalPracticeSessions: 0,
    totalPracticeItems: 0,
    recentAccuracy: 0.5,
    unfamiliarTargetsRemaining: 15,
    dueReviewCount: 0,
    availableStudyMinutes: null,
  };

  const length = estimateSessionLength(context, DEFAULT_PARAMETERS);
  assert.ok(length <= 12, `Cold-start session should be ≤12 items, got ${length}`);

  const objective = selectSessionObjective(context, false);
  assert.equal(objective.type, 'first_look');
  assert.ok(objective.targetItemCount <= 6);
});

test('experienced learner with due reviews gets review-focus objective', () => {
  const context = {
    totalPracticeSessions: 10,
    totalPracticeItems: 150,
    recentAccuracy: 0.75,
    unfamiliarTargetsRemaining: 5,
    dueReviewCount: 12,
    availableStudyMinutes: null,
  };

  const objective = selectSessionObjective(context, false);
  assert.equal(objective.type, 'review_focus');
  assert.ok(objective.targetItemCount >= 8 && objective.targetItemCount <= 12);
});

test('struggling learner gets shorter session', () => {
  const context = {
    totalPracticeSessions: 5,
    totalPracticeItems: 50,
    recentAccuracy: 0.3, // 30% accuracy
    unfamiliarTargetsRemaining: 10,
    dueReviewCount: 3,
    availableStudyMinutes: null,
  };

  const length = estimateSessionLength(context, DEFAULT_PARAMETERS);
  const baseline = DEFAULT_PARAMETERS.maxSessionItems;
  assert.ok(length < baseline * 0.75, `Struggling learner should get reduced session: ${length} vs ${baseline}`);
});

test('time-constrained session respects available minutes', () => {
  const context = {
    totalPracticeSessions: 5,
    totalPracticeItems: 50,
    recentAccuracy: 0.7,
    unfamiliarTargetsRemaining: 10,
    dueReviewCount: 3,
    availableStudyMinutes: 10, // 10 minutes available
  };

  const length = estimateSessionLength(context, DEFAULT_PARAMETERS);
  const maxByTime = Math.floor((10 * 60) / DEFAULT_PARAMETERS.estimatedSecondsPerItem);
  assert.ok(length <= maxByTime, `Time-constrained session: ${length} should be ≤ ${maxByTime}`);
  assert.ok(length >= DEFAULT_PARAMETERS.minSessionItems);
});

test('journey completion triggers early stop', () => {
  const run = {
    id: 'session-1',
    seed: 'test',
    stage: 'practice',
    plan: [{itemId: 'opening', itemVersion: '1', options: [0, 1, 2, 3]}, {itemId: 'closing', itemVersion: '1', options: [0, 1, 2, 3]}],
    cursor: 1,
    events: [
      {id: 'e1', sessionId: 'session-1', itemId: 'opening', targetId: 't1', modality: 'written', mode: 'practice', outcome: 'correct', firstAttempt: true, hintLevel: 0},
      {id: 'e2', sessionId: 'session-1', itemId: 'closing', targetId: 't2', modality: 'written', mode: 'practice', outcome: 'correct', firstAttempt: true, hintLevel: 0},
    ],
    probeComplete: false,
    feedback: false,
    hint: 0,
    draft: null,
    early: false,
    guards: 0,
    guardAt: 0,
    journeyId: 'test-journey',
    schedulerVersion: 'v1',
  };

  const objective = {type: 'practical_journey', journeyId: 'test-journey'};
  const context = {
    totalPracticeSessions: 5,
    totalPracticeItems: 50,
    recentAccuracy: 0.7,
    unfamiliarTargetsRemaining: 10,
    dueReviewCount: 3,
    availableStudyMinutes: null,
  };

  const decision = evaluateContinuation(run, objective, context);
  assert.equal(decision.continueSession, false);
  assert.equal(decision.reason, 'objective_met');
});

test('struggling pattern triggers early stop after guards', () => {
  const run = {
    id: 'session-1',
    seed: 'test',
    stage: 'practice',
    plan: Array.from({length: 10}, (_, i) => ({itemId: `item-${i}`, itemVersion: '1', options: [0, 1, 2, 3]})),
    cursor: 7,
    events: [
      {id: 'e1', sessionId: 'session-1', itemId: 'item-0', targetId: 't1', modality: 'written', mode: 'practice', outcome: 'incorrect', firstAttempt: true, hintLevel: 0},
      {id: 'e2', sessionId: 'session-1', itemId: 'item-1', targetId: 't2', modality: 'written', mode: 'practice', outcome: 'incorrect', firstAttempt: true, hintLevel: 0},
      {id: 'e3', sessionId: 'session-1', itemId: 'item-2', targetId: 't3', modality: 'written', mode: 'practice', outcome: 'correct', firstAttempt: true, hintLevel: 0},
      {id: 'e4', sessionId: 'session-1', itemId: 'item-3', targetId: 't4', modality: 'written', mode: 'practice', outcome: 'incorrect', firstAttempt: true, hintLevel: 0},
      {id: 'e5', sessionId: 'session-1', itemId: 'item-4', targetId: 't5', modality: 'written', mode: 'practice', outcome: 'incorrect', firstAttempt: true, hintLevel: 0},
    ],
    probeComplete: false,
    feedback: false,
    hint: 0,
    draft: null,
    early: false,
    guards: 2, // Second guard triggered
    guardAt: 3,
    schedulerVersion: 'v1',
  };

  const objective = {type: 'mixed_practice'};
  const context = {
    totalPracticeSessions: 5,
    totalPracticeItems: 50,
    recentAccuracy: 0.4,
    unfamiliarTargetsRemaining: 10,
    dueReviewCount: 3,
    availableStudyMinutes: null,
  };

  const decision = evaluateContinuation(run, objective, context);
  assert.equal(decision.continueSession, false);
  assert.equal(decision.reason, 'struggling_support');
});

test('normal progress continues session', () => {
  const run = {
    id: 'session-1',
    seed: 'test',
    stage: 'practice',
    plan: Array.from({length: 10}, (_, i) => ({itemId: `item-${i}`, itemVersion: '1', options: [0, 1, 2, 3]})),
    cursor: 3,
    events: [
      {id: 'e1', sessionId: 'session-1', itemId: 'item-0', targetId: 't1', modality: 'written', mode: 'practice', outcome: 'correct', firstAttempt: true, hintLevel: 0},
      {id: 'e2', sessionId: 'session-1', itemId: 'item-1', targetId: 't2', modality: 'written', mode: 'practice', outcome: 'correct', firstAttempt: true, hintLevel: 0},
      {id: 'e3', sessionId: 'session-1', itemId: 'item-2', targetId: 't3', modality: 'written', mode: 'practice', outcome: 'correct', firstAttempt: true, hintLevel: 0},
    ],
    probeComplete: false,
    feedback: false,
    hint: 0,
    draft: null,
    early: false,
    guards: 0,
    guardAt: 0,
    schedulerVersion: 'v1',
  };

  const objective = {type: 'mixed_practice', targetItemCount: 10};
  const context = {
    totalPracticeSessions: 5,
    totalPracticeItems: 50,
    recentAccuracy: 0.8,
    unfamiliarTargetsRemaining: 10,
    dueReviewCount: 3,
    availableStudyMinutes: null,
  };

  const decision = evaluateContinuation(run, objective, context);
  assert.equal(decision.continueSession, true);
  assert.equal(decision.reason, 'normal_progress');
});

test('cold-start learner gets construction hints', () => {
  const item = {
    id: 'construction-1',
    version: '1',
    family: 'fam-1',
    bank: 'practice',
    targetId: 't1',
    kind: 'construction',
    modality: 'written',
    prompt: 'Build this',
    stimulus: '我喝水',
    tiles: ['我', '喝', '水'],
    answer: ['我', '喝', '水'],
    explanation: 'I drink water',
    hints: ['Subject first', 'Verb next'],
  };

  const coldStartContext = {
    totalPracticeSessions: 0,
    totalPracticeItems: 5,
    recentAccuracy: 0.5,
    unfamiliarTargetsRemaining: 10,
    dueReviewCount: 0,
    availableStudyMinutes: null,
  };

  const hintLevel = recommendHintLevel(item, coldStartContext, []);
  assert.equal(hintLevel, 1, 'Cold-start learner should get hint for construction');
});

test('recognition items never get automatic hints', () => {
  const item = {
    id: 'rec-1',
    version: '1',
    family: 'fam-1',
    bank: 'practice',
    targetId: 't1',
    kind: 'recognition',
    modality: 'written',
    prompt: 'What does this mean?',
    stimulus: '水',
    options: ['water', 'tea', 'coffee', 'rice'],
    answer: 0,
    explanation: 'water',
    hints: [],
  };

  const strugglingContext = {
    totalPracticeSessions: 5,
    totalPracticeItems: 50,
    recentAccuracy: 0.3,
    unfamiliarTargetsRemaining: 10,
    dueReviewCount: 0,
    availableStudyMinutes: null,
  };

  const hintLevel = recommendHintLevel(item, strugglingContext, []);
  assert.equal(hintLevel, 0, 'Recognition items should not get automatic hints');
});

test('repeated failure on same family escalates support', () => {
  const item = {
    id: 'grammar-1',
    version: '1',
    family: 'fam-1',
    bank: 'practice',
    targetId: 't1',
    kind: 'grammar',
    modality: 'written',
    prompt: 'Choose correct meaning',
    stimulus: '我不喝水',
    options: ['I drink water', 'I don\'t drink water', 'You drink water', 'I drink tea'],
    answer: 1,
    explanation: 'I don\'t drink water',
    hints: ['Look for 不', 'Negation marker'],
  };

  const priorFailures = [
    {id: 'e1', sessionId: 's1', itemId: 'other', familyId: 'fam-1', targetId: 't1', modality: 'written', mode: 'practice', outcome: 'incorrect', firstAttempt: true, hintLevel: 0},
    {id: 'e2', sessionId: 's1', itemId: 'other-2', familyId: 'fam-1', targetId: 't1', modality: 'written', mode: 'practice', outcome: 'incorrect', firstAttempt: true, hintLevel: 0},
  ];

  const context = {
    totalPracticeSessions: 5,
    totalPracticeItems: 50,
    recentAccuracy: 0.6,
    unfamiliarTargetsRemaining: 10,
    dueReviewCount: 0,
    availableStudyMinutes: null,
  };

  const hintLevel = recommendHintLevel(item, context, priorFailures);
  assert.equal(hintLevel, 2, 'Repeated family failures should escalate to level 2');
});

test('novelty estimation distinguishes familiar from unfamiliar content', () => {
  const item = {
    id: 'sentence-1',
    version: '1',
    family: 'new-family',
    bank: 'practice',
    targetId: 'new-target',
    kind: 'sentence',
    modality: 'written',
    constructionId: 'new-construction',
    prompt: 'What does this mean?',
    stimulus: '我想喝水',
    options: ['I want water', 'I want tea', 'You want water', 'I drink water'],
    answer: 0,
    explanation: 'I want to drink water',
    hints: [],
  };

  const noveltyNew = estimateNovelty(item, [], []);
  assert.ok(noveltyNew.unfamiliarCharacters > 0, 'Unfamiliar item should have positive character novelty');
  assert.equal(noveltyNew.unfamiliarConstructions, 1, 'Unfamiliar construction');

  const noveltyFamiliar = estimateNovelty(item, ['new-family'], ['new-target']);
  assert.equal(noveltyFamiliar.unfamiliarCharacters, 0, 'Familiar family should have zero character novelty');
  assert.equal(noveltyFamiliar.unfamiliarConstructions, 0, 'Familiar construction');
});

test('check eligibility takes priority over other objectives', () => {
  const context = {
    totalPracticeSessions: 10,
    totalPracticeItems: 150,
    recentAccuracy: 0.8,
    unfamiliarTargetsRemaining: 5,
    dueReviewCount: 10,
    availableStudyMinutes: null,
  };

  const objective = selectSessionObjective(context, false, undefined, true);
  assert.equal(objective.type, 'check', 'Check should take priority when eligible');
});

test('early success on short objective stops session', () => {
  const run = {
    id: 'session-1',
    seed: 'test',
    stage: 'practice',
    plan: Array.from({length: 6}, (_, i) => ({itemId: `item-${i}`, itemVersion: '1', options: [0, 1, 2, 3]})),
    cursor: 4,
    events: [
      {id: 'e1', sessionId: 'session-1', itemId: 'item-0', targetId: 't1', modality: 'written', mode: 'practice', outcome: 'correct', firstAttempt: true, hintLevel: 0},
      {id: 'e2', sessionId: 'session-1', itemId: 'item-1', targetId: 't2', modality: 'written', mode: 'practice', outcome: 'correct', firstAttempt: true, hintLevel: 0},
      {id: 'e3', sessionId: 'session-1', itemId: 'item-2', targetId: 't3', modality: 'written', mode: 'practice', outcome: 'correct', firstAttempt: true, hintLevel: 0},
      {id: 'e4', sessionId: 'session-1', itemId: 'item-3', targetId: 't4', modality: 'written', mode: 'practice', outcome: 'correct', firstAttempt: true, hintLevel: 0},
    ],
    probeComplete: false,
    feedback: false,
    hint: 0,
    draft: null,
    early: false,
    guards: 0,
    guardAt: 0,
    schedulerVersion: 'v1',
  };

  const objective = {type: 'first_look', targetItemCount: 4};
  const context = {
    totalPracticeSessions: 1,
    totalPracticeItems: 10,
    recentAccuracy: 1.0,
    unfamiliarTargetsRemaining: 10,
    dueReviewCount: 0,
    availableStudyMinutes: null,
  };

  const decision = evaluateContinuation(run, objective, context);
  assert.equal(decision.continueSession, false);
  assert.equal(decision.reason, 'early_success');
});

test('time limit near expiry stops session', () => {
  const run = {
    id: 'session-1',
    seed: 'test',
    stage: 'practice',
    plan: Array.from({length: 24}, (_, i) => ({itemId: `item-${i}`, itemVersion: '1', options: [0, 1, 2, 3]})),
    cursor: 10,
    events: Array.from({length: 10}, (_, i) => ({
      id: `e${i}`,
      sessionId: 'session-1',
      itemId: `item-${i}`,
      targetId: `t${i}`,
      modality: 'written',
      mode: 'practice',
      outcome: 'correct',
      firstAttempt: true,
      hintLevel: 0,
    })),
    probeComplete: false,
    feedback: false,
    hint: 0,
    draft: null,
    early: false,
    guards: 0,
    guardAt: 0,
    schedulerVersion: 'v1',
  };

  const objective = {type: 'mixed_practice'};
  const context = {
    totalPracticeSessions: 5,
    totalPracticeItems: 50,
    recentAccuracy: 0.8,
    unfamiliarTargetsRemaining: 10,
    dueReviewCount: 3,
    availableStudyMinutes: 8, // 8 minutes, ~10 items at 45s each = 7.5 minutes
  };

  const decision = evaluateContinuation(run, objective, context);
  assert.equal(decision.continueSession, false);
  assert.equal(decision.reason, 'time_limit');
});
