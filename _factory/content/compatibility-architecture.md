# Compatibility architecture for content production

**Governing criterion:** Does this make something the learner previously couldn't understand or use become genuinely accessible?

Approved 2026-12-06. Final architectural deliberation after owner self-review.

## Three independent concepts

**Learner identity:** Persistent profile and storage namespace  
**Compatibility lineage:** Explicitly validated content and policy compatibility  
**Catalog revision:** Immutable, identifiable content version

## Actual runtime constraints

### 1. Active run pinning (Slot interface)
```typescript
interface Slot {itemId:string; itemVersion:string; ...}
```

**Observation:** Every planned item is pinned by `(itemId, itemVersion)` tuple, NOT by releaseId.

**Implication:** Active runs do NOT pin catalog revision. They pin specific item versions. A run created from draft-1 can resolve items from draft-2 if `itemId` and `itemVersion` match.

**Challenge to my solution:** `compatibleReleases` array and merged loading are unnecessary for active-run continuity. The existing `Slot` mechanism already provides item-level pinning.

### 2. Event provenance (Event interface)
```typescript
interface Event {releaseId:string; itemVersion:string; ...}
```

**Observation:** Events record BOTH `releaseId` (catalog provenance) AND `itemVersion` (item-level version).

**Implication:** Event provenance is dual: which catalog it came from + which item version. This supports item-version evolution within catalogs.

**Challenge to my solution:** If item versions are stable across catalogs, `releaseId` becomes pure provenance metadata, not a resolution key.

### 3. Evidence projection (eligibleObservations + item lookup)
```typescript
function item(r:Release, s:Slot):Item {
  const q = r.items.find(q => q.id === s.itemId && q.version === s.itemVersion);
  if(!q) throw Error('Pinned item unavailable');
  return q;
}
```

**Observation:** Item lookup requires `(itemId, version)` match in Release.items array. No releaseId filtering.

**Implication:** Evidence projection succeeds if the current Release contains the pinned `(itemId, version)`. Historical `releaseId` is irrelevant to item resolution.

**Challenge to my solution:** Line 547 filter `e.releaseId !== r.id` is a **provenance filter**, not a resolution requirement. It excludes events from incompatible catalogs, but item resolution succeeds based on `(itemId, version)` alone.

### 4. Release validation (session.ts:72, 85)
```typescript
if(s.releaseId !== r.id) throw Error('Release mismatch');
```

**Observation:** Exact match required at two points: `start()` and `confirm()`.

**Implication:** This is a **safety check**, not an architectural constraint. It prevents accidentally loading an unrelated catalog. It does NOT prevent loading a compatible successor catalog.

**Challenge to my solution:** Replacing `!==` with `startsWith()` is a band-aid. The real question: what makes two catalogs compatible?

## Simpler architecture: Catalog lineage with item-version stability

**Core guarantee:** An item version is immutable and globally unique.

**Catalog lineage:** Each catalog declares its `lineageId` and `lineageVersion`.

```typescript
interface Release {
  id: string;                    // Unique catalog identifier: "local-context-v2-draft-1"
  lineageId: string;             // Compatibility family: "local-context-v2"
  lineageVersion: number;        // Sequential version within lineage: 1, 2, 3...
  compatibleFrom: number;        // Minimum lineageVersion this catalog is compatible with: 1
  // ... rest unchanged
}

interface Snapshot {
  schema: 1;
  catalogId: string;             // Current catalog: "local-context-v2-draft-3"
  lineageId: string;             // Compatibility family: "local-context-v2"
  minLineageVersion: number;     // Minimum version for historical evidence: 1
  // ... rest unchanged
}
```

### Compatibility validation (replaces session.ts:72 check)
```typescript
export function start(s:Snapshot, r:Release, ...): Snapshot {
  validateRelease(r, true);
  
  // Check compatibility
  if (s.lineageId !== r.lineageId) {
    throw Error('Incompatible lineage: snapshot from ${s.lineageId}, release is ${r.lineageId}');
  }
  if (r.lineageVersion < s.minLineageVersion) {
    throw Error('Release too old: snapshot requires version >=${s.minLineageVersion}, release is ${r.lineageVersion}');
  }
  
  // Active run continues if all pinned items resolve
  // ... rest unchanged
}
```

