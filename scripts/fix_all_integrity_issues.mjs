#!/usr/bin/env node
/**
 * Complete integrity fix for practical_expansion_draft_v2
 * Properly handles actual slot and grammar structures
 */

import {readFileSync, writeFileSync} from 'node:fs';

const draft = JSON.parse(readFileSync('content/practical_expansion_draft_v2.json', 'utf8'));

console.log('=== COMPLETE INTEGRITY FIX ===\n');

// 1. Fix starter-* references in sequences AND targets
console.log('1. FIXING STARTER REFERENCES');
const starterReplacements = {
  'starter-027': 'want',
  'starter-051': 'give',
  'starter-037': 'come',
  'starter-011': 'how'
};

draft.frames.forEach(frame => {
  // Fix sequences
  frame.sequence = frame.sequence.map(senseId => starterReplacements[senseId] || senseId);

  // Fix targets if they're just strings
  if (Array.isArray(frame.targets) && frame.targets.every(t => typeof t === 'string')) {
    frame.targets = frame.targets.map(senseId => starterReplacements[senseId] || senseId);
  }
});
console.log('  ✓ Replaced starter-* references');

// 2. Add all missing senses
console.log('\n2. ADDING MISSING SENSES');
const missingSenses = [
  { id: 'i', hanzi: '我', pinyin: 'wǒ', gloss: 'I / me' },
  { id: 'this', hanzi: '这', pinyin: 'zhè', gloss: 'this' },
  { id: 'want', hanzi: '想', pinyin: 'xiǎng', gloss: 'to want' },
  { id: 'go', hanzi: '去', pinyin: 'qù', gloss: 'to go' },
  { id: 'give', hanzi: '给', pinyin: 'gěi', gloss: 'to give' },
  { id: 'come', hanzi: '来', pinyin: 'lái', gloss: 'to come / to bring' },
  { id: 'how', hanzi: '怎么', pinyin: 'zěnme', gloss: 'how' },
  { id: 'ma', hanzi: '吗', pinyin: 'ma', gloss: 'question particle' },
  { id: 'little', hanzi: '一点', pinyin: 'yìdiǎn', gloss: 'a little' },
  { id: 'how-are-you', hanzi: '你好吗', pinyin: 'nǐ hǎo ma', gloss: 'how are you' },
  { id: 'please', hanzi: '请', pinyin: 'qǐng', gloss: 'please' },
  { id: 'say', hanzi: '说', pinyin: 'shuō', gloss: 'to say / to speak' },
  { id: 'slowly', hanzi: '慢', pinyin: 'màn', gloss: 'slow / slowly' },
  { id: 'no-need', hanzi: '不用', pinyin: 'búyòng', gloss: 'no need' },
  { id: 'thanks', hanzi: '谢谢', pinyin: 'xièxie', gloss: 'thanks' },
  { id: 'cannot', hanzi: '不能', pinyin: 'bù néng', gloss: 'cannot' },
  { id: 'next-time', hanzi: '下次', pinyin: 'xià cì', gloss: 'next time' },
  { id: 'particle-ba', hanzi: '吧', pinyin: 'ba', gloss: 'suggestion particle' },
  { id: 'no-problem', hanzi: '没问题', pinyin: 'méi wèntí', gloss: 'no problem' },
  { id: 'fine', hanzi: '可以', pinyin: 'kěyǐ', gloss: 'fine / okay' },
  { id: 'correct', hanzi: '对', pinyin: 'duì', gloss: 'correct / right' },
  { id: 'you-polite', hanzi: '您', pinyin: 'nín', gloss: 'you (polite)' },
  { id: 'welcome', hanzi: '不客气', pinyin: 'bú kèqi', gloss: 'you\'re welcome' },
  { id: 'no-matter', hanzi: '没关系', pinyin: 'méi guānxi', gloss: 'no problem / it doesn\'t matter' },
  { id: 'excuse-me', hanzi: '不好意思', pinyin: 'bù hǎoyìsi', gloss: 'excuse me / sorry' },
  { id: 'mw-serving', hanzi: '份', pinyin: 'fèn', gloss: 'measure word (serving)' },
  { id: 'dish', hanzi: '菜', pinyin: 'cài', gloss: 'dish / food' },
  { id: 'spicy', hanzi: '辣', pinyin: 'là', gloss: 'spicy' },
  { id: 'water', hanzi: '水', pinyin: 'shuǐ', gloss: 'water' }
];

