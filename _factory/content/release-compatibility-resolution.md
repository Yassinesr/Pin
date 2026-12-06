# Release compatibility resolution

**Governing criterion:** Does this make something the learner previously couldn't understand or use become genuinely accessible?

Approved 2026-12-06. Architectural blocker resolution for demand-driven production engine.

## Critical contradiction

The design in `demand-driven-production.md` claims IndexedDB continuity is preserved by:
- Learner events store `releaseId` (line 547)
- New releases create new `releaseId` strings without mutating old releases
- Evidence projection filters by `e.releaseId === r.id`

**However**, runtime enforcement contradicts these claims:

1. **`session.ts:72`** — `start()` throws `Error('Release mismatch')` if `s.releaseId !== r.id`
   - Active sessions CANNOT use a different release than their snapshot
   - No "opt-in adoption" or "runtime resume" is possible without breaking existing runs

2. **`experience-policy.ts:30`** — `selectExperience()` filters events by `e.releaseId !== r.id`
   - Historical events from old releases are EXCLUDED from adaptive selection
   - Journey exhaustion detection cannot see prior evidence

3. **`journeys.ts:14-44`** — Journey definitions hardcoded in TypeScript arrays
   - `EXPERIENCE_JOURNEYS` compiled into runtime, not loaded from release
   - New journey variants require code changes, not just content additions

4. **`main.ts:16-17,70`** — Single hardcoded release per profile
   - `const r = v2 ? experienceRelease : identityRelease`
   - No runtime mechanism to load multiple releases or switch between them
   - IndexedDB namespace (`pin-local-context-v2-draft-1`) ties to ONE release ID

**Verdict:** The production engine design assumes a release compatibility layer that does not exist. Historical evidence, FSRS state, exposures, and active runs are NOT preserved across release changes without architectural additions.

## Two approaches

### Approach A: Release-scoped namespaces (true isolation)

**Mechanism:** Each new release gets its own IndexedDB namespace. Historical snapshots remain untouched in old namespaces.

**Changes required:**
- `LocalStore.open()` takes release ID as parameter: `open('pin-local-' + releaseId)`
- UI selects release before opening store: profile dropdown or launch parameter
- Active run continues on its pinned release; new runs use latest release
- No evidence mixing: each release has independent history

**Advantages:**
- True immutability: old releases literally untouched
- No schema migration risk
- Rollback by switching namespace
- Existing code mostly unchanged (session.ts check stays)

**Disadvantages:**
- **Evidence fragmentation:** Learner progress in draft-1 invisible to draft-2
- **Journey exhaustion carries over:** If get-a-drink suspended in draft-1, draft-2 starts fresh with no memory
- **FSRS state lost:** Scheduling restarts from baseline
- **Breaks adaptive continuity:** Cannot use aggregated historical demand to inform new content selection
- **Contradicts objection 4 resolution:** "preserve existing learner evidence" means nothing if evidence stays in separate namespace

**Verdict:** This solves immutability but breaks the production engine's core value proposition—using historical learner barriers to guide new content.

### Approach B: Compatible extension within single namespace (selected)

**Mechanism:** Single IndexedDB namespace accumulates all releases. Items and events reference `(releaseId, itemId, version)` tuples. Runtime loads **all compatible releases** and merges their items.

**Core insight:** A new release is **compatible** if:
1. It only **adds** items (never mutates or removes existing items)
2. All new item IDs are distinct from existing item IDs
3. Schema version unchanged (no migration)
4. Learning policy unchanged (practical-v2 stays practical-v2)

**Changes required:**

#### 1. Multi-release loading (`content.ts`)
```typescript
interface Snapshot {
  schema: 1;
  baseReleaseId: string; // the release this snapshot started with
  compatibleReleases: readonly string[]; // accumulated compatible additions
  // ... rest unchanged
}

function loadCompatibleReleases(base: Release, additions: readonly Release[]): Release {
  // Validate: all additions are compatible with base
  for (const add of additions) {
    if (add.learningPolicy !== base.learningPolicy) throw Error('Incompatible learning policy');
    if (add.items.some(q => base.items.some(b => b.id === q.id))) throw Error('Item ID collision');
    if (add.targets.some(t => base.targets.some(b => b.id === t.id))) throw Error('Target ID collision');
  }
  
  // Merge: union of items, targets, vocabulary, introductions
  return {
    ...base,
    id: `${base.id}+${additions.map(a => a.id).join('+')}`, // composite ID
    targets: [...base.targets, ...additions.flatMap(a => a.targets)],
    items: [...base.items, ...additions.flatMap(a => a.items)],
    vocabulary: {...base.vocabulary, ...Object.assign({}, ...additions.map(a => a.vocabulary))},
    introductions: {...base.introductions, ...Object.assign({}, ...additions.map(a => a.introductions))},
  };
}
```