**Key insight:** Compatibility is **range-based**, not list-based. A snapshot from lineageVersion=1 works with any release ≥1 in the same lineage. No `compatibleReleases` array needed.

### Evidence projection (replaces learner-intelligence.ts:547 filter)
```typescript
export function projectLearner(r:Release, eligible:readonly Event[]) {
  const seen = new Set<string>();
  for(const e of eligible) {
    // Filter out events from incompatible lineage or withdrawn items
    if(seen.has(e.id) || !e.firstAttempt || ...) continue;
    
    // Try to resolve item
    const q = r.items.find(x => 
      x.id === e.itemId && 
      x.version === e.itemVersion && 
      x.family === e.familyId && 
      x.modality === e.modality && 
      x.targetId === e.targetId
    );
    
    if(!q) continue; // Item withdrawn or unavailable, skip this event
    
    // ... rest of projection logic
  }
}
```

**Key insight:** No `releaseId` filtering needed. Item resolution is the filter. If the current catalog doesn't contain `(itemId, version)`, that event is naturally skipped. This handles content withdrawal gracefully.

### Catalog revision (replaces integration mechanism)

**Addition (draft-1 → draft-2):**
```json
{
  "id": "local-context-v2-draft-2",
  "lineageId": "local-context-v2",
  "lineageVersion": 2,
  "compatibleFrom": 1,
  "items": [
    // Items from draft-1 (unchanged)
    {"id": "life-water-home-open", "version": "1", ...},
    {"id": "life-water-cafe-open", "version": "1", ...},
    // NEW items from draft-2
    {"id": "life-water-restaurant-open", "version": "1", ...}
  ]
}
```

**Snapshot update:** `catalogId` becomes `"local-context-v2-draft-2"`. `minLineageVersion` stays `1`. Done.

**Versioned audio (addresses requirement 5):**
```json
{
  "id": "local-context-v2-draft-3",
  "lineageVersion": 3,
  "items": [
    // Item version stays "1", but audioPath added
    {"id": "life-water-home-open", "version": "1", "audioPath": "audio/home-open-A.opus", "voice": "A", ...},
    // ... rest unchanged from draft-2
  ]
}
```

**Key insight:** Audio additions don't create item version "2". They augment version "1" metadata. The item's linguistic content (stimulus, options, answer) is unchanged. Only delivery metadata changes.

**Problem:** This violates immutability if we edit draft-2 on disk.

**Solution:** draft-3 is a new catalog with same item versions but extended metadata. Historical events with `releaseId="draft-2"` resolve successfully in draft-3 because `(itemId, version)` match.

### Content withdrawal (addresses requirement 6)

**Scenario:** draft-2 added low-quality item "life-water-vending-open". Owner wants to remove it without deleting historical evidence.

**Solution:** draft-3 omits that item from catalog. Historical events remain in snapshot, but projection skips them (item lookup returns undefined).

**Display:** UI can show "1 observation from withdrawn content" in evidence view.

**Future restoration:** draft-4 can re-add same `(itemId, version)` if reviewed again. Historical events resurrect.

### Backup restoration (addresses requirement 3)

**Scenario:** Backup from draft-1 (lineageVersion=1) restored into profile that has draft-3 (lineageVersion=3).

**Current behavior:** `s.catalogId !== r.id` fails immediately.

**New behavior:**
```typescript
// Backup has: catalogId="draft-1", lineageId="local-context-v2", minLineageVersion=1
// Runtime has: id="draft-3", lineageId="local-context-v2", lineageVersion=3, compatibleFrom=1

// Check: s.lineageId === r.lineageId ✓
// Check: r.lineageVersion >= s.minLineageVersion ✓ (3 >= 1)

// Result: Restoration succeeds. Learner continues on draft-3 with all historical evidence from draft-1.
```

**Key insight:** Backups are forward-compatible within lineage. A snapshot from version N works on version N+K.

### Unavailable historical revisions (addresses requirement 3)

**Scenario:** Learner backup from draft-5. Local installation only has draft-7. draft-6 never compiled locally.