const existingIds = new Set(draft.senses.map(s => s.id));
let added = 0;
missingSenses.forEach(s => {
  if (!existingIds.has(s.id)) {
    draft.senses.push(s);
    added++;
  }
});
console.log(`  ✓ Added ${added} missing senses`);

// 3. Normalize slot values to sense ID lists
console.log('\n3. NORMALIZING SLOT VALUES');
draft.frames.forEach(frame => {
  if (!frame.slots) return;

  Object.keys(frame.slots).forEach(key => {
    const slot = frame.slots[key];
    if (typeof slot === 'object' && slot.values) {
      // Extract sense IDs from values array
      frame.slots[key] = slot.values.map(v => v.sense).join(',');
    }
  });
});
console.log('  ✓ Converted slot objects to comma-separated sense IDs');

// 4. Normalize grammar references
console.log('\n4. NORMALIZING GRAMMAR');
const allGrammarIds = new Set();
draft.frames.forEach(frame => {
  if (!frame.grammar) {
    frame.grammar = '';
  } else if (Array.isArray(frame.grammar)) {
    // Convert array to comma-separated string
    const grammarStr = frame.grammar.join(',');
    frame.grammar = grammarStr;
    frame.grammar.split(',').forEach(g => allGrammarIds.add(g.trim()));
  } else if (typeof frame.grammar === 'string') {
    frame.grammar.split(',').forEach(g => g.trim() && allGrammarIds.add(g.trim()));
  }
});

// Ensure all referenced grammar IDs exist in grammar array
const existingGrammar = new Set(draft.grammar.map(g => g.id));
allGrammarIds.forEach(gId => {
  if (gId && !existingGrammar.has(gId)) {
    draft.grammar.push({
      id: gId,
      pattern: gId.replace(/-/g, ' '),
      description: `${gId} construction`,
      status: 'draft'
    });
    console.log(`  Added grammar: ${gId}`);
  }
});

// 5. Convert target arrays to proper format
console.log('\n5. NORMALIZING TARGETS');
draft.frames.forEach(frame => {
  if (Array.isArray(frame.targets) && frame.targets.every(t => typeof t === 'string')) {
    // Convert from string array to object array
    frame.targets = frame.sequence.map((senseId, idx) => ({
      position: idx,
      sense: senseId,
      slot: senseId.startsWith('$') ? senseId.substring(1) : null
    }));
  }
});
console.log(`  ✓ Normalized targets for ${draft.frames.length} frames`);

// 6. Add metadata
draft.version = 'practical-v2-corrected';
draft.correctionDate = new Date().toISOString().split('T')[0];
draft.correctionNotes = 'Fixed starter references, added missing senses, normalized slots/grammar/targets';
draft.stats = {
  frames: draft.frames.length,
  senses: draft.senses.length,
  grammar: draft.grammar.length,
  expandedUtterances: draft.frames.reduce((sum, f) => {
    if (!f.slots || Object.keys(f.slots).length === 0) return sum + 1;
    const slotCombos = Object.values(f.slots).reduce((prod, slotVal) => {
      return prod * (typeof slotVal === 'string' ? slotVal.split(',').length : 1);
    }, 1);
    return sum + slotCombos;
  }, 0)
};

// Write corrected file
const outputPath = 'content/practical_expansion_v2_corrected.json';
writeFileSync(outputPath, JSON.stringify(draft, null, 2) + '\n', 'utf8');

console.log(`\n✓ Corrected file written to: ${outputPath}`);
console.log(`\nFinal stats:`);
console.log(`  Frames: ${draft.stats.frames}`);
console.log(`  Senses: ${draft.stats.senses}`);
console.log(`  Grammar: ${draft.stats.grammar}`);
console.log(`  Expanded utterances: ${draft.stats.expandedUtterances}`);