#### 2. Remove release mismatch check (`session.ts:72`)
```typescript
// OLD: if (s.releaseId !== r.id) throw Error('Release mismatch');
// NEW: if (!r.id.startsWith(s.baseReleaseId)) throw Error('Incompatible release');
```

The check becomes: **Is the current merged release compatible with this snapshot's base?**

#### 3. Journey definition in content, not code (`journeys.ts`)
```typescript
// Move EXPERIENCE_JOURNEYS from hardcoded array to Release.journeys field
interface Release {
  // ... existing fields
  journeys?: readonly ExperienceJourney[]; // journey definitions from this release
}

// Runtime loads all journeys from merged release
function allJourneys(r: Release): readonly ExperienceJourney[] {
  return r.journeys ?? EXPERIENCE_JOURNEYS; // fallback for legacy releases
}
```

#### 4. Evidence projection stays per-event (`learner-intelligence.ts:547`)
**NO CHANGE NEEDED.** Line 547 already filters `e.releaseId !== r.id`, which now matches the composite ID OR the original release ID of that event. Events stay pinned to their original release ID; projection succeeds if that release is part of the merged set.

Actually, the filter needs refinement:
```typescript
// OLD: if (e.releaseId !== r.id || ...)
// NEW: if (!s.compatibleReleases.includes(e.releaseId) || ...)
```

Events from ANY compatible release in the snapshot's history are eligible.

#### 5. Release integration mechanism (`pipelines/integrate_production.mjs`)
```typescript
// 1. Validate approved production batch is compatible extension
// 2. Create new Release object with ONLY new items (not full re-export)
// 3. Write to _releases/local-context-v2-draft-N/
// 4. Update snapshot.compatibleReleases array: [...existing, 'local-context-v2-draft-N']
// 5. No schema migration, no event rewriting
```

#### 6. UI release loading (`main.ts:16-17`)
```typescript
// OLD: const r = v2 ? experienceRelease : identityRelease;
// NEW:
const baseRelease = v2 ? experienceRelease : identityRelease;
const additions = await loadReleaseAdditions(s.compatibleReleases.filter(id => id !== s.baseReleaseId));
const r = loadCompatibleReleases(baseRelease, additions);
```

Where `loadReleaseAdditions()` fetches compiled JSON from `_releases/*/content.json`.

**Advantages:**
- ✅ Preserves all historical evidence (objection 4)
- ✅ Journey resume uses aggregated demand from all prior releases
- ✅ FSRS state continuous across content additions
- ✅ Single IndexedDB namespace, no fragmentation
- ✅ True additive catalog: old items never mutated
- ✅ Active runs continue seamlessly (compatible check passes)
- ✅ Breaking changes detected and refused (incompatible policy/schema)

**Disadvantages:**
- Requires loading multiple release files (mitigated: only deltas, not full re-exports)
- Composite release ID less human-readable (acceptable: internal implementation detail)
- Cannot rollback to pure base release without clearing compatibleReleases (acceptable: forward-only by design)

**Objection:** "Doesn't this violate immutability if we're merging releases?"
**Answer:** No. Each release file on disk remains immutable. The merge happens at load time in memory. Historical events stay pinned to their original releaseId. Evidence projection respects event origins.

## Selected solution: Approach B with constraints

**Core guarantee:** A release addition is **compatible** if and only if:
1. `learningPolicy` unchanged
2. `schema` version unchanged
3. All `item.id` values distinct from existing items
4. All `target.id` values distinct from existing targets (or exact duplicates with same `isolated`/`pairEligible`)
5. Journey definitions are additions, not replacements (new journey IDs only)

**Breaking changes that force new namespace:**
- Learning policy change (context-v2 → context-v3)
- Schema version increment (1 → 2)
- Item ID collision (attempt to replace existing item)
- Target redefinition (change `isolated` flag for existing target)