**Result:** Restoration succeeds (lineageVersion=7 >= 5). All items from draft-5 either:
- Exist in draft-7 with same version → resolve successfully
- Withdrawn in draft-6 → events skipped in projection
- Never existed (data corruption) → validation fails

**Key insight:** Only the CURRENT catalog needs to be available. Historical catalogs are not loaded. Event provenance (`releaseId`) is metadata for debugging, not resolution.

## Comparison: composite merge vs. lineage versioning

| Requirement | Composite merge (my solution) | Lineage versioning (simpler) |
|-------------|-------------------------------|------------------------------|
| Active run pinning | Compatibility check: `r.id.startsWith(s.baseReleaseId)` | Compatibility check: `r.lineageId === s.lineageId && r.lineageVersion >= s.minLineageVersion` |
| Historical evidence | Load base + additions, merge in memory | Current catalog only; item lookup naturally filters |
| FSRS continuity | Preserved (compatibleReleases includes all) | Preserved (item versions stable) |
| Content withdrawal | Remove from addition delta | Omit from new catalog revision |
| Audio additions | Patch existing release OR create addition | New catalog with same item versions, extended metadata |
| Backup restoration | Requires exact compatibleReleases match | Forward-compatible: any version >= minLineageVersion |
| Bundle size | Base + N deltas (can grow) | Current catalog only (constant) |
| Implementation complexity | Multi-release loading, merge logic, startsWith() | Single-catalog loading, range check |
| Unavailable historical revisions | Fail (missing addition delta) | Succeed (only current needed) |

**Verdict:** Lineage versioning is simpler, more robust, and handles all six requirements with less machinery.

## Disagreements with composite merge solution

### 1. `compatibleReleases` array is unnecessary
Composite merge tracks which releases contributed to current state. Lineage versioning tracks compatibility range (`minLineageVersion`). Range is simpler: one number vs. array of strings.

### 2. `startsWith()` check is fragile
Composite IDs like `"draft-1+draft-2+draft-3"` grow unbounded. String prefix matching breaks if ID format changes. Lineage versioning uses semantic version comparison.

### 3. Multi-release loading adds complexity
Loading and merging multiple release files is complex and error-prone. What if draft-2 file is missing? Do we fall back to draft-1 only? Lineage versioning loads one file: the current catalog.

### 4. Audio additions are cleaner with catalog revisions
Composite merge forces audio into separate "patch" vs "addition" logic. Lineage versioning treats audio naturally: new catalog revision with extended metadata, same item versions.

### 5. Content withdrawal is explicit
Composite merge doesn't address withdrawal. Lineage versioning handles it naturally: omit item from catalog, events filtered by failed resolution.

## Selected architecture: Lineage versioning

**Three concepts implemented:**

1. **Learner identity:** Snapshot persists with `catalogId`, `lineageId`, `minLineageVersion`
2. **Compatibility lineage:** `Release` declares `lineageId`, `lineageVersion`, `compatibleFrom`
3. **Catalog revision:** Each production cycle creates new immutable catalog file with incremented `lineageVersion`

**Compatibility validation:**
```typescript
function validateCompatibility(s: Snapshot, r: Release): void {
  if (s.lineageId !== r.lineageId) {
    throw Error(`Incompatible lineage: snapshot from ${s.lineageId}, release is ${r.lineageId}`);
  }
  if (r.lineageVersion < s.minLineageVersion) {
    throw Error(`Release too old: snapshot requires version >=${s.minLineageVersion}, release is ${r.lineageVersion}`);
  }
  // Compatible: proceed
}
```

**Item resolution (unchanged):**
```typescript
function item(r: Release, s: Slot): Item {
  const q = r.items.find(q => q.id === s.itemId && q.version === s.itemVersion);
  if(!q) throw Error('Pinned item unavailable');
  return q;
}
```

**Evidence projection (simplified):**
```typescript
// OLD: if(e.releaseId !== r.id || ...) continue;
// NEW: Item resolution is the filter. If q is undefined, event is skipped.

for(const e of eligible) {
  const q = r.items.find(x => 
    x.id === e.itemId && 
    x.version === e.itemVersion && ...
  );
  if(!q) continue; // Withdrawn or unavailable
  // ... use q for projection
}
```

## Content-defined journeys (addresses requirement 4)

