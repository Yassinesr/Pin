#!/usr/bin/env node
import {readFileSync, writeFileSync} from 'fs';
import {createHash} from 'crypto';

const root = new URL('../', import.meta.url);
const practical = JSON.parse(readFileSync(new URL('content/practical_v2_runtime_source.json', root), 'utf8'));
const bank = JSON.parse(readFileSync(new URL('build/practical-v2/contexts_compiled.json', root), 'utf8'));

// Regenerate review queue with updated hashes
const hash = s => createHash('sha256').update(s).digest('hex');
const queue = [];

// Add senses
for (const s of practical.senses) {
  queue.push({
    entity_type: 'sense',
    entity_id: s.id,
    version: '1',
    sha256: hash(JSON.stringify(s)),
    status: 'pending_review',
    reviewer: '',
    reviewed_at: '',
    reason: '',
    payload: JSON.stringify(s)
  });
}

// Add grammar entries
for (const g of practical.grammar) {
  queue.push({
    entity_type: 'grammar',
    entity_id: g.id,
    version: '1',
    sha256: hash(JSON.stringify(g)),
    status: 'pending_review',
    reviewer: '',
    reviewed_at: '',
    reason: '',
    payload: JSON.stringify(g)
  });
}

// Add contexts
for (const c of bank.contexts) {
  queue.push({
    entity_type: 'context',
    entity_id: c.id,
    version: '1',
    sha256: hash(JSON.stringify(c)),
    status: 'pending_review',
    reviewer: '',
    reviewed_at: '',
    reason: '',
    payload: JSON.stringify(c)
  });
}

writeFileSync(new URL('build/practical-v2/review_queue.json', root), JSON.stringify(queue, null, 2) + '\n', 'utf8');
console.log('Review queue regenerated with', queue.length, 'entities');
console.log('Senses:', practical.senses.length);
console.log('Grammar:', practical.grammar.length);
console.log('Contexts:', bank.contexts.length);
