#!/usr/bin/env node
import {readFileSync} from 'node:fs';

const draft = JSON.parse(readFileSync('content/practical_expansion_draft_v2.json', 'utf8'));

console.log('=== DRAFT INTEGRITY VERIFICATION ===\n');

// 1. Check sense IDs exist for all sequence references
console.log('1. SEQUENCE SENSE REFERENCES');
const senseIds = new Set(draft.senses.map(s => s.id));
const unresolvedSequences = [];

draft.frames.forEach(frame => {
  frame.sequence.forEach((senseId, idx) => {
    if (!senseIds.has(senseId)) {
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
console.log(`Unresolved sequence references: ${unresolvedSequences.length}`);
if (unresolvedSequences.length > 0) {
  console.log('\nUnresolved:');
  unresolvedSequences.forEach(u => {
    console.log(`  ${u.frame}[${u.position}]: "${u.senseId}"`);
  });
}

// 2. Check targets updated after ID reconciliation
console.log('\n2. TARGET CONSISTENCY WITH SEQUENCES');
const targetMismatches = [];

draft.frames.forEach(frame => {
  frame.targets.forEach((target, idx) => {
    const sequenceSense = frame.sequence[idx];
    if (target.sense !== sequenceSense) {
      targetMismatches.push({
        frame: frame.id,
        position: idx,
        sequence: sequenceSense,
        target: target.sense
      });
    }
  });
});

console.log(`Target mismatches: ${targetMismatches.length}`);
if (targetMismatches.length > 0) {
  console.log('\nMismatches:');
  targetMismatches.forEach(m => {
    console.log(`  ${m.frame}[${m.position}]: sequence="${m.sequence}" vs target="${m.target}"`);
  });
}

// 3. Check grammar IDs
console.log('\n3. GRAMMAR REFERENCES');
const grammarIds = new Set(draft.grammar.map(g => g.id));
const unresolvedGrammar = [];

draft.frames.forEach(frame => {
  if (frame.grammar) {
    frame.grammar.forEach(gId => {
      if (!grammarIds.has(gId)) {
        unresolvedGrammar.push({
          frame: frame.id,
          grammarId: gId
        });
      }
    });
  }
});

console.log(`Grammar entries defined: ${grammarIds.size}`);
console.log(`Unresolved grammar references: ${unresolvedGrammar.length}`);
if (unresolvedGrammar.length > 0) {
  console.log('\nUnresolved:');
  unresolvedGrammar.forEach(u => {
    console.log(`  ${u.frame}: "${u.grammarId}"`);
  });
}

// 4. Check slot value references
console.log('\n4. SLOT VALUE REFERENCES');
const unresolvedSlots = [];

draft.frames.forEach(frame => {
  if (frame.slots) {
    Object.entries(frame.slots).forEach(([slotName, values]) => {
      const valueArray = Array.isArray(values) ? values : [values];
      valueArray.forEach(value => {
        if (!senseIds.has(value)) {
          unresolvedSlots.push({
            frame: frame.id,
            slot: slotName,
            value
          });
        }
      });
    });
  }
});

console.log(`Unresolved slot references: ${unresolvedSlots.length}`);
if (unresolvedSlots.length > 0) {
  console.log('\nUnresolved:');
  unresolvedSlots.forEach(u => {
    console.log(`  ${u.frame}.${u.slot}: "${u.value}"`);
  });
}

// 5. Check orphaned senses (removed from senses but referenced elsewhere)
console.log('\n5. ORPHANED FRAME REFERENCES');
const frameIds = new Set(draft.frames.map(f => f.id));
const orphanedAudio = draft.audioRequirements.scriptManifest.filter(a => !frameIds.has(a.frameId));

console.log(`Orphaned audio entries: ${orphanedAudio.length}`);
if (orphanedAudio.length > 0) {
  console.log('\nOrphaned:');
  orphanedAudio.forEach(a => {
    console.log(`  ${a.frameId}: "${a.transcript}"`);
  });
}

// 6. Check draft ID
console.log('\n6. DRAFT METADATA');
console.log(`Draft ID: ${draft.id}`);
console.log(`Expected: practical-expansion-draft-v2`);
console.log(`Match: ${draft.id === 'practical-expansion-draft-v2'}`);

// 7. Audio count consistency
console.log('\n7. AUDIO REQUIREMENTS');
const expandedCount = draft.frames.reduce((sum, f) => {
  if (!f.slots || Object.keys(f.slots).length === 0) return sum + 1;

  const slotSizes = Object.values(f.slots).map(v => v.length);
  return sum + slotSizes.reduce((a, b) => a * b, 1);
}, 0);

console.log(`Declared totalRecordings: ${draft.audioRequirements.totalRecordings}`);
console.log(`Manifest entries: ${draft.audioRequirements.scriptManifest.length}`);
console.log(`Calculated expanded utterances: ${expandedCount}`);
console.log(`Consistency: ${draft.audioRequirements.totalRecordings === draft.audioRequirements.scriptManifest.length}`);

// Summary
console.log('\n=== SUMMARY ===');
const defects = [
  unresolvedSequences.length > 0 && `${unresolvedSequences.length} unresolved sequence references`,
  targetMismatches.length > 0 && `${targetMismatches.length} target mismatches`,
  unresolvedGrammar.length > 0 && `${unresolvedGrammar.length} unresolved grammar IDs`,
  unresolvedSlots.length > 0 && `${unresolvedSlots.length} unresolved slot references`,
  orphanedAudio.length > 0 && `${orphanedAudio.length} orphaned audio entries`,
  draft.id !== 'practical-expansion-draft-v2' && 'incorrect draft ID',
  draft.audioRequirements.totalRecordings !== expandedCount && 'audio count mismatch'
].filter(Boolean);

if (defects.length === 0) {
  console.log('✓ No integrity defects found');
  process.exit(0);
} else {
  console.log(`✗ ${defects.length} defect(s) found:`);
  defects.forEach(d => console.log(`  - ${d}`));
  process.exit(1);
}