**Problem:** Hardcoded `EXPERIENCE_JOURNEYS` in journeys.ts prevents production from adding new journeys.

**Solution:** Move to `Release.journeys` field.

```typescript
interface Release {
  // ... existing fields
  journeys?: readonly ExperienceJourney[];
}

function allJourneys(r: Release): readonly ExperienceJourney[] {
  return r.journeys ?? EXPERIENCE_JOURNEYS; // Fallback for legacy releases
}
```

**Integration:** New journey definitions added to catalog revision, not code. Production cycle can create new journeys.

**Global stability:** Journey IDs are globally unique within lineage. `life-water-home` from draft-1 is the same journey in draft-3.

## Item, target, and family identity (addresses requirement 4)

**Current state:** Items have `(id, version, family)` identity. Targets have `(id)` identity.

**Requirement:** Globally stable across catalogs.

**Guarantee:** 
- Item `(id, version)` is immutable and unique within lineage
- Target `(id)` is immutable and unique within lineage
- Family `(id)` is immutable and unique within lineage

**Validation:** Each new catalog revision validates no collisions with prior versions:
- If item ID exists in prior catalog, version must match OR be incremented
- If target ID exists in prior catalog, flags (`isolated`, `pairEligible`) must match
- If family ID exists in prior catalog, bank must match

**Versioned items:** If linguistic content changes, item version increments: `"life-water-home-open"` goes from version `"1"` to `"2"`. Historical events with version `"1"` resolve to version `"1"` items if still present, else skipped.

**Audio caveat:** Audio metadata (audioPath, voice, recordingId) is NOT linguistic content. Adding audio doesn't increment version.

## Hash-bound review infrastructure (retained)

**Existing:** Review tracking uses content hashes to verify reviewed content unchanged.

**Integration:** Production orders include content hashes. Review records reference hashes. Integration validates approved hashes match compiled content.

**No changes needed.** Lineage versioning doesn't affect review infrastructure.

## Minimal vertical slice (revised)

**Goal:** Prove catalog lineage with one production cycle.

**Steps:**
1. Audit draft-1 (lineageVersion=1): identify diversity gap
2. Manual demand JSON (single gap)
3. Plan: one production order (new journey)
4. Author: 3-item journey variant
5. Review: manual TSV approval
6. Integrate: create draft-2 (lineageVersion=2, compatibleFrom=1)
   - Validate: no ID collisions, same lineageId, same learningPolicy
   - Write: full catalog (draft-1 items + draft-2 items)
7. Test:
   - Synthetic snapshot: catalogId="draft-1", lineageId="local-context-v2", minLineageVersion=1
   - Load draft-2: lineageVersion=2, compatibleFrom=1
   - Validate compatibility: ✓ (same lineageId, 2 >= 1)
   - `selectExperience()`: third journey eligible
   - Historical evidence: draft-1 events resolve in draft-2 catalog

**Timeline:** 3-4 days (unchanged from composite merge)

## Remaining risks

### 1. Catalog file size growth
Each revision contains ALL items (prior + new). draft-10 could be 10x draft-1.

**Mitigation:** Accept growth. Catalogs are immutable; no need to keep old ones loaded. Lazy-load from IndexedDB or fetch on demand.

**Future optimization:** Delta compression at storage layer, not application layer.

### 2. Lineage breaks require new namespace
If learning policy changes (context-v2 → context-v3), new lineageId required: `"local-context-v3"`. This creates a hard boundary.

**Mitigation:** Planned. Major policy changes are rare. Provide migration tool if needed.

### 3. Item version discipline
Authors must not reuse item IDs for different content. If `"life-water-home-open"` changes linguistically, version must increment to `"2"`.

**Mitigation:** Validation at integration: if item ID exists in prior catalog with different content, refuse unless version incremented.

### 4. Journey ID collisions
Production could accidentally generate journey ID that already exists in catalog.

**Mitigation:** Production planner checks existing journey IDs before assigning new ones. Use namespaced IDs: `"production-2024-12-06-001"`.

## Implementation plan (Opus)

