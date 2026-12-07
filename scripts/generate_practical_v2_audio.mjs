#!/usr/bin/env node
/**
 * Generate version-bound audio recording specifications from compiled entities
 * Owner-managed recording only, no live TTS
 */

import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

const compiled = JSON.parse(readFileSync('build/practical-v2/contexts_compiled.json', 'utf8'));
const source = JSON.parse(readFileSync('content/practical_v2_runtime_source.json', 'utf8'));

console.log('=== AUDIO RECORDING SPECIFICATIONS ===\n');

const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');

// Generate recording specifications from compiled contexts
const recordings = [];
let recordingId = 1;

compiled.contexts.forEach(context => {
  recordings.push({
    id: `practical-v2-${String(recordingId++).padStart(3, '0')}`,
    entityId: context.id,
    entityType: 'context',
    entitySha256: hash(context),
    transcript: context.text,
    pinyin: context.tokens
      .filter(t => t.sense !== null)
      .map(t => source.senses.find(s => s.id === t.sense)?.pinyin || '')
      .join(' '),
    translation: context.translation,
    voice: 'A',  // Practice voice
    scene: context.scene,
    family: context.family,
    status: 'pending_recording',
    notes: []
  });
});

console.log(`Generated ${recordings.length} recording specifications`);

// Group by scene
const byScene = {};
recordings.forEach(r => {
  const scene = r.scene || 'general';
  if (!byScene[scene]) byScene[scene] = [];
  byScene[scene].push(r);
});

console.log('\nBy scene:');
Object.entries(byScene).sort((a, b) => b[1].length - a[1].length).forEach(([scene, recs]) => {
  console.log(`  ${scene}: ${recs.length} recordings`);
});

// Create manifest
const manifest = {
  id: 'practical-v2-audio-manifest',
  version: 'draft',
  generatedDate: new Date().toISOString().split('T')[0],
  sourceContent: 'practical_v2_runtime_source.json',
  compiledFrom: 'build/practical-v2/contexts_compiled.json',
  totalRecordings: recordings.length,
  voiceRoles: {
    A: 'Practice voice (conversational, clear, natural pace)',
    B: 'Reserved for future dialogue expansions',
    C: 'Reserved for independent assessment probes'
  },
  recordings,
  productionNotes: [
    'All transcripts locked to compiled content entities via SHA256 hashes',
    'Version-bound: changes to entities invalidate recordings',
    'Owner-managed voice generation only - no live TTS in runtime',
    'Development placeholders required for integration testing',
    'Actual audio generation is final task before soft launch'
  ]
};

const manifestPath = 'build/practical-v2/audio_manifest.json';
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

console.log(`\n✓ Audio manifest: ${manifestPath}`);
console.log('\nReady for owner review and recording approval');
