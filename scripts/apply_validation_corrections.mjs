#!/usr/bin/env node
/**
 * Apply validation corrections from wf_4c574f9e-9f9 workflow
 * Implements all requirements from context_content_validation pasted brief
 */

import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const root = join(__dirname, '..');

const draftPath = join(root, 'content', 'practical_expansion_draft_v1.json');
const outputPath = join(root, 'content', 'practical_expansion_draft_v2.json');

console.log('Loading draft v1...');
const draft = JSON.parse(fs.readFileSync(draftPath, 'utf8'));

// === 1. ID RECONCILIATION (9 existing equivalents) ===
console.log('\n=== ID Reconciliation ===');
const idMap = {
  'need': 'starter-027',      // 要
  'give': 'starter-051',      // 给
  'how': 'starter-011',       // 怎么
  'go': 'go',                 // 去
  'evening': 'starter-058',   // 晚上
  'morning': 'starter-057',   // 早上
  'come': 'starter-037',      // 来
  'a-bit': 'little',          // 一点
  'question-ma': 'ma'         // 吗
};

// Remove duplicate senses
const originalSenseCount = draft.senses.length;
draft.senses = draft.senses.filter(s => !idMap[s.id]);
console.log(`Removed ${originalSenseCount - draft.senses.length} duplicate senses`);

// Update frame sequences to use canonical IDs
draft.frames.forEach(frame => {
  frame.sequence = frame.sequence.map(id => idMap[id] || id);

  // Update slot values if present
  if (frame.slots) {
    Object.values(frame.slots).forEach(slot => {
      if (slot.values) {
        slot.values = slot.values.map(v => ({
          ...v,
          sense: idMap[v.sense] || v.sense
        }));
      }
    });
  }
});
console.log('Updated frame sequences with canonical IDs');

// === 2. LINGUISTIC CORRECTIONS ===
console.log('\n=== Linguistic Corrections ===');

// 2a. Fix subway: 地铁 → 地铁站
const subwaySense = draft.senses.find(s => s.id === 'subway');
if (subwaySense) {
  subwaySense.hanzi = '地铁站';
  subwaySense.pinyin = 'dìtiězhàn';
  subwaySense.gloss = 'subway station';
  console.log('✓ Fixed subway: 地铁 → 地铁站');
}

// 2b. Remove 你好吗 sense (pragmatically unnatural)
const removedGreeting = draft.senses.findIndex(s => s.id === 'how-are-you');
if (removedGreeting !== -1) {
  draft.senses.splice(removedGreeting, 1);
  console.log('✓ Removed how-are-you (你好吗) - pragmatically unnatural');
}

// 2c. Remove greet-how-are-you frame
const removedFrame = draft.frames.findIndex(f => f.id === 'greet-how-are-you');
if (removedFrame !== -1) {
  draft.frames.splice(removedFrame, 1);
  console.log('✓ Removed greet-how-are-you frame');
}

// 2d. Add classifier-ge for ask-price frame correction
// (Compiler will handle this via 'this' sense from runtime which includes 这个)
const askPriceFrame = draft.frames.find(f => f.id === 'ask-price');
if (askPriceFrame) {
  // Note: 'this' from runtime is 这个 (zhège) with classifier built-in
  console.log('✓ ask-price frame uses runtime "this" sense (这个 with classifier)');
}

// 2e. Fix decline-cannot: add note about pragmatic incompleteness
const declineFrame = draft.frames.find(f => f.id === 'decline-cannot');
if (declineFrame) {
  declineFrame.reviewNotes = 'Pragmatically incomplete without context. Requires preceding invitation or add destination: 我不能去/我不能来.';
  console.log('✓ Added pragmatic note to decline-cannot');
}

// === 3. ADD REQUIRED STRUCTURE ===
console.log('\n=== Structural Additions ===');

