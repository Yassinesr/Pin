#!/usr/bin/env node
/**
 * Expand practical content with high-value everyday scenarios
 *
 * Learner barrier: Limited practical situations prevent applying learned vocabulary
 * Capability unlocked: Handle restaurant menus, give directions, express preferences, discuss time
 * Mechanism: Add frames for common real-world encounters with meaningful variation
 */

import {readFileSync, writeFileSync} from 'node:fs';

const draft = JSON.parse(readFileSync('content/practical_expansion_v2_corrected.json', 'utf8'));

console.log('=== EXPANDING PRACTICAL CONTENT ===\n');

// New senses needed for expansions
const newSenses = [
  { id: 'like', hanzi: '喜欢', pinyin: 'xǐhuan', gloss: 'to like' },
  { id: 'eat', hanzi: '吃', pinyin: 'chī', gloss: 'to eat' },
  { id: 'drink', hanzi: '喝', pinyin: 'hē', gloss: 'to drink' },
  { id: 'very', hanzi: '很', pinyin: 'hěn', gloss: 'very' },
  { id: 'not', hanzi: '不', pinyin: 'bù', gloss: 'not' },
  { id: 'have', hanzi: '有', pinyin: 'yǒu', gloss: 'to have' },
  { id: 'mw-portion', hanzi: '碗', pinyin: 'wǎn', gloss: 'measure word (bowl)' },
  { id: 'rice', hanzi: '米饭', pinyin: 'mǐfàn', gloss: 'rice' },
  { id: 'noodles', hanzi: '面条', pinyin: 'miàntiáo', gloss: 'noodles' },
  { id: 'tea', hanzi: '茶', pinyin: 'chá', gloss: 'tea' },
  { id: 'hot', hanzi: '热', pinyin: 'rè', gloss: 'hot' },
  { id: 'cold', hanzi: '冷', pinyin: 'lěng', gloss: 'cold' },
  { id: 'walk', hanzi: '走', pinyin: 'zǒu', gloss: 'to walk' },
  { id: 'straight', hanzi: '直', pinyin: 'zhí', gloss: 'straight' },
  { id: 'turn', hanzi: '转', pinyin: 'zhuǎn', gloss: 'to turn' },
  { id: 'left', hanzi: '左', pinyin: 'zuǒ', gloss: 'left' },
  { id: 'right', hanzi: '右', pinyin: 'yòu', gloss: 'right' },
  { id: 'near', hanzi: '附近', pinyin: 'fùjìn', gloss: 'nearby' },
  { id: 'far', hanzi: '远', pinyin: 'yuǎn', gloss: 'far' },
  { id: 'o-clock', hanzi: '点', pinyin: 'diǎn', gloss: 'o\'clock' },
  { id: 'half', hanzi: '半', pinyin: 'bàn', gloss: 'half' },
  { id: 'meet', hanzi: '见面', pinyin: 'jiàn miàn', gloss: 'to meet' }
];

// Add new senses
const existingIds = new Set(draft.senses.map(s => s.id));
let sensesAdded = 0;
newSenses.forEach(s => {
  if (!existingIds.has(s.id)) {
    draft.senses.push(s);
    existingIds.add(s.id);
    sensesAdded++;
  }
});
console.log(`Added ${sensesAdded} new senses`);