### Phase 1: Schema and validation (1 day)
- [ ] Add `lineageId`, `lineageVersion`, `compatibleFrom` to Release interface
- [ ] Add `catalogId`, `lineageId`, `minLineageVersion` to Snapshot interface (replace `releaseId`)
- [ ] Implement `validateCompatibility(s, r)` function
- [ ] Update `session.ts:72` to call `validateCompatibility()` instead of exact match
- [ ] Update `session.ts:85` same way
- [ ] Update `initial()` to set catalogId/lineageId from release
- [ ] Write unit tests for compatibility validation (5 cases: same lineage OK, old version OK, too old fails, different lineage fails, missing fields fails)

### Phase 2: Evidence projection (1 day)
- [ ] Update `learner-intelligence.ts:547`: remove `e.releaseId !== r.id` filter
- [ ] Keep item resolution as filter: if `q` undefined, skip event
- [ ] Add withdrawn-content counter to learner projection result
- [ ] Update evidence display to show withdrawn observations count
- [ ] Write tests: event from withdrawn item excluded, event from available item included

### Phase 3: Content-defined journeys (1 day)
- [ ] Add `journeys?:readonly ExperienceJourney[]` to Release interface
- [ ] Implement `allJourneys(r)` with fallback to `EXPERIENCE_JOURNEYS`
- [ ] Update `selectExperience()` to call `allJourneys(r)` instead of `EXPERIENCE_JOURNEYS`
- [ ] Update `journeyById()` to search `r.journeys` if provided
- [ ] Write test: custom journey in release used instead of hardcoded

### Phase 4: Catalog integration (2 days)
- [ ] Implement `pipelines/integrate_production.mjs`:
  - Load base catalog (current draft-N)
  - Validate approved production items
  - Check for ID collisions (items, targets, families)
  - Validate same lineageId and learningPolicy
  - Create new catalog: union of base + new items, lineageVersion++
  - Write to `_releases/local-context-v2-draft-N+1/content.json`
- [ ] Update snapshot: set `catalogId` to new draft-N+1
- [ ] `minLineageVersion` unchanged (always 1 for now)
- [ ] Write tests: addition succeeds, collision fails, lineage change fails

### Phase 5: Minimal vertical slice (3-4 days)
- [ ] Implement `pipelines/audit_coverage.mjs`: read draft-1, count diversity groups
- [ ] Emit gap JSON: "get-a-drink needs 3 groups, has 2"
- [ ] Manual demand JSON fixture
- [ ] `production_planner.mjs`: generate one order from gap
- [ ] Author: 3-item journey in production_frames.json
- [ ] Manual review TSV fixture
- [ ] Run integration: draft-1 → draft-2
- [ ] Synthetic test:
  - Create snapshot: catalogId="draft-1", lineageId="local-context-v2", minLineageVersion=1, exhausted journeys
  - Load draft-2 catalog
  - Validate compatibility
  - `selectExperience()`: third journey eligible
  - Verify historical events resolve

### Phase 6: Documentation and acceptance tests (1 day)
- [ ] Update demand-driven-production.md with lineage architecture
- [ ] Remove release-compatibility-resolution.md (superseded)
- [ ] Write 10 acceptance tests per requirements doc
- [ ] Update roadmap: gate P1 description

**Total: 9-10 days** (vs 8 days for composite merge)

**Critical path:** Schema → Evidence → Journeys → Integration → Slice

## Invariant corrections

### 1. Content retirement vs. evidence invalidation

**Challenge accepted.** Item resolution already distinguishes these:

**Retired content:** Item omitted from catalog. Historical events resolve to `undefined`. Projection skips event (no skill row, no FSRS card update). Evidence metadata can track "N observations from retired content" for transparency.

**Invalidated evidence:** Requires explicit snapshot schema migration (increment schema version) OR compatibility break (new lineageId). Never silent. Examples:
- Assessment policy changed retroactively (24-cap → 30-cap affects comparability)
- Evidence eligibility rules changed (incomplete probes previously counted)
- Item answer changed (correctness inverted)

**Implementation:** Retirement is automatic (item lookup fails). Invalidation is manual (requires new schema or lineage).

**Simpler alternative rejected:** Marking items as "retired" in catalog still requires item resolution, adding field without benefit.

### 2. Compatibility validation beyond metadata

**Challenge accepted.** Lineage metadata is necessary but insufficient. Validation must check:

