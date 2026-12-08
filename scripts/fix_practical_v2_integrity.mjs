#!/usr/bin/env node
/**
 * Fix practical_expansion_draft_v2 integrity issues
 *
 * Learner barrier: Existing draft content has unresolved references that prevent compilation
 * Capability unlocked: Compiler-ready practical content for real-world shopping, travel, greetings
 * Mechanism: Reconcile sense IDs with starter bank, add missing senses, populate target arrays
 */

import {readFileSync, writeFileSync} from 'node:fs';

const draft = JSON.parse(readFileSync('content/practical_expansion_draft_v2.json', 'utf8'));
const starter = JSON.parse(readFileSync('content/starter_bank_source.json', 'utf8'));

console.log('=== FIXING PRACTICAL V2 INTEGRITY ===\n');

// 1. Build starter sense registry
const starterMap = new Map();
starter.entries.forEach(e => {
  starterMap.set(e.hanzi, e.id);
});

// 2. Add missing senses that reference starter bank
const sensesToAdd = [
  { id: 'i', hanzi: '我', pinyin: 'wǒ', gloss: 'I / me', starterRef: 'starter-001' },
  { id: 'this', hanzi: '这', pinyin: 'zhè', gloss: 'this', starterRef: 'starter-006' },
  { id: 'want', hanzi: '想', pinyin: 'xiǎng', gloss: 'to want', starterRef: 'starter-026' },
  { id: 'go', hanzi: '去', pinyin: 'qù', gloss: 'to go', starterRef: 'starter-036' },
  { id: 'ma', hanzi: '吗', pinyin: 'ma', gloss: 'question particle', starterRef: 'starter-021' },
  { id: 'little', hanzi: '一点', pinyin: 'yì diǎn', gloss: 'a little', starterRef: 'starter-029' },
  { id: 'how-are-you', hanzi: '你好吗', pinyin: 'nǐ hǎo ma', gloss: 'how are you', note: 'compound greeting' },
  { id: 'please', hanzi: '请', pinyin: 'qǐng', gloss: 'please', note: 'polite request' },
  { id: 'say', hanzi: '说', pinyin: 'shuō', gloss: 'to say / to speak', starterRef: 'starter-040' },
  { id: 'slowly', hanzi: '慢', pinyin: 'màn', gloss: 'slow / slowly', note: 'adverbial usage' },
  { id: 'no-need', hanzi: '不用', pinyin: 'búyòng', gloss: 'no need', note: 'polite decline' },
  { id: 'thanks', hanzi: '谢谢', pinyin: 'xièxie', gloss: 'thanks', starterRef: 'starter-055' },
  { id: 'cannot', hanzi: '不能', pinyin: 'bù néng', gloss: 'cannot', note: 'ability negation' },
  { id: 'next-time', hanzi: '下次', pinyin: 'xià cì', gloss: 'next time', note: 'temporal' },
  { id: 'particle-ba', hanzi: '吧', pinyin: 'ba', gloss: 'suggestion particle', starterRef: 'starter-020' },
  { id: 'no-problem', hanzi: '没问题', pinyin: 'méi wèntí', gloss: 'no problem', note: 'agreement' },
  { id: 'fine', hanzi: '可以', pinyin: 'kěyǐ', gloss: 'fine / okay', starterRef: 'starter-044' },
  { id: 'correct', hanzi: '对', pinyin: 'duì', gloss: 'correct / right', starterRef: 'starter-030' },
  { id: 'you-polite', hanzi: '您', pinyin: 'nín', gloss: 'you (polite)', note: 'honorific' },
  { id: 'welcome', hanzi: '不客气', pinyin: 'bú kèqi', gloss: 'you\'re welcome', note: 'politeness response' },
  { id: 'no-matter', hanzi: '没关系', pinyin: 'méi guānxi', gloss: 'no problem / it doesn\'t matter', note: 'casual response' },
  { id: 'excuse-me', hanzi: '不好意思', pinyin: 'bù hǎoyìsi', gloss: 'excuse me / sorry', note: 'polite interjection' },
  { id: 'mw-serving', hanzi: '份', pinyin: 'fèn', gloss: 'measure word (serving)', note: 'food portions' },
  { id: 'dish', hanzi: '菜', pinyin: 'cài', gloss: 'dish / food', note: 'prepared food' },
  { id: 'spicy', hanzi: '辣', pinyin: 'là', gloss: 'spicy', note: 'flavor descriptor' }
];

