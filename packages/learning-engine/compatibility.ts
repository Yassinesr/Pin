/**
 * Catalog lineage compatibility validation
 * Ensures safe cross-catalog evidence projection and prevents silent data loss
 */

import type {Event} from './session.js';
import type {Release} from './content.js';

/**
 * Migrate legacy schema-1 snapshot with releaseId to lineage fields
 */
export function migrateLegacySnapshot(snapshot: any, release: Release) {
  if (snapshot.lineageId && snapshot.minLineageVersion !== undefined) {
    return snapshot; // Already migrated
  }

  return {
    ...snapshot,
    lineageId: release.lineageId,
    minLineageVersion: 1,
    releaseId: undefined // Remove legacy field
  };
}

/**
 * Validate snapshot compatibility with release catalog
 * Returns {compatible: boolean, reason?: string}
 */
export function validateCompatibility(snapshot: any, release: Release): {compatible: boolean; reason?: string} {
  // catalogId must match
  if (snapshot.catalogId !== release.id) {
    return {
      compatible: false,
      reason: `Catalog mismatch: snapshot=${snapshot.catalogId}, release=${release.id}`
    };
  }

  // lineageId must match
  if (snapshot.lineageId !== release.lineageId) {
    return {
      compatible: false,
      reason: `Incompatible lineageId: snapshot=${snapshot.lineageId}, release=${release.lineageId}`
    };
  }

  // Reject rollback: release version must be >= snapshot's minimum
  if (release.lineageVersion < snapshot.minLineageVersion) {
    return {
      compatible: false,
      reason: `Rollback rejected: release v${release.lineageVersion} < required v${snapshot.minLineageVersion}`
    };
  }

  // Strictly additive: all historical families must still exist
  if (snapshot.exposures && snapshot.exposures.length > 0 && release.items) {
    const currentFamilies = new Set(release.items.map(item => item.family));
    const missingFamilies = snapshot.exposures.filter((family: string) => !currentFamilies.has(family));

    if (missingFamilies.length > 0) {
      return {
        compatible: false,
        reason: `Non-additive change: missing historical families [${missingFamilies.join(', ')}]`
      };
    }
  }

  return {compatible: true};
}

/**
 * Check if release is compatible with identity profile
 */
export function identityCompatible(release: any): boolean {
  return release.learningPolicy === 'identity-v1';
}

/**
 * Check if release is compatible with contextual profile
 */
export function contextCompatible(release: Release): boolean {
  return release.learningPolicy === 'context-v2' && release.experiencePolicy === 'practical-v2';
}

/**
 * Validate event provenance against catalog item definition
 * Returns true if event metadata matches catalog item (immutable definition)
 */
export function validateProvenance(event: any, item: any): boolean {
  if (!item) return false;

  return (
    event.itemId === item.id &&
    event.itemVersion === item.version &&
    event.familyId === item.family &&
    event.modality === item.modality &&
    event.targetId === item.targetId
  );
}

/**
 * Validate event provenance for experience policy
 * Returns true if event can be used in current release
 * Accepts same-catalog events and cross-catalog events with matching item definitions
 */
export function validateEventProvenance(event: Event, release: Release): boolean {
  // Same catalog - always valid
  if (event.releaseId === release.id) {
    return true;
  }

  // Cross-catalog event - must validate item definition is immutable
  const item = release.items.find(
    q => q.id === event.itemId &&
         q.version === event.itemVersion &&
         q.family === event.familyId &&
         q.modality === event.modality &&
         q.targetId === event.targetId
  );

  return !!item;
}