**Manifest validation:**
- Item ID uniqueness within catalog
- Target ID uniqueness within catalog  
- Family ID → bank consistency
- Journey ID uniqueness within catalog
- Target references in items resolve
- Journey references to items resolve

**Historical item versions:**
- If item ID exists in prior catalog (loaded for validation), version must match OR increment
- If target ID exists, flags (`isolated`, `pairEligible`) must match
- If family ID exists, bank must match

**Semantic definitions:**
- Learning policy unchanged (practical-v2 stays practical-v2)
- Schema version unchanged
- Assessment policy unchanged (24-cap, four-prompt spacing)

**Event provenance:**
- Events record `releaseId` as provenance metadata (catalog they came from)
- Item resolution by `(itemId, version)` determines eligibility
- If item missing, event skipped (retired content)

**`compatibleFrom` semantics:**
- Declares minimum supported lineageVersion
- Validation: `r.compatibleFrom <= s.minLineageVersion`
- Allows forward skips: draft-1 → draft-5 if compatibleFrom=1
- Prevents backward incompatibility: draft-5 (compatibleFrom=3) refuses snapshot from draft-1

**Implementation:** Integration script loads prior catalog, runs manifest diff, validates compatibility constraints. Not just metadata comparison.

**Simpler alternative rejected:** Pure metadata comparison would miss item version collisions, broken references, semantic policy changes.

### 3. Active-run preservation beyond item pinning

**Challenge partially accepted.** Item-level pinning is insufficient for three elements:

**Journey definitions:**
- Run pins `journeyId` string (e.g., "life-water-home")
- Journey definition (opening/support/closing item IDs) must resolve in new catalog
- **Risk:** New catalog changes journey membership → run breaks

**Solution:** Journey IDs are immutable within lineage. If `journeyId` exists in catalog, its structure must match prior definition OR be a compatible extension (added support items allowed, changed opening/closing forbidden).

**Policy continuity:**
- Run stores `journeyPolicy: 'practical-v2'` and `schedulerVersion: '1.0.0'`
- New catalog must have same `learningPolicy` and `schedulerVersion`
- **Risk:** Policy change mid-run → behavior mismatch

**Solution:** Compatibility validation rejects policy/scheduler changes. New lineageId required for breaking changes.

**Backup replay:**
- Backup restoration replays event sequence to reconstruct FSRS state
- Requires all pinned `(itemId, version)` tuples resolve
- **Risk:** Retired content breaks replay

**Solution:** Forward compatibility guarantee: snapshot from version N works on version N+K only if all historical items remain available. Catalog cannot retire items below `compatibleFrom` threshold.

**Implementation:**
- Validation: If item ID existed in catalog at lineageVersion < compatibleFrom, it must exist in new catalog
- Journey validation: Compare journey structure across catalogs
- Policy validation: Reject learning policy, scheduler version, or assessment policy changes

**Simpler alternative considered:** Accept that some backups fail restoration if too much content retired. **Rejected:** Breaks forward-compatibility guarantee. Learner loses work.

## Canonical implementation plan (Opus)

### Phase 1: Schema and validation (2 days)

**Day 1: Core schema**
- [ ] Add to `Release` interface: `lineageId:string`, `lineageVersion:number`, `compatibleFrom:number`, `journeys?:readonly ExperienceJourney[]`
- [ ] Add to `Snapshot` interface: `catalogId:string`, `lineageId:string`, `minLineageVersion:number` (replace `releaseId`)
- [ ] Update `identityRelease`, `contextualRelease`, `experienceRelease` with lineage fields
- [ ] Update `initial()` to set catalogId/lineageId/minLineageVersion from release
- [ ] Compile test: existing fixtures compile with new fields

**Day 2: Compatibility validation**
- [ ] Implement `validateCompatibility(s:Snapshot, r:Release)`:
  - Check `s.lineageId === r.lineageId` (else Error: incompatible lineage)
  - Check `r.lineageVersion >= s.minLineageVersion` (else Error: release too old)
  - Check `r.compatibleFrom <= s.minLineageVersion` (else Error: forward compatibility broken)
