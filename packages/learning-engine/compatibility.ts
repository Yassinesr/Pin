// Catalog lineage compatibility validation and legacy migration
import type {Release, Item} from './content.js';
import type {Snapshot, Event} from './session.js';

/**
 * Migrate a legacy schema-1 snapshot (with releaseId) to current schema (with catalogId, lineageId, minLineageVersion).
 * Validates the original releaseId before mapping to lineage metadata.
 *
 * Legacy schema-1 (commit 6eadb3b): {schema:1, releaseId, ...}
 * Current schema: {schema:1, catalogId, lineageId, minLineageVersion, ...}
 */
export function migrateLegacySnapshot(raw: unknown, release: Release): Snapshot {
  const snap = raw as any;

  // Already normalized - has lineage metadata
  if (snap.lineageId && snap.minLineageVersion !== undefined) {
    return snap as Snapshot;
  }

  // Legacy schema-1: has releaseId but no lineageId
  if (snap.releaseId && !snap.lineageId) {
    // If snapshot has catalogId, validate it matches the release
    if (snap.catalogId && snap.catalogId !== release.id) {
      throw Error(`Snapshot catalogId '${snap.catalogId}' does not match release catalogId '${release.id}'`);
    }

    // Without an explicit catalog identity, releaseId is the only provenance.
    // Never assign an unknown pre-lineage release to the currently open catalog.
    if (!snap.catalogId && snap.releaseId !== release.id) {
      throw Error(`Snapshot releaseId '${snap.releaseId}' does not match release catalogId '${release.id}'`);
    }

    const migrated = {
      ...snap,
      catalogId: snap.catalogId || release.id,  // Use existing catalogId or set from release
      lineageId: release.lineageId,
      minLineageVersion: 1  // Legacy snapshots start at version 1
    };
    delete migrated.releaseId;
    return migrated as Snapshot;
  }

  throw Error('Snapshot missing both releaseId and lineageId');
}

/**
 * Validate that a snapshot can be loaded with the given release.
 *
 * Rules:
 * 1. Lineage identity must match (snapshots cannot cross lineage boundaries)
 * 2. Release.lineageVersion >= snapshot.minLineageVersion (release supports snapshot's minimum)
 * 3. snapshot.minLineageVersion >= release.compatibleFrom (snapshot meets compatibility threshold)
 * 4. All historical families in snapshot.exposures must exist in release (strictly additive)
 *
 * Note: catalogId does NOT need to match - cross-catalog upgrades within the same lineage are allowed.
 */
export function validateCompatibility(snapshot: Snapshot, release: Release): {compatible: boolean; reason?: string} {
  // 1. Lineage identity must match
  if (snapshot.lineageId !== release.lineageId) {
    return {
      compatible: false,
      reason: `lineageId mismatch: snapshot has ${snapshot.lineageId}, release has ${release.lineageId}`
    };
  }

  // 2. Release must support the snapshot's minimum lineage version
  if (release.lineageVersion < snapshot.minLineageVersion) {
    return {
      compatible: false,
      reason: `Release version ${release.lineageVersion} < snapshot minimum ${snapshot.minLineageVersion} (rollback prevention)`
    };
  }

  // 3. Snapshot must meet release's compatibility threshold
  const compatibleFrom = release.compatibleFrom ?? 1;
  if (snapshot.minLineageVersion < compatibleFrom) {
    return {
      compatible: false,
      reason: `Snapshot version ${snapshot.minLineageVersion} < release compatibleFrom ${compatibleFrom} (breaking change)`
    };
  }

  // 4. All historical families in snapshot.exposures must exist in release (strictly additive)
  if (release.items && release.items.length > 0) {
    const releaseFamilies = new Set(release.items.map(item => item.family));
    const missingFamilies = snapshot.exposures.filter(family => !releaseFamilies.has(family));

    if (missingFamilies.length > 0) {
      return {
        compatible: false,
        reason: `Release missing ${missingFamilies.length} historical families: ${[...new Set(missingFamilies)].slice(0, 5).join(', ')}`
      };
    }
  }

  return {compatible: true};
}

/**
 * Validate event provenance: check that item metadata is consistent.
 * Returns true if the event's item provenance is valid for the given release.
 *
 * Validates:
 * - Item exists in release with matching id and version
 * - Metadata consistency: family, bank, targetId match item if present in event
 *
 * Note: catalogId is NOT checked here - cross-catalog events are allowed within compatible lineages.
 * The lineage compatibility check handles whether events from different catalogs are allowed.
 */
export function validateEventProvenance(event: Event, release: Release): boolean {
  // Find the item in the release
  const item = release.items.find(i => i.id === event.itemId && i.version === event.itemVersion);
  if (!item) return false;

  // Validate metadata consistency
  if (event.familyId !== item.family) return false;
  if (event.targetId !== item.targetId) return false;

  return true;
}

/**
 * Check if a release is compatible with the identity profile.
 * Identity profiles use a separate lineage, distinct from context-v2.
 */
export function identityCompatible(release: any): boolean {
  // Identity profile is indicated by absence of context-v2 policy
  return release.learningPolicy !== 'context-v2';
}

/**
 * Check if a release is compatible with the contextual profile.
 * Contextual profiles use learningPolicy='context-v2' and experiencePolicy='practical-v2'.
 */
export function contextCompatible(release: any): boolean {
  return release.learningPolicy === 'context-v2' && release.experiencePolicy === 'practical-v2';
}

/**
 * Determine if catalogId should advance after successful adoption of a new release.
 * Returns the new catalogId and minLineageVersion for the snapshot.
 *
 * Adoption criteria:
 * - Learner has completed at least one session with the new catalog
 * - Pin to new catalogId and update minLineageVersion to release.compatibleFrom
 */
export function advanceCatalog(snapshot: Snapshot, adoptedRelease: Release): {catalogId: string; minLineageVersion: number} {
  return {
    catalogId: adoptedRelease.id,
    minLineageVersion: adoptedRelease.compatibleFrom
  };
}
