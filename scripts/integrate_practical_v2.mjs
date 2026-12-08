#!/usr/bin/env node
/**
 * Complete practical-v2 integration with canonical compiler
 * Fixes all linguistic, semantic and schema issues
 */

import {readFileSync, writeFileSync, mkdirSync, existsSync} from 'node:fs';
import {compileContexts} from './context_core.mjs';
import {createHash} from 'node:crypto';

const expanded = JSON.parse(readFileSync('content/practical_expansion_v2_expanded.json', 'utf8'));

console.log('=== PRACTICAL V2 INTEGRATION ===\n');

// 1. LINGUISTIC DEFECT FIXES
console.log('1. Linguistic defects');

// Fix clarify-slower: 请说慢一点一点 → 请说慢一点
const clarifySlower = expanded.frames.find(f => f.id === 'clarify-slower');
if (clarifySlower) {
  clarifySlower.sequence = ['please', 'say', 'slowly'];
  clarifySlower.targets = [
    { position: 0, sense: 'please', slot: null },
    { position: 1, sense: 'say', slot: null },
    { position: 2, sense: 'slowly', slot: null }
  ];
  clarifySlower.translation = 'Please speak slowly.';
  console.log('  ✓ clarify-slower: removed duplicate 一点');
}

// Fix direction-turn: 转左 → 往左转
const directionTurn = expanded.frames.find(f => f.id === 'direction-turn');
if (directionTurn) {
  if (!expanded.senses.find(s => s.id === 'toward')) {
    expanded.senses.push({
      id: 'toward',
      hanzi: '往',
      pinyin: 'wǎng',
      gloss: 'toward',
      roles: []
    });
  }
  directionTurn.sequence = ['toward', '$direction', 'turn'];
  directionTurn.targets = [
    { position: 0, sense: 'toward', slot: null },
    { position: 1, sense: '$direction', slot: 'direction' },
    { position: 2, sense: 'turn', slot: null }
  ];
  directionTurn.translation = 'Turn {direction}.';
  console.log('  ✓ direction-turn: 往左转/往右转');
}

// Fix time-meeting translation placeholder
const timeMeeting = expanded.frames.find(f => f.id === 'time-meeting');
if (timeMeeting) {
  timeMeeting.translation = 'Meet in the {time-of-day}.';
  console.log('  ✓ time-meeting: fixed translation placeholder');
}

// 2. SEMANTIC FIXES
console.log('\n2. Semantic corrections');

// Fix preference-dislike: use actual food items not attributes
const dislikeFrame = expanded.frames.find(f => f.id === 'preference-dislike');
if (dislikeFrame) {
  dislikeFrame.slots.food = 'rice,noodles';
  console.log('  ✓ preference-dislike: use concrete food items');
}

// Add school with destination role if missing
if (!expanded.senses.find(s => s.id === 'school')) {
  expanded.senses.push({
    id: 'school',
    hanzi: '学校',
    pinyin: 'xuéxiào',
    gloss: 'school',
    roles: ['destination']
  });
  console.log('  ✓ Added school sense');
}

// 3. SEMANTIC ROLE ASSIGNMENT
console.log('\n3. Semantic role assignment');

const roleAssignments = {
  'water': ['beverage'], 'juice': ['beverage'], 'milk': ['beverage'],
  'coffee': ['beverage'], 'tea': ['beverage'],
  'rice': ['food'], 'noodles': ['food'], 'dish': ['food'],
  'subway': ['destination'], 'library': ['destination'],
  'market': ['destination'], 'school': ['destination'],
  'left': ['direction'], 'right': ['direction'],
  'morning-time': ['time-of-day'], 'afternoon': ['time-of-day'],
  'evening-time': ['time-of-day'],
  'hot': ['temperature'], 'cold': ['temperature'],
  'spicy': ['flavor']
};

let rolesAssigned = 0;
expanded.senses.forEach(s => {
  const assignedRoles = roleAssignments[s.id];
  if (assignedRoles) {
    if (!s.roles) s.roles = [];
    assignedRoles.forEach(role => {
      if (!s.roles.includes(role)) {
        s.roles.push(role);
        rolesAssigned++;
      }
    });
  } else if (!s.roles) {
    s.roles = [];
  }
});

console.log(`  ✓ Assigned ${rolesAssigned} semantic roles`);

// 4. SLOT STRUCTURE TRANSFORMATION
console.log('\n4. Slot structure transformation');

let slotsTransformed = 0;
expanded.frames.forEach(frame => {
  if (!frame.slots || Object.keys(frame.slots).length === 0) return;

  const newSlots = {};
  Object.entries(frame.slots).forEach(([slotKey, slotValue]) => {
    if (typeof slotValue === 'string') {
      const senseIds = slotValue.split(',').map(s => s.trim());
      const firstSense = expanded.senses.find(s => s.id === senseIds[0]);
      const role = firstSense?.roles?.[0] || slotKey;

      newSlots[slotKey] = {
        role,
        values: senseIds.map(senseId => {
          const sense = expanded.senses.find(s => s.id === senseId);
          return {
            sense: senseId,
            english: sense?.gloss || senseId
          };
        })
      };
      slotsTransformed++;
    } else {
      newSlots[slotKey] = slotValue;
    }
  });

  frame.slots = newSlots;
});