- [ ] Update `session.ts:72, 85`: replace `if(s.releaseId !== r.id)` with `validateCompatibility(s, r)`
- [ ] Unit tests:
  - Same lineage, version >= min → pass
  - Different lineage → fail
  - Version < min → fail
  - compatibleFrom > minLineageVersion → fail
  - Backup from draft-1 restores on draft-3 → pass

### Phase 2: Evidence projection (1 day)

- [ ] Update `learner-intelligence.ts:547`: remove `e.releaseId !== r.id || ` from filter
- [ ] Item resolution becomes sole filter: `const q = r.items.find(...); if(!q) continue;`
- [ ] Add counter: `retiredObservations` (events where item lookup failed)
- [ ] Update evidence display: show retired observation count if >0
- [ ] Tests:
  - Event from available item → included in projection
  - Event from retired item (missing from catalog) → excluded, counter incremented
  - FSRS card lookup by `(targetId, modality)` → unchanged (uses target, not item)

### Phase 3: Content-defined journeys (1 day)

- [ ] Add `journeys?:readonly ExperienceJourney[]` to `Release` interface (already in Phase 1)
- [ ] Implement `allJourneys(r:Release)`: `r.journeys ?? EXPERIENCE_JOURNEYS`
- [ ] Update `selectExperience()`: replace `EXPERIENCE_JOURNEYS.filter(...)` with `allJourneys(r).filter(...)`
- [ ] Update `journeyById(id)`: search `r.journeys` if provided, else `JOURNEYS` and `EXPERIENCE_JOURNEYS`
- [ ] Tests:
  - Legacy release (no journeys field) → falls back to hardcoded
  - Release with journeys field → uses catalog journeys
  - Journey references resolve to items in catalog → validation passes

### Phase 4: Catalog integration with validation (3 days)

**Day 1: Integration script**
- [ ] Create `pipelines/integrate_production.mjs`:
  - Load current catalog from `_releases/local-context-v2-draft-N/content.json`
  - Parse approved production batch (items + journeys)
  - Validate no ID collisions (items, targets, families, journeys)
  - Validate item versions: if ID exists in current catalog, version must match or increment
  - Validate target flags: if ID exists, flags must match
  - Validate family banks: if ID exists, bank must match
  - Create new catalog: union of current + approved
  - Increment `lineageVersion`: N → N+1
  - Set `compatibleFrom`: current.compatibleFrom (unchanged)
  - Write to `_releases/local-context-v2-draft-N+1/content.json`

**Day 2: Validation depth**
- [ ] Load prior catalog for historical validation (not just current)
- [ ] Check retired items: if item existed at lineageVersion < compatibleFrom, it must exist in new catalog
- [ ] Check journey structure: if journeyId existed, opening/closing items must resolve, structure compatible
- [ ] Check policy stability: learningPolicy, schema version, schedulerVersion unchanged
- [ ] Refuse integration if any validation fails; report exact failure reason

**Day 3: Hash-bound review integration**
- [ ] Read approved production frames from `content/production_frames_refined.json`
- [ ] Generate review queue using existing `refinedQueue()` logic (content_refined_review.mjs)
- [ ] Import review records from `--reviews approved_hashes.json` (not TSV)
- [ ] Validate: all production frames have `review-attested` state
- [ ] Refuse integration if any frame pending or rejected
- [ ] Write review report to `build/production_review_report.json`
- [ ] Add `npm run production:integrate --reviews path.json` command
- [ ] Tests:
  - Approved frames → integration succeeds
  - Pending frame → integration fails
  - Item ID collision → integration fails
  - Retired item below compatibleFrom → integration fails

### Phase 5: Minimal vertical slice (3 days)

**Day 1: Audit and planning**
- [ ] Implement `pipelines/audit_coverage.mjs`:
  - Load `local-context-v2-draft-1` catalog
  - Parse `experienceRelease.journeys` (or hardcoded EXPERIENCE_JOURNEYS)
  - Count diversity groups per journey goal: `journeys.filter(j => j.goal === 'get-a-drink').map(j => j.id)`
  - Emit gap: `{kind:'diversity', goal:'get-a-drink', current:2, needed:3, ...}`