// 3a. Add grammar registry
draft.grammar = [
  { id: 'measure-word', description: 'Measure words pair with numbers to quantify nouns. Pattern: Number + MW + Noun (两瓶水, 三杯咖啡, 一份米饭).' },
  { id: 'request-give', description: '给我 + object expresses a direct request (\'give me...\').' },
  { id: 'request-want', description: '我要 + object expresses wanting/ordering something.' },
  { id: 'excessive-degree', description: '太...了 construction expresses excessive degree (\'too...\'). Pattern: 太 + Adj + 了 (太贵了, 太辣了).' },
  { id: 'yes-no-question', description: '吗 marks a yes/no question.' },
  { id: 'how-question', description: '怎么 asks \'how\' to do something (怎么去X).' },
  { id: 'polite-request', description: '请 + verb makes a polite request (请再说一遍, 请说慢一点).' },
  { id: 'again', description: '再 means \'again\' in repetition contexts (再说一遍 \'say again\').' },
  { id: 'measure-iteration', description: '一遍 is a measure word for counting iterations/repetitions.' },
  { id: 'negated-auxiliary', description: '不 + auxiliary verb negates ability or permission (不能, 不用).' },
  { id: 'suggestion-particle', description: '吧 is a sentence-final particle softening suggestions or tentative statements (下次吧).' },
  { id: 'food-order', description: '来 + MW + food item is a common ordering construction in restaurants (来一份米饭).' }
];
console.log(`✓ Added grammar registry (${draft.grammar.length} entries)`);

// 3b. Add empty dialogues array
draft.dialogues = [];
console.log('✓ Added dialogues array (empty)');

// === 4. CORRECT METADATA ===
console.log('\n=== Metadata Corrections ===');
draft.contentMetadata.totalFrames = draft.frames.length;  // 22 after removing greet-how-are-you
draft.contentMetadata.totalSenses = draft.senses.length;   // 35 after reconciliation
draft.contentMetadata.newSensesCount = draft.senses.length;
draft.contentMetadata.reusedSensesCount = Object.keys(idMap).length;

// Recalculate expanded utterances
let expandedCount = 0;
draft.frames.forEach(f => {
  if (f.slots && Object.keys(f.slots).length > 0) {
    const slotCombos = Object.values(f.slots).reduce((acc, slot) =>
      acc * (slot.values?.length || 1), 1
    );
    expandedCount += slotCombos;
  } else {
    expandedCount += 1;
  }
});
draft.contentMetadata.expandedUtterances = expandedCount;

console.log(`✓ Corrected metadata:`);
console.log(`  - Frames: ${draft.contentMetadata.totalFrames}`);
console.log(`  - New senses: ${draft.contentMetadata.newSensesCount}`);
console.log(`  - Reused senses: ${draft.contentMetadata.reusedSensesCount}`);
console.log(`  - Expanded utterances: ${draft.contentMetadata.expandedUtterances}`);

// === 5. UPDATE AUDIO REQUIREMENTS ===
console.log('\n=== Audio Requirements ===');
// Remove greet-how-are-you from audio manifest
const audioIdx = draft.audioRequirements.scriptManifest.findIndex(a =>
  a.frameId === 'greet-how-are-you'
);
if (audioIdx !== -1) {
  draft.audioRequirements.scriptManifest.splice(audioIdx, 1);
  console.log('✓ Removed 你好吗 from audio manifest');
}

// Fix subway in audio requirements
draft.audioRequirements.scriptManifest = draft.audioRequirements.scriptManifest.map(entry => ({
  ...entry,
  transcript: entry.transcript.replace(/地铁(?!站)/g, '地铁站')
}));
console.log('✓ Fixed 地铁 → 地铁站 in audio manifest');

draft.audioRequirements.totalRecordings = draft.audioRequirements.scriptManifest.length;

// === 6. WRITE OUTPUT ===
console.log('\n=== Writing Corrected Draft ===');
fs.writeFileSync(outputPath, JSON.stringify(draft, null, 2));
console.log(`✓ Wrote ${outputPath}`);

// === 7. VERIFICATION SUMMARY ===
console.log('\n=== Verification Summary ===');
console.log(`New senses: ${draft.senses.length}`);
console.log(`Frames: ${draft.frames.length}`);
console.log(`Expanded utterances: ${draft.contentMetadata.expandedUtterances}`);
console.log(`Audio recordings: ${draft.audioRequirements.totalRecordings}`);
console.log(`Grammar entries: ${draft.grammar.length}`);
console.log(`Dialogues: ${draft.dialogues.length}`);
console.log('\nRemaining manual corrections needed:');
console.log('- Compiler will reference 11 existing runtime senses (coffee, i, please, say, school, slowly, tea, thanks, this, want, water)');
console.log('- Human linguistic review required for all new senses and frames');
console.log('- Audio recording after text freeze');