// New frames - focus on highest-utility gaps
const newFrames = [
  // Food preferences
  {
    id: 'preference-like-food',
    scene: 'conversation',
    construction: 'preference',
    sequence: ['i', 'like', 'eat', '$food'],
    translation: 'I like to eat {food}.',
    targets: [
      { position: 0, sense: 'i', slot: null },
      { position: 1, sense: 'like', slot: null },
      { position: 2, sense: 'eat', slot: null },
      { position: 3, sense: '$food', slot: 'food' }
    ],
    slots: {
      food: 'rice,noodles,dish'
    },
    end: '。',
    intent: 'express-preference',
    practicalCapability: 'preferences',
    diversityGroup: 'food-preferences',
    contentType: 'practice',
    difficulty: 'beginner',
    grammar: 'preference,verb-object'
  },
  // Beverage temperature preference
  {
    id: 'preference-hot-drink',
    scene: 'cafe',
    construction: 'preference-attribute',
    sequence: ['i', 'want', 'hot', '$beverage'],
    translation: 'I want hot {beverage}.',
    targets: [
      { position: 0, sense: 'i', slot: null },
      { position: 1, sense: 'want', slot: null },
      { position: 2, sense: 'hot', slot: null },
      { position: 3, sense: '$beverage', slot: 'beverage' }
    ],
    slots: {
      beverage: 'tea,water,milk'
    },
    end: '。',
    intent: 'request-with-attribute',
    practicalCapability: 'ordering',
    diversityGroup: 'beverage-temperature',
    contentType: 'practice',
    difficulty: 'beginner',
    grammar: 'attribute,request'
  },
  // Simple directions - go straight
  {
    id: 'direction-go-straight',
    scene: 'street',
    construction: 'imperative-direction',
    sequence: ['straight', 'walk'],
    translation: 'Go straight.',
    targets: [
      { position: 0, sense: 'straight', slot: null },
      { position: 1, sense: 'walk', slot: null }
    ],
    slots: {},
    end: '。',
    intent: 'give-direction',
    practicalCapability: 'navigation',
    diversityGroup: 'simple-directions',
    contentType: 'practice',
    difficulty: 'beginner',
    grammar: 'imperative,direction'
  },
  // Turn direction
  {
    id: 'direction-turn',
    scene: 'street',
    construction: 'turn-direction',
    sequence: ['turn', '$direction'],
    translation: 'Turn {direction}.',
    targets: [
      { position: 0, sense: 'turn', slot: null },
      { position: 1, sense: '$direction', slot: 'direction' }
    ],
    slots: {
      direction: 'left,right'
    },
    end: '。',
    intent: 'give-direction',
    practicalCapability: 'navigation',
    diversityGroup: 'turn-directions',
    contentType: 'practice',
    difficulty: 'beginner',
    grammar: 'imperative,direction'
  },
  // Distance question
  {
    id: 'ask-distance',
    scene: 'street',
    construction: 'distance-question',
    sequence: ['$destination', 'far', 'ma'],
    translation: 'Is {destination} far?',
    targets: [
      { position: 0, sense: '$destination', slot: 'destination' },
      { position: 1, sense: 'far', slot: null },
      { position: 2, sense: 'ma', slot: null }
    ],
    slots: {
      destination: 'subway,library,market'
    },
    end: '？',
    intent: 'ask-distance',
    practicalCapability: 'navigation',
    diversityGroup: 'distance-questions',
    contentType: 'practice',
    difficulty: 'beginner',
    grammar: 'question,attribute'
  },
  // Simple time expression
  {
    id: 'time-meeting',
    scene: 'planning',
    construction: 'time-arrangement',
    sequence: ['$time-of-day', 'meet'],
    translation: 'Meet in the {time}.',
    targets: [
      { position: 0, sense: '$time-of-day', slot: 'time-of-day' },
      { position: 1, sense: 'meet', slot: null }
    ],
    slots: {
      'time-of-day': 'morning-time,afternoon,evening-time'
    },
    end: '。',
    intent: 'arrange-time',
    practicalCapability: 'scheduling',
    diversityGroup: 'meeting-times',
    contentType: 'practice',
    difficulty: 'beginner',
    grammar: 'time,activity'
  },
  // Negation - don't like
  {
    id: 'preference-dislike',
    scene: 'conversation',
    construction: 'negation-preference',
    sequence: ['i', 'not', 'like', '$food'],
    translation: 'I don\'t like {food}.',
    targets: [
      { position: 0, sense: 'i', slot: null },
      { position: 1, sense: 'not', slot: null },
      { position: 2, sense: 'like', slot: null },
      { position: 3, sense: '$food', slot: 'food' }
    ],
    slots: {
      food: 'spicy,cold'
    },
    end: '。',
    intent: 'express-dislike',
    practicalCapability: 'preferences',
    diversityGroup: 'food-dislikes',
    contentType: 'practice',
    difficulty: 'beginner',
    grammar: 'negation,preference'
  }
];

