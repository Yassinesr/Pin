#!/usr/bin/env node

import { readFileSync, readdirSync } from 'fs';
import { join, basename } from 'path';

const CONTENT_DIR = 'C:/Users/hp/Desktop/Pin/content';

function validateContentFile(filePath) {
  const fileName = basename(filePath);
  const errors = [];
  const warnings = [];
  
  let data;
  try {
    const content = readFileSync(filePath, 'utf-8');
    data = JSON.parse(content);
  } catch (err) {
    return {
      file: fileName,
      errors: [`Failed to parse JSON: ${err.message}`],
      warnings: [],
      passed: false,
      stats: { senses: 0, frames: 0, duplicateSenses: 0, duplicateFrames: 0 }
    };
  }

  // Skip if not a content file with frames
  if (!data.frames || !Array.isArray(data.frames)) {
    return null;
  }

  // Build sense ID index
  const senseIds = new Set();
  const duplicateSenseIds = new Set();
  
  if (data.senses && Array.isArray(data.senses)) {
    for (const sense of data.senses) {
      if (!sense.id) {
        errors.push(`Sense missing 'id' field: ${JSON.stringify(sense).substring(0, 50)}`);
        continue;
      }
      if (senseIds.has(sense.id)) {
        duplicateSenseIds.add(sense.id);
        errors.push(`Duplicate sense ID: ${sense.id}`);
      }
      senseIds.add(sense.id);
    }
  }

  // Build frame ID index
  const frameIds = new Set();
  const duplicateFrameIds = new Set();

  // Validate each frame
  for (let i = 0; i < data.frames.length; i++) {
    const frame = data.frames[i];
    const framePrefix = `Frame ${i} (${frame.id || 'NO_ID'})`;

    // Check frame ID
    if (!frame.id) {
      errors.push(`${framePrefix}: Missing 'id' field`);
    } else {
      if (frameIds.has(frame.id)) {
        duplicateFrameIds.add(frame.id);
        errors.push(`${framePrefix}: Duplicate frame ID`);
      }
      frameIds.add(frame.id);
    }

    // Check required metadata
    const requiredFields = ['scene', 'construction', 'sequence', 'translation', 'targets'];
    for (const field of requiredFields) {
      if (!frame[field]) {
        errors.push(`${framePrefix}: Missing required field '${field}'`);
      }
    }

    // Validate sequence references
    if (frame.sequence && Array.isArray(frame.sequence)) {
      for (const item of frame.sequence) {
        if (item.startsWith('$')) {
          // Slot placeholder - will check in slots section
          continue;
        }
        if (!senseIds.has(item)) {
          errors.push(`${framePrefix}: sequence references non-existent sense ID '${item}'`);
        }
      }
    }

    // Validate targets
    if (frame.targets && Array.isArray(frame.targets)) {
      for (const target of frame.targets) {
        if (target.startsWith('$')) {
          // Slot placeholder
          continue;
        }
        if (!senseIds.has(target)) {
          errors.push(`${framePrefix}: targets references non-existent sense ID '${target}'`);
        }
      }
    }

    // Validate slots
    if (frame.slots && typeof frame.slots === 'object') {
      for (const [slotName, slotDef] of Object.entries(frame.slots)) {
        if (!slotDef.values || !Array.isArray(slotDef.values)) {
          errors.push(`${framePrefix}: slot '${slotName}' missing 'values' array`);
          continue;
        }

        for (const value of slotDef.values) {
          if (!value.sense) {
            errors.push(`${framePrefix}: slot '${slotName}' value missing 'sense' field`);
            continue;
          }
          if (!senseIds.has(value.sense)) {
            errors.push(`${framePrefix}: slot '${slotName}' references non-existent sense ID '${value.sense}'`);
          }
        }
      }
    }

    // Check translation structure
    if (frame.translation && typeof frame.translation === 'string') {
      // Count slot placeholders in translation
      const translationSlots = (frame.translation.match(/\{[^}]+\}/g) || []).map(s => s.slice(1, -1));
      const sequenceSlots = (frame.sequence || []).filter(s => s.startsWith('$')).map(s => s.slice(1));
      
      for (const tSlot of translationSlots) {
        if (!sequenceSlots.includes(tSlot)) {
          warnings.push(`${framePrefix}: translation has slot '{${tSlot}}' not in sequence`);
        }
      }
    }
  }

  return {
    file: fileName,
    errors,
    warnings,
    passed: errors.length === 0,
    stats: {
      senses: senseIds.size,
      frames: frameIds.size,
      duplicateSenses: duplicateSenseIds.size,
      duplicateFrames: duplicateFrameIds.size
    }
  };
}

function main() {
  const files = readdirSync(CONTENT_DIR)
    .filter(f => f.endsWith('.json'))
    .map(f => join(CONTENT_DIR, f));

  const results = [];
  
  for (const file of files) {
    const result = validateContentFile(file);
    if (result) {
      results.push(result);
    }
  }

  // Print results
  let allPassed = true;
  
  for (const result of results) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`File: ${result.file}`);
    console.log(`Status: ${result.passed ? 'PASS' : 'FAIL'}`);
    console.log(`Stats: ${result.stats.senses} senses, ${result.stats.frames} frames`);
    
    if (result.errors.length > 0) {
      allPassed = false;
      console.log(`\nErrors (${result.errors.length}):`);
      result.errors.forEach(err => console.log(`  - ${err}`));
    }
    
    if (result.warnings.length > 0) {
      console.log(`\nWarnings (${result.warnings.length}):`);
      result.warnings.forEach(warn => console.log(`  - ${warn}`));
    }
    
    if (result.errors.length === 0 && result.warnings.length === 0) {
      console.log('\n  All checks passed');
    }
  }

  console.log(`\n${'='.repeat(60)}`);
  console.log(`\nSummary: ${results.length} files validated`);
  console.log(`Overall: ${allPassed ? 'PASS' : 'FAIL'}`);
  
  process.exit(allPassed ? 0 : 1);
}

main();