- [ ] Create `pipelines/02_content/output/manual_demand.json` (fixture)
- [ ] Implement `pipelines/production_planner.mjs` (minimal):
  - Read gap JSON, generate one `ProductionOrder`
  - Check existing journey IDs in draft-1
  - Assign new journey ID: `"life-water-restaurant"`
  - Assign new item IDs: `"life-water-restaurant-open"`, `"-help"`, `"-close"`

**Day 2: Authoring and review**
- [ ] Author `content/production_frames_manual.json`:
  - 1 journey definition: `{id:'life-water-restaurant', goal:'get-a-drink', ...}`
  - 3 context frames: opening, help, closing items
- [ ] Run `compile_contexts_refined.mjs`: generate `build/review_queue.json`
- [ ] **Test-only synthetic approval:** Create `tests/fixtures/approved_production.json`:
  - Review records with decision='approved' for 3 frames
  - SHA256 hashes matching compiled content
  - **NOT for genuine linguistic approval**
- [ ] Run `production:integrate --reviews tests/fixtures/approved_production.json`
- [ ] Verify draft-2 created: lineageVersion=2, 3 new items + 1 journey

**Day 3: Runtime test**
- [ ] Create synthetic test `tests/production_vertical_slice.test.mjs`:
  - Build snapshot: `{catalogId:'draft-1', lineageId:'local-context-v2', minLineageVersion:1, history:[...]}`
  - History: 2 exhausted journeys (café, home) for get-a-drink goal
  - Load draft-2 catalog: `{lineageVersion:2, compatibleFrom:1, journeys:[...]}`
  - Call `validateCompatibility(snapshot, draft2)` → succeeds
  - Update snapshot: `catalogId='draft-2'`
  - Call `selectExperience(draft2, eligibleObservations(snapshot, draft2), ...)` → returns restaurant journey
  - Verify: journey not suspended, third diversity group eligible
  - Verify: historical events from draft-1 resolve in draft-2 (item lookup by `(itemId, version)`)
- [ ] Run test: `npm test -- production_vertical_slice`
- [ ] Success criteria: all assertions pass, no errors

### Phase 6: Documentation and acceptance tests (1 day)

- [ ] Update `demand-driven-production.md`:
  - Stage 5: Reference hash-bound review (not TSV)
  - Stage F: Final implementation notes
  - Minimal slice: Mark complete with test reference
- [ ] Write 10 acceptance tests in `tests/catalog_lineage.test.mjs`:
  - Test 1: Compatibility validation (same lineage, version >= min)
  - Test 2: Incompatible lineage rejected
  - Test 3: Retired content excluded from projection
  - Test 4: Journey loading from catalog
  - Test 5: Integration with approved frames
  - Test 6: Integration rejects pending frames
  - Test 7: Item ID collision rejected
  - Test 8: Journey resume after catalog update
  - Test 9: Backup restoration forward-compatible
  - Test 10: Policy change rejected
- [ ] Update `docs/17_DEVELOPMENT_ROADMAP.md`: mark gate P1 as designed, implementation ready

**Total: 11 days** (adjusted from 9-10 for validation depth and hash-bound review integration)

**Critical path:** Schema (2d) → Evidence (1d) → Journeys (1d) → Integration (3d) → Slice (3d) → Docs (1d)

## Summary

**Catalog lineage with cumulative immutable catalogs accepted.**

**Three invariant corrections incorporated:**

1. **Content retirement vs. invalidation:** Item resolution distinguishes naturally. Retirement automatic (item missing). Invalidation explicit (schema/lineage change).

2. **Validation beyond metadata:** Integration validates manifests, historical item versions, semantic definitions, event provenance. `compatibleFrom` enforces forward-compatibility threshold.

3. **Active-run preservation:** Journey structure, policy continuity, backup replay validated. Items below `compatibleFrom` cannot be retired.

**Hash-bound JSON review retained:** Existing `refinedQueue()` and SHA256 validation infrastructure reused. TSV approvals only in test fixtures, never genuine review.

**FSRS identity preserved:** Target/modality pairs unchanged. Cards keyed by `(targetId, modality)`, not releaseId.

**Telemetry deferred:** Minimal slice uses manual demand JSON, no runtime instrumentation.

**Implementation:** 11 days, Opus-driven, six phases

**Next assignment:** Opus implementation of minimal vertical slice (Phase 5)