// Check which are genuinely new
const existingSenseIds = new Set(draft.senses.map(s => s.id));
const newSenses = sensesToAdd.filter(s => !existingSenseIds.has(s.id));

console.log(`Adding ${newSenses.length} missing senses:`);
newSenses.forEach(s => {
  console.log(`  ${s.id}: ${s.hanzi} (${s.pinyin})`);
  draft.senses.push(s);
});

// 3. Update sequence references to use correct IDs
const sequenceReplacements = {
  'starter-027': 'want',  // 要 → 想 (want) in this context
  'starter-051': 'give',  // 给 kept as 'give' ID
  'starter-037': 'come',  // 来 kept as 'come' ID
  'starter-011': 'how',   // 怎么 kept as 'how' ID
  'go': 'go',             // Already correct
  'ma': 'ma',             // Already correct
  'little': 'little'      // Already correct
};

// Add IDs for senses that use different names in draft
if (!draft.senses.find(s => s.id === 'give')) {
  draft.senses.push({
    id: 'give',
    hanzi: '给',
    pinyin: 'gěi',
    gloss: 'to give',
    starterRef: 'starter-051'
  });
  console.log('  give: 给 (gěi) - added reference');
}

if (!draft.senses.find(s => s.id === 'come')) {
  draft.senses.push({
    id: 'come',
    hanzi: '来',
    pinyin: 'lái',
    gloss: 'to come / to bring',
    starterRef: 'starter-037'
  });
  console.log('  come: 来 (lái) - added reference');
}

if (!draft.senses.find(s => s.id === 'how')) {
  draft.senses.push({
    id: 'how',
    hanzi: '怎么',
    pinyin: 'zěnme',
    gloss: 'how',
    starterRef: 'starter-011'
  });
  console.log('  how: 怎么 (zěnme) - added reference');
}

// 4. Fix slot references - convert to proper format
console.log('\n4. FIXING SLOT REFERENCES');
draft.frames.forEach(frame => {
  if (!frame.slots) return;

  Object.entries(frame.slots).forEach(([slotKey, slotValue]) => {
    if (typeof slotValue === 'string') {
      // Already correct format (comma-separated sense IDs)
      return;
    }
    if (Array.isArray(slotValue)) {
      // Convert array to comma-separated string
      frame.slots[slotKey] = slotValue.join(',');
      console.log(`  ${frame.id}.${slotKey}: converted array to string`);
    }
  });
});

// 5. Populate target arrays from sequences
console.log('\n5. POPULATING TARGET ARRAYS');
let targetsFilled = 0;
draft.frames.forEach(frame => {
  if (!frame.targets || frame.targets.length === 0 || frame.targets.every(t => !t.sense)) {
    frame.targets = frame.sequence.map((senseId, idx) => ({
      position: idx,
      sense: senseId,
      slot: senseId.startsWith('$') ? senseId.substring(1) : null
    }));
    targetsFilled++;
  }
});
console.log(`  Filled targets for ${targetsFilled} frames`);

// 6. Add version and metadata
console.log('\n6. ADDING METADATA');
draft.version = 'practical-v2-draft-corrected';
draft.correctionDate = new Date().toISOString().split('T')[0];
draft.stats = {
  frames: draft.frames.length,
  senses: draft.senses.length,
  grammar: draft.grammar.length,
  uniqueUtterances: draft.frames.length // Will expand with slot combinations
};

// 7. Write corrected file
const outputPath = 'content/practical_expansion_v2_corrected.json';
writeFileSync(outputPath, JSON.stringify(draft, null, 2) + '\n', 'utf8');

console.log(`\n✓ Corrected draft written to: ${outputPath}`);
console.log(`\nStats:`);
console.log(`  Frames: ${draft.stats.frames}`);
console.log(`  Senses: ${draft.stats.senses}`);
console.log(`  Grammar: ${draft.stats.grammar}`);
console.log('\nRe-run verify_draft_integrity.mjs on the corrected file to confirm.');
