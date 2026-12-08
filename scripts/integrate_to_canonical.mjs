#!/usr/bin/env node
/**
 * Integration script: convert practical-v2 content to context_frames_refined schema
 * and run through canonical review pipeline
 */

import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileContexts} from './context_core.mjs';
import {refineBank} from './context_refined.mjs';
import {refinedQueue} from './context_refined_review.mjs';
import {validateReviews} from './context_review.mjs';

const root = new URL('../', import.meta.url);
const practical = JSON.parse(readFileSync(new URL('content/practical_v2_runtime_source.json', root), 'utf8'));

console.log('=== PRACTICAL V2 TO CANONICAL INTEGRATION ===\n');

// Validate source
if (practical.status !== 'draft') throw Error('Draft status required');
if (practical.id !== 'practical-expansion-draft-v2') throw Error('Unexpected source ID');

console.log('Source:');
console.log('  Frames:', practical.frames.length);
console.log('  Senses:', practical.senses.length);
console.log('  Grammar:', practical.grammar.length);

// Compile contexts
const bank = compileContexts(practical);
console.log('\nCompiled bank:');
console.log('  Contexts:', bank.contexts.length);

// Check for linguistic defects
const defects = [];
bank.contexts.forEach(c => {
  // Check 不用谢谢
  if (c.text.includes('不用谢谢') || c.text.includes('不用谢谢')) {
    defects.push({context: c.id, text: c.text, issue: '不用谢谢 - unnatural combination, use 不用了，谢谢'});
  }

  // Check translation placeholders unresolved
  if (c.translation.includes('{') || c.translation.includes('}')) {
    defects.push({context: c.id, translation: c.translation, issue: 'Unresolved placeholder in translation'});
  }

  // Check for unnatural English (missing articles)
  const missingArticlePatterns = [
    /need (apple|banana|orange|water|coffee|tea)/i,
    /want (apple|banana|orange|water|coffee|tea)/i
  ];
  missingArticlePatterns.forEach(pattern => {
    if (pattern.test(c.translation) && !c.translation.includes('a ') && !c.translation.includes('an ')) {
      defects.push({context: c.id, translation: c.translation, issue: 'Missing article'});
    }
  });
});

if (defects.length > 0) {
  console.log('\nLinguistic defects found:', defects.length);
  defects.slice(0, 5).forEach(d => {
    console.log('  ' + d.context + ': ' + d.issue);
  });
  console.log('\nReview the defects and fix in practical_v2_runtime_source.json');
  process.exit(1);
}

// Refine bank (adds intent, diversityGroup, etc.)
const refined = refineBank(practical, bank);
console.log('\nRefined bank:');
console.log('  Contexts:', refined.contexts.length);
console.log('  Dialogues:', refined.dialogues.length);

// Generate review queue
const hash = s => createHash('sha256').update(s).digest('hex');
const queue = refinedQueue(practical, refined, hash);

console.log('\nReview queue:');
console.log('  Total entities:', queue.length);
console.log('  Senses:', practical.senses.length);
console.log('  Grammar:', practical.grammar.length);
console.log('  Contexts:', bank.contexts.length);

// Validate reviews (all pending)
const pendingReviews = queue.map(() => ({key: '', kind: '', id: '', state: 'pending', decision: 'pending'}));
const report = {status: 'review-report-only', rows: pendingReviews, counts: {pending: queue.length, rejected: 0, blocked: 0, review_attested: 0}};

// Output
mkdirSync(new URL('build/practical-v2/', root), {recursive: true});

// Save all outputs
writeFileSync(new URL('build/practical-v2/contexts_compiled.json', root), JSON.stringify(bank, null, 2) + '\n', 'utf8');
writeFileSync(new URL('build/practical-v2/refined_contexts.json', root), JSON.stringify(refined, null, 2) + '\n', 'utf8');
writeFileSync(new URL('build/practical-v2/review_queue.json', root), JSON.stringify(queue, null, 2) + '\n', 'utf8');
writeFileSync(new URL('build/practical-v2/review_report.json', root), JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log('\n✓ All outputs written to build/practical-v2/');
console.log('  contexts_compiled.json');
console.log('  refined_contexts.json');
console.log('  review_queue.json (hash-bound, ready for native review)');
console.log('  review_report.json');

// Summary
console.log('\n=== SUMMARY ===\n');
console.log('Content integrated with canonical review pipeline:');
console.log('  - ' + bank.contexts.length + ' compiled utterances');
console.log('  - ' + refined.coverage.filter(c => c.targetVariants > 0).length + ' active senses');
console.log('  - ' + refined.dialogues.length + ' dialogues (0 - need expansion for meaningful exchanges)');
console.log('  - ' + queue.length + ' entities in review queue');
console.log('\nNext: Native linguistic review required before runtime integration');