**Implementation order:**
1. Add `compatibleReleases` field to Snapshot schema
2. Implement `loadCompatibleReleases()` validation and merge
3. Change session.ts mismatch check to compatibility check
4. Update evidence projection filter to use compatibleReleases array
5. Move journey definitions from code to Release.journeys field
6. Implement release integration script with compatibility validation
7. Update UI to load and merge compatible releases

**Minimal vertical slice revision:**
- Synthetic audit: use actual content, not hardcoded gap
- Manual demand: single demand JSON (unchanged)
- Planning: generate one production order (unchanged)
- Authoring: one new journey variant (3 items: open/help/close)
- Review: owner manual approval (unchanged)
- **Integration: create draft-2 as compatible addition to draft-1**
- **Runtime test: load merged release, confirm new journey eligible, journey resume verified with synthetic state from draft-1**

## Acceptance criteria

### Test 1: Compatible addition accepted
**Given:** Base release `draft-1` with 2 get-a-drink journeys; approved production creates `draft-2` with 1 new journey (restaurant context)  
**When:** `integrate_production.mjs` runs  
**Then:** `draft-2` written to disk; compatibility validation passes; `draft-2` contains ONLY 3 new items (not full re-export)

### Test 2: Incompatible addition rejected
**Given:** Base release `draft-1` with `learningPolicy: 'context-v2'`; production attempts `draft-2` with `learningPolicy: 'context-v3'`  
**When:** `integrate_production.mjs` runs  
**Then:** Integration aborted; error: "Incompatible learning policy change"; no files written

### Test 3: Historical evidence preserved across addition
**Given:** Learner snapshot with baseReleaseId='draft-1', 5 observations on get-a-drink journeys; `draft-2` integrated  
**When:** Snapshot updated to compatibleReleases=['draft-1','draft-2']; `projectLearner()` called  
**Then:** All 5 historical observations included in skill projection; no events rewritten

### Test 4: Journey resume with new variant
**Given:** Learner exhausted 2 get-a-drink variants in draft-1 (café, home); `draft-2` adds restaurant variant  
**When:** `selectExperience()` called with merged release  
**Then:** get-a-drink journey eligible; restaurant variant selected; journey not suspended

### Test 5: Active run continuity
**Given:** Learner mid-session on draft-1 journey; `draft-2` integrated; snapshot updated  
**When:** `start()` called with merged release (draft-1+draft-2)  
**Then:** Compatibility check passes (merged ID starts with baseReleaseId); session continues; no "Release mismatch" error

### Test 6: FSRS state continuous
**Given:** Learner has FSRS cards for 10 items from draft-1; `draft-2` adds 3 new items  
**When:** Merged release loaded; scheduler called  
**Then:** 10 existing cards retain their state/due dates; 3 new items treated as new cards; no baseline reset

### Test 7: Breaking change detection
**Given:** Attempt to integrate draft-2 with item ID collision (reuses 'life-water-home-open' from draft-1)  
**When:** Compatibility validation runs  
**Then:** Validation fails; error: "Item ID collision"; integration aborted; draft-1 unchanged

### Test 8: Item reference integrity
**Given:** draft-2 adds journey referencing item 'life-water-restaurant-open'; that item included in draft-2  
**When:** Merged release validated  
**Then:** All journey.opening/support/closing IDs resolve to items in merged set; validation passes

### Test 9: Evidence projection respects event origins
**Given:** 3 events from draft-1, 2 events from draft-2; merged release loaded  
**When:** `eligibleObservations()` called  
**Then:** All 5 events included (compatibleReleases contains both); line 547 filter allows events where `compatibleReleases.includes(e.releaseId)`

### Test 10: Demand satisfaction tracking
**Given:** Coverage gap identified in draft-1; production order created; draft-2 integrated with 1 new journey addressing that gap  
**When:** Telemetry checks gap satisfaction  
**Then:** Gap marked as satisfied; order linked to draft-2 release; no new demand emitted for that goal

## Remaining design questions

### Q1: How are journey definitions distributed?
**Option A:** Keep in code (journeys.ts) until corpus-driven expansion (X1 gate)  
**Option B:** Move to Release.journeys field immediately in minimal slice  

**Recommendation:** Option B. Journey definitions ARE content, not code. Production engine creates new journeys; they must live in releases, not TypeScript arrays. Minimal slice proves this by adding one journey to draft-2.

**Implementation:** Extend Release interface; compile journeys from JSON source; runtime loads from release; fallback to EXPERIENCE_JOURNEYS for legacy releases without journeys field.