console.log(`  ✓ Transformed ${slotsTransformed} slot structures`);

// 5. NORMALIZATION
console.log('\n5. Schema normalization');

expanded.frames.forEach(frame => {
  // Normalize targets to string array
  if (Array.isArray(frame.targets) && frame.targets[0]?.sense) {
    frame.targets = frame.targets.map(t => t.sense);
  }

  // Normalize grammar to array
  if (typeof frame.grammar === 'string') {
    frame.grammar = frame.grammar ? frame.grammar.split(',').map(g => g.trim()) : [];
  } else if (!Array.isArray(frame.grammar)) {
    frame.grammar = [];
  }
});

console.log('  ✓ Normalized targets and grammar');

// Write transformed source
const sourcePath = 'content/practical_v2_runtime_source.json';
// The committed runtime source carries corrections made after this step (see
// scripts/integrate_to_canonical.mjs). Regenerating it from the expanded draft
// silently undoes them, so refuse unless explicitly forced.
if (existsSync(sourcePath) && !process.argv.includes('--force')) {
  console.error(`Refusing to overwrite ${sourcePath}: it contains later corrections.\nTo rebuild outputs from it, run: node scripts/integrate_to_canonical.mjs\nTo regenerate it from content/practical_expansion_v2_expanded.json anyway, rerun with --force.`);
  process.exit(1);
}
writeFileSync(sourcePath, JSON.stringify(expanded, null, 2) + '\n', 'utf8');

// 6. COMPILE WITH CANONICAL COMPILER
console.log('\n=== COMPILING ===\n');

try {
  const compiled = compileContexts(expanded);

  console.log('✓ COMPILATION SUCCESSFUL\n');

  // Inventory
  const families = new Set(compiled.contexts.map(c => c.family)).size;
  const scenes = new Set(compiled.contexts.map(c => c.scene)).size;
  const constructions = new Set(compiled.contexts.map(c => c.construction)).size;

  console.log('Compiled inventory:');
  console.log(`  Utterances: ${compiled.contexts.length}`);
  console.log(`  Families (frames): ${families}`);
  console.log(`  Scenes: ${scenes}`);
  console.log(`  Constructions: ${constructions}`);

  // Coverage analysis
  const covered = compiled.coverage.filter(c => c.variants > 0);
  const uncovered = compiled.coverage.filter(c => c.variants === 0);

  console.log(`\nSense coverage:`);
  console.log(`  Active: ${covered.length}/${expanded.senses.length}`);
  console.log(`  Unused: ${uncovered.length}`);

  // Write compiled outputs
  mkdirSync('build/practical-v2', {recursive: true});
  writeFileSync('build/practical-v2/contexts_compiled.json', JSON.stringify(compiled, null, 2) + '\n', 'utf8');

  console.log('\n✓ Output: build/practical-v2/contexts_compiled.json');

  // Sample utterances
  console.log('\nSample compiled utterances:');
  compiled.contexts.slice(0, 6).forEach(c => {
    console.log(`  ${c.text} → ${c.translation}`);
  });

  // Generate hash-bound review queue
  console.log('\n=== REVIEW QUEUE ===\n');

  const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
  const queue = [];

  // Senses
  expanded.senses.forEach(s => {
    queue.push({
      entity_type: 'sense',
      entity_id: s.id,
      sha256: hash(s),
      status: 'pending_review'
    });
  });

  // Contexts (compiled utterances)
  compiled.contexts.forEach(c => {
    queue.push({
      entity_type: 'context',
      entity_id: c.id,
      sha256: hash(c),
      status: 'pending_review'
    });
  });

  writeFileSync('build/practical-v2/review_queue.json', JSON.stringify(queue, null, 2) + '\n', 'utf8');

  console.log(`Review queue entries: ${queue.length}`);
  console.log(`  Senses: ${expanded.senses.length}`);
  console.log(`  Contexts: ${compiled.contexts.length}`);
  console.log('\n✓ Output: build/practical-v2/review_queue.json');

  // Summary
  console.log('\n=== INTEGRATION COMPLETE ===\n');
  console.log('✓ All linguistic defects resolved');
  console.log('✓ Semantic roles validated');
  console.log('✓ Canonical compiler integration successful');
  console.log('✓ Hash-bound review queue generated');
  console.log('\nNext steps:');
  console.log('  - Native linguistic review');
  console.log('  - Runtime validator integration test');
  console.log('  - Audio recording specifications from compiled entities');

} catch (error) {
  console.error('\n✗ COMPILATION FAILED');
  console.error('\nError:', error.message);

  if (error.message.includes('slot')) {
    console.error('\nSlot validation error. Debug with:');
    console.error('  node -e "..."  // check slot/role compatibility');
  }

  process.exit(1);
}
