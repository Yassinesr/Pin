#!/usr/bin/env node
import {readFileSync} from 'node:fs';

const draft = JSON.parse(readFileSync('content/practical_expansion_v2_corrected.json', 'utf8'));

console.log('=== CORRECTED DRAFT INTEGRITY VERIFICATION ===\n');

// 1. Check sense IDs exist for all sequence references
console.log('1. SEQUENCE SENSE REFERENCES');
const senseIds = new Set(draft.senses.map(s => s.id));
const unresolvedSequences = [];

draft.frames.forEach(frame => {
  frame.sequence.forEach((senseId, idx) => {
    if (!senseId.startsWith('$') && !senseIds.has(senseId)) {
      unresolvedSequences.push({
        frame: frame.id,
        position: idx,
        senseId,
        sequence: frame.sequence
      });
    }
  });
});

console.log(`Total frames: ${draft.frames.length}`);
console.log(`Total senses: ${draft.senses.length}`);
console.log(`Unresolved sequence references: ${unresolvedSequences.length}`);
if (unresolvedSequences.length > 0) {
  console.log('\nUnresolved:');
  unresolvedSequences.forEach(u => {
    console.log(`  ${u.frame}[${u.position}]: "${u.senseId}"`);
  });
} else {
  console.log('✓ All sequence references resolved');
}

// 2. Check targets populated
console.log('\n2. TARGET ARRAYS');
const emptyTargets = draft.frames.filter(f => !f.targets || f.targets.length === 0);
console.log(`Frames with empty targets: ${emptyTargets.length}`);
if (emptyTargets.length === 0) {
  console.log('✓ All frames have populated targets');
} else {
  emptyTargets.forEach(f => console.log(`  ${f.id}`));
}

// 3. Check slot references
console.log('\n3. SLOT REFERENCES');
let invalidSlots = 0;
draft.frames.forEach(frame => {
  if (!frame.slots) return;

  Object.entries(frame.slots).forEach(([key, value]) => {
    if (typeof value !== 'string') {
      console.log(`  ${frame.id}.${key}: invalid type ${typeof value}`);
      invalidSlots++;
    } else {
      const slotSenses = value.split(',').map(s => s.trim());
      slotSenses.forEach(senseId => {
        if (!senseIds.has(senseId)) {
          console.log(`  ${frame.id}.${key}: unresolved sense "${senseId}"`);
          invalidSlots++;
        }
      });
    }
  });
});
console.log(`Invalid slot references: ${invalidSlots}`);
if (invalidSlots === 0) {
  console.log('✓ All slot references valid');
}

// 4. Check grammar references
console.log('\n4. GRAMMAR REFERENCES');
const grammarIds = new Set(draft.grammar.map(g => g.id));
let unresolvedGrammar = 0;
draft.frames.forEach(frame => {
  if (frame.grammar && !grammarIds.has(frame.grammar)) {
    console.log(`  ${frame.id}: unresolved grammar "${frame.grammar}"`);
    unresolvedGrammar++;
  }
});
console.log(`Unresolved grammar references: ${unresolvedGrammar}`);
if (unresolvedGrammar === 0) {
  console.log('✓ All grammar references valid');
}

// 5. Summary
console.log('\n=== SUMMARY ===');
const allClear = unresolvedSequences.length === 0 &&
                 emptyTargets.length === 0 &&
                 invalidSlots === 0 &&
                 unresolvedGrammar === 0;

if (allClear) {
  console.log('✓ ALL INTEGRITY CHECKS PASSED');
  console.log('\nReady for:');
  console.log('  - Compiler integration');
  console.log('  - Linguistic review');
  console.log('  - Audio transcript generation');
} else {
  console.log('✗ INTEGRITY ISSUES REMAIN');
  process.exit(1);
}