### Q2: What if learner wants to drop a compatible release?
**Use case:** draft-2 added low-quality content; learner wants to revert to draft-1 only.

**Answer:** Not supported in initial design. `compatibleReleases` is append-only. Removing an entry would invalidate events referencing that releaseId, breaking evidence integrity.

**Future consideration:** If needed, add `disabledReleases` array. Events from disabled releases remain in history but excluded from evidence projection and adaptive selection. Never delete; only hide.

### Q3: How does this interact with corpus gate (gate 3)?
**Scenario:** Corpus analysis (gate 3) produces aggregate statistics. Do these go in a release?

**Answer:** No. Corpus statistics are *inputs* to production planning, not runtime content. They live in `pipelines/01_corpus/output/` and inform Stage 2 (production planning). The *results* of that planning—approved context frames—go into draft-N releases.

### Q4: What about audio integration (owner-managed)?
**Scenario:** draft-1 has text-only items; owner generates audio; draft-2 adds audioPath/recordingId to SAME items.

**Problem:** This IS a mutation of existing items (item ID collision), violating compatibility.

**Solution:** Audio additions are **not content releases**. They are *patches* to the base release file on disk. Owner edits `_releases/local-context-v2-draft-1/content.json` directly, adding audioPath/voice/recordingId fields. No new draft-N created. Immutability applies to *textual content and communicative intent*, not to audio file paths (which are metadata for existing items).

**Constraint:** Audio patches require re-validation of the patched release. If validation fails (e.g., broken audioPath), runtime refuses to load that release until fixed.

### Q5: Does merging releases affect bundle size?
**Analysis:** 
- draft-1: 150 items → ~50KB JSON
- draft-2 (addition): 3 items → ~1KB JSON
- Merged in-memory: 153 items

**Verdict:** Negligible. Each delta is small. Only active profile loads merged release. Build-time compilation can optimize (tree-shake unused imports, compress JSON).

**Optimization:** Lazy-load release additions. Load baseRelease immediately; fetch compatibleReleases on-demand when first needed (e.g., when starting a session). This keeps initial page load fast.

## Implementation estimate

Stage A revised (minimal slice with compatible extension):

| Task | Estimate | Dependency |
|------|----------|------------|
| Add compatibleReleases to Snapshot schema | 0.5 days | None |
| Implement loadCompatibleReleases() with validation | 1 day | Schema change |
| Update session.ts compatibility check | 0.5 days | Load function |
| Update evidence projection filter | 0.5 days | Schema change |
| Move journeys to Release.journeys field | 1 day | None |
| Implement integration script with compatibility check | 1 day | Load function |
| Minimal slice: derive coverage gap from actual content | 0.5 days | None |
| Minimal slice: author 1 new journey (3 items) | 0.5 days | Journeys in release |
| Minimal slice: integrate as draft-2 compatible addition | 0.5 days | Integration script |
| Minimal slice: synthetic test with merged release | 1 day | All above |
| Write 10 acceptance tests | 1 day | Implementation complete |

**Total: 8 days** (was 2-3 days with flawed design)

**Critical path:** Schema → Load function → Integration script → Minimal slice test

## Summary

**Disagreement with original design:** The claim that "IndexedDB continuity is preserved by releaseId filtering" is architecturally false. Runtime enforces release ID matching, excluding cross-release evidence.

**Selected solution:** Compatible extension within single namespace. Releases are additive deltas merged at load time. Compatibility constraints enforced; breaking changes force new namespace.

**Resolved contradictions:**
- ✅ Historical evidence preserved (all events in compatibleReleases array eligible)
- ✅ FSRS state continuous (no baseline reset)
- ✅ Active runs resume seamlessly (compatibility check instead of exact match)
- ✅ Journey exhaustion detection uses full history (not just current release)
- ✅ Demand aggregation spans all releases (objection 2 requirement)

**Remaining blockers after this resolution:**
1. Review capacity baseline unknown (unchanged from original)
2. Opt-in mechanism for new releases → **RESOLVED:** automatic compatible merge, no opt-in needed
3. Minimal slice dependency → **REVISED:** 8 days with architectural additions

**Breaking changes requiring new design:**
- Learning policy change (context-v2 → context-v3)
- Schema migration (1 → 2)
- Item/target redefinition

These would require Approach A (new namespace) or explicit migration logic (out of scope for initial production engine).
