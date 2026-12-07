#!/usr/bin/env node
/**
 * Generate audio recording requirements from expanded practical content
 *
 * Learner barrier: Written content alone doesn't develop listening comprehension
 * Capability unlocked: Audio specifications for owner-managed recording
 * Mechanism: Extract utterances with slot expansion, assign voice roles, create manifest
 */

import {readFileSync, writeFileSync} from 'node:fs';

const draft = JSON.parse(readFileSync('content/practical_expansion_v2_expanded.json', 'utf8'));

console.log('=== GENERATING AUDIO REQUIREMENTS ===\n');

// Build sense lookup
const senseMap = new Map(draft.senses.map(s => [s.id, s]));

// Generate utterances from frames with slot expansion
const audioRequirements = [];
let recordingId = 1;

draft.frames.forEach(frame => {
  const slotKeys = frame.slots ? Object.keys(frame.slots) : [];

  if (slotKeys.length === 0) {
    // No slots - single utterance
    const hanzi = frame.sequence.map(senseId => senseMap.get(senseId)?.hanzi || '?').join('') + frame.end;
    const pinyin = frame.sequence.map(senseId => senseMap.get(senseId)?.pinyin || '?').join(' ');

    audioRequirements.push({
      id: `practical-v2-${String(recordingId++).padStart(3, '0')}`,
      frameId: frame.id,
      slotValues: {},
      transcript: hanzi,
      pinyin: pinyin,
      translation: frame.translation,
      voice: 'A', // Practice voice A
      scene: frame.scene,
      status: 'pending_recording'
    });
  } else {
    // Expand slots
    const slotExpansions = {};
    slotKeys.forEach(key => {
      const slotValue = frame.slots[key];
      slotExpansions[key] = typeof slotValue === 'string' ? slotValue.split(',').map(s => s.trim()) : [];
    });

    // Generate combinations
    const combinations = [];
    const generate = (index, current) => {
      if (index === slotKeys.length) {
        combinations.push({...current});
        return;
      }
      const key = slotKeys[index];
      slotExpansions[key].forEach(senseId => {
        generate(index + 1, {...current, [key]: senseId});
      });
    };
    generate(0, {});

    // Create audio requirement for each combination
    combinations.forEach(combo => {
      const sequence = frame.sequence.map(senseId => {
        if (senseId.startsWith('$')) {
          const slotKey = senseId.substring(1);
          return combo[slotKey];
        }
        return senseId;
      });

      const hanzi = sequence.map(senseId => senseMap.get(senseId)?.hanzi || '?').join('') + frame.end;
      const pinyin = sequence.map(senseId => senseMap.get(senseId)?.pinyin || '?').join(' ');
      const translation = frame.translation.replace(/\{(\w+)\}/g, (_, key) => {
        const slotSenseId = combo[key];
        return senseMap.get(slotSenseId)?.gloss || key;
      });

      audioRequirements.push({
        id: `practical-v2-${String(recordingId++).padStart(3, '0')}`,
        frameId: frame.id,
        slotValues: combo,
        transcript: hanzi,
        pinyin: pinyin,
        translation: translation,
        voice: 'A', // All practice voice A for consistency
        scene: frame.scene,
        status: 'pending_recording'
      });
    });
  }
});

console.log(`Generated ${audioRequirements.length} audio requirements\n`);

// Group by scene
const byScene = {};
audioRequirements.forEach(req => {
  const scene = req.scene || 'general';
  if (!byScene[scene]) byScene[scene] = [];
  byScene[scene].push(req);
});

console.log('By scene:');
Object.entries(byScene).sort((a, b) => b[1].length - a[1].length).forEach(([scene, reqs]) => {
  console.log(`  ${scene}: ${reqs.length} recordings`);
});

// Write manifest
const manifest = {
  version: 'practical-v2-audio-requirements',
  generatedDate: new Date().toISOString().split('T')[0],
  sourceContent: 'practical_expansion_v2_expanded.json',
  totalRecordings: audioRequirements.length,
  voiceRoles: {
    A: 'Practice voice (conversational, clear)',
    B: 'Reserved for dialogues',
    C: 'Reserved for assessment probes'
  },
  recordings: audioRequirements,
  notes: [
    'All recordings await owner-managed voice generation',
    'No live TTS in runtime - recordings must be pre-generated and reviewed',
    'Transcripts match compiled content exactly to prevent drift',
    'Voice A used consistently for practice content',
    'Asset placeholders required for integration testing'
  ]
};

const manifestPath = 'content/practical_v2_audio_manifest.json';
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

console.log(`\n✓ Audio manifest written to: ${manifestPath}`);
console.log(`\nReady for owner review and recording`);