// Add new frames
console.log(`\nAdding ${newFrames.length} new frames:`);
newFrames.forEach(f => {
  draft.frames.push(f);
  console.log(`  + ${f.id} (${f.practicalCapability})`);
});

// Add any new grammar patterns
const newGrammar = [
  { id: 'preference', pattern: 'preference expression', description: 'expressing likes and preferences', status: 'draft' },
  { id: 'verb-object', pattern: 'verb + object', description: 'verb-object construction', status: 'draft' },
  { id: 'attribute', pattern: 'adjective attribute', description: 'attributive adjectives', status: 'draft' },
  { id: 'imperative', pattern: 'imperative form', description: 'commands and instructions', status: 'draft' },
  { id: 'direction', pattern: 'directional expression', description: 'giving directions', status: 'draft' },
  { id: 'negation', pattern: 'negation', description: 'negative constructions', status: 'draft' },
  { id: 'activity', pattern: 'activity expression', description: 'describing activities', status: 'draft' },
  { id: 'attribute,request', pattern: 'attribute + request', description: 'requests with attributes', status: 'draft' },
  { id: 'imperative,direction', pattern: 'imperative direction', description: 'directional commands', status: 'draft' },
  { id: 'negation,preference', pattern: 'negated preference', description: 'expressing dislikes', status: 'draft' },
  { id: 'time,activity', pattern: 'time + activity', description: 'time-based activities', status: 'draft' }
];

const existingGrammar = new Set(draft.grammar.map(g => g.id));
let grammarAdded = 0;
newGrammar.forEach(g => {
  if (!existingGrammar.has(g.id)) {
    draft.grammar.push(g);
    existingGrammar.add(g.id);
    grammarAdded++;
  }
});
console.log(`\nAdded ${grammarAdded} new grammar patterns`);

// Update stats
const expandedUtterances = draft.frames.reduce((sum, f) => {
  if (!f.slots || Object.keys(f.slots).length === 0) return sum + 1;
  const slotCombos = Object.values(f.slots).reduce((prod, slotVal) => {
    return prod * (typeof slotVal === 'string' ? slotVal.split(',').length : 1);
  }, 1);
  return sum + slotCombos;
}, 0);

draft.stats = {
  frames: draft.frames.length,
  senses: draft.senses.length,
  grammar: draft.grammar.length,
  expandedUtterances
};

draft.version = 'practical-v2-expanded';
draft.expansionDate = new Date().toISOString().split('T')[0];

// Write expanded file
const outputPath = 'content/practical_expansion_v2_expanded.json';
writeFileSync(outputPath, JSON.stringify(draft, null, 2) + '\n', 'utf8');

console.log(`\n✓ Expanded content written to: ${outputPath}`);
console.log(`\nFinal stats:`);
console.log(`  Frames: ${draft.stats.frames}`);
console.log(`  Senses: ${draft.stats.senses}`);
console.log(`  Grammar: ${draft.stats.grammar}`);
console.log(`  Expanded utterances: ${draft.stats.expandedUtterances}`);

console.log(`\nCapability coverage:`);
const capabilities = {};
draft.frames.forEach(f => {
  const cap = f.practicalCapability;
  capabilities[cap] = (capabilities[cap] || 0) + 1;
});
Object.entries(capabilities).sort((a, b) => b[1] - a[1]).forEach(([cap, count]) => {
  console.log(`  ${cap}: ${count} frames`);
});
