import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {allJourneys,journeyById,EXPERIENCE_JOURNEYS} from '../build/packages/learning-engine/journeys.js';
import {selectExperience} from '../build/packages/learning-engine/experience-policy.js';

test('allJourneys falls back to EXPERIENCE_JOURNEYS for legacy release', () => {
  const legacyRelease = {
    id: 'test-release',
    lineageId: 'test',
    lineageVersion: 1,
    compatibleFrom: 1,
    status: 'draft',
    targets: [],
    items: []
  };

  const journeys = allJourneys(legacyRelease);
  assert.equal(journeys, EXPERIENCE_JOURNEYS);
});

test('allJourneys uses catalog journeys when present', () => {
  const customJourney = {
    id: 'test-journey',
    goal: 'test-goal',
    title: 'Test',
    scene: 'Test scene',
    purpose: 'Test purpose',
    opening: 'test-open',
    support: [],
    stretch: [],
    closing: 'test-close',
    priority: 0,
    readiness: []
  };

  const releaseWithJourneys = {
    id: 'test-release',
    lineageId: 'test',
    lineageVersion: 1,
    compatibleFrom: 1,
    status: 'draft',
    targets: [],
    items: [],
    journeys: [customJourney]
  };

  const journeys = allJourneys(releaseWithJourneys);
  assert.equal(journeys.length, 1);
  assert.equal(journeys[0].id, 'test-journey');
});

test('journeyById searches catalog journeys first', () => {
  const customJourney = {
    id: 'custom-journey',
    goal: 'test',
    title: 'Custom',
    scene: 'Custom scene',
    purpose: 'Custom purpose',
    opening: 'custom-open',
    support: [],
    stretch: [],
    closing: 'custom-close',
    priority: 0,
    readiness: []
  };

  const release = {
    id: 'test-release',
    lineageId: 'test',
    lineageVersion: 1,
    compatibleFrom: 1,
    status: 'draft',
    targets: [],
    items: [],
    journeys: [customJourney]
  };

  const found = journeyById('custom-journey', release);
  assert.ok(found);
  assert.equal(found.id, 'custom-journey');
  assert.equal(found.title, 'Custom');
});

test('selectExperience uses catalog journeys', () => {
  // Create a minimal release with one custom journey
  const customJourney = {
    id: 'test-journey',
    goal: 'test-goal',
    title: 'Test Journey',
    scene: 'Test scene',
    purpose: 'Test purpose',
    opening: 'test-item-open',
    support: [],
    stretch: [],
    closing: 'test-item-close',
    priority: 0,
    readiness: []
  };

  const release = {
    id: 'test-release',
    lineageId: 'test',
    lineageVersion: 1,
    compatibleFrom: 1,
    status: 'draft',
    experiencePolicy: 'practical-v2',
    targets: [{id: 'test-target', isolated: false, pairEligible: false}],
    items: [
      {
        id: 'test-item-open',
        version: '1',
        family: 'test-family',
        bank: 'practice',
        targetId: 'test-target',
        modality: 'written',
        prompt: 'Test',
        stimulus: 'Test stimulus',
        options: ['A', 'B', 'C', 'D'],
        answer: 0,
        explanation: 'Test',
        hints: ['H1', 'H2', 'H3'],
        context: {
          required: ['test-target'],
          characters: ['测'],
          grammar: [],
          group: 'test-group',
          scene: 'test-scene',
          intent: 'test-intent',
          entryOrder: 0
        }
      },
      {
        id: 'test-item-close',
        version: '1',
        family: 'test-family-close',
        bank: 'practice',
        targetId: 'test-target',
        modality: 'written',
        prompt: 'Test',
        stimulus: 'Test stimulus',
        options: ['A', 'B', 'C', 'D'],
        answer: 0,
        explanation: 'Test',
        hints: ['H1', 'H2', 'H3'],
        context: {
          required: ['test-target'],
          characters: ['测'],
          grammar: [],
          group: 'test-group',
          scene: 'test-scene',
          intent: 'test-intent',
          entryOrder: 1
        }
      }
    ],
    journeys: [customJourney]
  };

  const result = selectExperience(release, [], [], [], '2024-01-01T00:00:00Z');

  // Should select the custom journey
  assert.ok(result);
  assert.equal(result.journey.id, 'test-journey');
  assert.equal(result.reason, 'first-discovery');
});
