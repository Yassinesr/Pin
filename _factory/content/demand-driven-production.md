# Demand-driven context production engine

**Governing criterion:** Does this make something the learner previously couldn't understand or use become genuinely accessible?

Approved 2026-12-06. Revised 2026-12-06 after objection review. Design rationale for a unified production mechanism that translates observed aggregate learner barriers into reviewed contextual content, supporting adaptive learning from absolute beginners through experienced learners without exhausting available practice.

## Problem

Current state (commit 9859422):
- Eight practical-v2 journey variants insufficient for sustained adaptive learning
- Runtime suspends exhausted journeys instead of requesting new alternatives
- Demand records emitted (`learning_system_v2.mjs:74,80`) but no production pipeline
- Slot substitutions within frames do not constitute meaningful contextual diversity
- Corpus statistics remain optional until gate 3 passes
- **No proactive coverage auditing:** System discovers content shortages reactively after learner exhaustion

**Previously inaccessible:** A beginner exhausts two "get-a-drink" variants and has no reachable alternative contexts targeting the same practical goal. The adaptive system suspends that goal permanently, even though the learner needs more supported practice before independent transfer.

**Newly accessible:** Proactive coverage audit identifies missing diversity groups and practical capabilities before learners encounter them. When aggregated evidence (not individual errors) shows structural gaps, the system produces bounded alternatives with explicit barrier→intervention→evidence chains, routes them through linguistic review with deduplication, and returns approved content to new immutable releases—preserving IndexedDB continuity and existing learner state.

## Architecture decision

**Selected approach:** Proactive auditing + aggregated demand-driven production with fail-closed gates

### Four alternatives considered

1. **Runtime generative assessment** — Generate new contexts on-demand during learning sessions  
   ❌ **Rejected:** Violates immutable item versions, review-before-activation policy, voice separation (D26, D29, 30). No linguistic approval gate. Assessment leakage risk.

2. **Unbounded batch expansion** — Pre-generate thousands of slot-substituted variants per frame  
   ❌ **Rejected:** Slot substitutions within one frame do not provide meaningful contextual diversity (context-production.md:5). Creates review bottleneck without addressing actual learner barriers. Wastes review time on variants the learner may never need.

3. **Individual reactive production** — Each learner error triggers bespoke content  
   ❌ **Rejected (objection 2):** Individual errors are noisy signals. Privacy violation if individual sessions tracked for content decisions. Cannot distinguish learner uncertainty from actual content gap. Wastes review effort on potentially spurious demands.

4. **Proactive audit + aggregated demand-driven production** — Audit coverage upfront, aggregate runtime signals across anonymized sessions, produce only structurally justified content  
   ✅ **Selected:** Discovers gaps before learners encounter them. Aggregation filters noise and preserves privacy. Review effort focused on structural coverage, not individual errors. Preserves immutable versions, evidence integrity, IndexedDB continuity.

## Production pipeline

### Stage 0: Proactive coverage audit (offline, before any learner sessions)

**Objection 1 response:** Do not wait for reactive demand. Audit structural gaps upfront.

**Input:** Current content release, learning policy spec, journey definitions  
**Output:** Coverage gap report with structural justifications

**Audit dimensions:**
1. **Diversity group coverage** — Each practical journey goal needs ≥3 distinct diversity groups (line 80 threshold). Count current groups per goal. Flag goals with <3 groups.
2. **Construction path completeness** — Each grammar construction needs: contextual encounter → guided construction → unfamiliar transfer. Flag missing stages.
3. **Support burden analysis** — For each sense, audit: how many required dependencies? Are dependency paths available from zero knowledge? Flag unmet prerequisites.
4. **Modality coverage** — Written contexts exist; audio pending owner generation. Document audio gaps (not production-blocking).
5. **Sense distribution** — Are 3,000-character statistical inventory targets covered by any contextual use? Flag high-frequency characters/words with zero context appearances.

**Gap justification schema:**
```typescript
interface CoverageGap {
  kind: 'diversity' | 'construction-path' | 'prerequisite' | 'inventory';
  capability: string; // practical capability this enables
  barrier: string; // what prevents learner access now
  intervention: string; // what production would provide
  evidence: string; // how we'd observe independent use
  affectedJourneys: string[]; // which journey goals blocked
  priority: 'blocking' | 'beneficial' | 'future';
}
```

**Example gap record:**
```json
{
  "kind": "diversity",
  "capability": "Request a drink in multiple social contexts",
  "barrier": "Only 2 diversity groups exist (café, home). System suspends after both exhausted.",
  "intervention": "Add 1-2 new scenes (restaurant, workplace) with distinct communicative nuances",
  "evidence": "Learner successfully requests drink in unfamiliar fourth context without hints",
  "affectedJourneys": ["get-a-drink"],
  "priority": "blocking"
}
```

**Output:** `pipelines/02_content/output/coverage_audit_YYYY-MM-DD.json`

**Files:** `pipelines/audit_coverage.mjs` (new)

### Stage 1: Aggregate demand identification (runtime telemetry → offline aggregation)

**Objection 2 response:** No individual learner triggers production. Aggregate anonymized signals; require structural patterns.

**Input:** Anonymized telemetry from learning sessions (no PII, session IDs hashed)  
**Output:** Aggregated demand signals with statistical confidence

**Runtime telemetry (append-only, privacy-preserving):**
```typescript
interface AnonymizedSignal {
  timestamp: string;
  sessionHash: string; // one-way hash, not reversible
  signal: 'journey-suspended' | 'low-diversity' | 'grammar-unavailable';
  goal?: string;
  constructionId?: string;
  diversityGroups: number; // count only, not which ones
}
```

**Aggregation logic (offline batch, weekly):**
1. Group signals by (goal, constructionId, signal type)
2. Count occurrences across distinct session hashes
3. Require ≥5 distinct sessions before treating as structural gap (noise filter)
4. Cross-reference with Stage 0 audit: if audit already identified this gap, increase priority
5. Discard signals that don't match audit-identified structural gaps (individual noise)

**Aggregated demand record:**
```typescript
interface AggregatedDemand {
  kind: 'journey-exhaustion' | 'diversity-gap' | 'construction-gap';
  capability: string; // from coverage audit
  barrier: string;
  intervention: string;
  evidence: string;
  sessionCount: number; // how many distinct learners hit this
  auditConfirmed: boolean; // matches Stage 0 structural gap?
  priority: 'blocking' | 'beneficial' | 'future';
  aggregatedAt: string;
}
```

**Privacy guarantee:** No individual learner state, responses, or timing patterns stored. Only aggregate counts and predefined gap categories.

**Output:** `pipelines/02_content/output/demand_aggregate_YYYY-MM-DD.json`

**Files:** `pipelines/aggregate_demand.mjs` (new); `packages/learning-engine/telemetry.ts` (minimal append-only logger)

### Stage 2: Production planning with deduplication (offline)

**Objection 3 response:** Deduplicate demands, prioritize by review effort vs. learner impact, reuse reviewed frames aggressively.

**Input:** Coverage audit gaps, aggregated demand, existing approved+pending frames, production history  
**Output:** Prioritized, deduplicated production work orders

**Deduplication logic:**
1. **Check existing approved content:** Does an approved frame already address this capability with different slots? If yes, mark as "reuse-with-substitution" (batch approval path, see Stage 4).
2. **Check pending review queue:** Is this gap already in linguistic review? If yes, skip new authoring.
3. **Check rejected history:** Was similar order previously rejected? If yes, require manual override with justification.
4. **Merge overlapping demands:** If two demands share 80%+ of (capability, barrier, intervention), merge into single order.

**Prioritization (objection 3 - review effort vs. impact):**
```
score = (sessionCount * 10) + (auditConfirmed ? 50 : 0) - (reviewEffort * 5)
where reviewEffort = 1 (slot reuse) | 5 (new frame, existing scene) | 10 (new scene)
```

Sort by score descending. Take top N where cumulative review effort ≤ capacity budget.

**Review capacity model:**
- Slot substitution within reviewed frame: ~5 min per batch (single semantic check)
- New frame, existing scene type: ~20 min (full linguistic + pragmatic review)
- New scene type: ~40 min (requires new diversity group validation, social appropriateness check)

**Production batch size:** Target 2-3 hours total review effort per batch (~6-8 new frames OR ~30 slot reuse batches OR mix).

**Work order schema (unchanged from before, but now with deduplication metadata):**
```typescript
interface ProductionOrder {
  id: string;
  demands: string[]; // aggregated demand IDs this addresses
  capability: string;
  barrier: string;
  intervention: string;
  expectedEvidence: string; // ← objection 5: explicit evidence chain
  reuseFrameId?: string; // if slot substitution reuse
  newIntent?: string; // if new frame needed
  newScene?: string;
  construction: string;
  targetSenses: string[];
  semanticConstraints: {slotName: string; role: string; domain: string; values: string[]}[];
  supportBudget: {senses: number; grammar: number; characters: number};
  diversityFrom: string[];
  priority: number;
  reviewEffort: number; // estimated minutes
  deduplicationStatus: 'unique' | 'reuse-approved' | 'merged' | 'pending-review' | 'rejected-similar';
  createdAt: string;
}
```

**Output:** `pipelines/02_content/output/production_orders_YYYY-MM-DD.json`

**Files:** `pipelines/production_planner.mjs` (revised with deduplication)

### Stage 3: Frame authoring and generation (offline, human-supervised)

**Input:** Production work orders  
**Output:** Draft context frames with bounded variants

**Mechanism:**
1. Author reviews work order and writes new frame JSON:
   - Explicit communicative intent (request, refusal, clarification, suggestion, etc.)
   - Token sequence with sense IDs and semantic slots
   - Slot role and allowed sense values (from reviewed inventory)
   - Translation template with named placeholders
   - Target IDs, scene, construction, diversity group label
   - Support path annotations (which senses/grammar introduced where)

2. Run existing `compile_contexts_*.mjs` to generate bounded variants
3. Validate: no duplicate sentences, all references resolve, token reconstruction exact, support burden within order budget

**Author responsibility:**
- Semantic coherence: slot values must fit the communicative intent
- Pragmatic naturalness: appropriate for the described scenario
- Diversity: genuinely different use of the target, not cosmetic variation
- Dependencies: support path exists from zero knowledge or specified prerequisites

**Existing validation:** Already implemented in `context_core.mjs`, `context_refined.mjs`  
**New validation:** Check alignment with production order constraints (target inclusion, support budget, diversity from existing groups)

**Files:** Extend `scripts/compile_contexts_refined.mjs` with order-aware validation; `pipelines/validate_production.mjs` (new)

### Stage 4: Linguistic review (human gate)

**Input:** Generated context variants, production order rationale  
**Output:** Review decisions with approval/rejection + notes

**Review checklist (per existing content gates):**
- Senses accurate and contextually appropriate?
- Construction natural, not textbook-only?
- Sentence coherent and pragmatically fitting for scenario?
- Translation natural English, not word-for-word?
- Pinyin correct (tones, sandhi, polyphone contexts)?
- Diversity group genuinely distinct from existing groups?
- Support path valid (prerequisites introduced)?

**Batch approval:** Allowed only for demonstrably invariant slot substitutions within single already-reviewed frame. New frames and new intents require individual review.

**Review tracking:** Extend existing `pipelines/02_content/source/context_review.tsv` schema:
```
productionOrderId | contextId | sha256 | decision | reviewer | date | notes | checklist
```

**Files:** Extend existing review import in `compile_contexts_refined.mjs`

### Stage 5: Release integration (automated with manual trigger)

**Objection 4 response:** Explicitly preserve IndexedDB continuity and existing learner state.

**Input:** Approved production batch, existing release  
**Output:** New immutable content release with version increment

**Mechanism:**
1. Assign immutable item IDs using existing convention: `life-{journey}-{intent}-{group}-{n}`
2. Increment release version: `local-context-v2-draft-2` → `draft-3`
3. Add approved contexts to release manifest (new items only, no mutations)
4. Preserve ALL prior release versions unchanged on disk
5. Update content index: sense coverage, diversity group counts, journey member lists
6. Run full content validation: `npm run test:content`
7. Generate release manifest with review hashes

**IndexedDB continuity guarantees (objection 4):**
- Learner events store `releaseId` (see `learner-intelligence.ts:547`): old events remain pinned to old release IDs
- New release creates new `releaseId` string; does NOT mutate old release
- Learner state schema unchanged: no migration needed
- Active sessions continue with their pinned release until learner explicitly opts into new release OR starts new run
- Evidence projection (line 547) filters by `e.releaseId === r.id`, so old evidence never mixes with new content
- Item IDs in new release do NOT collide with item IDs in old releases (family namespace enforced per release)

**Release policy:**
- New contexts added to `practice` bank only
- No automatic activation: learner must opt into new release or start new run
- Old runs continue on pinned release (no retroactive content changes)
- Family IDs remain distinct within each release (no assessment leakage)
- Voice assignments: practice items use A/B, never C (D26)

**Breaking change detection:** If schema migration required, abort integration and escalate to manual review.

**Files:** `pipelines/integrate_production.mjs` (new), extend `compile_contexts_refined.mjs` output

### Stage 6: Adaptive integration (runtime)

**Input:** New release with expanded content  
**Output:** Resume suspended journeys, populate new diversity groups

**Mechanism:**
1. Load new release metadata (no breaking changes to learner state schema)
2. Re-evaluate suspended journeys: check if new diversity groups available
3. Update journey variant eligibility (more alternatives now available)
4. Continue adaptive selection with expanded context bank
5. Track which demands were satisfied by which production orders (telemetry)

**Preserves:**
- Immutable event history (no observation changes)
- Existing evidence and skill state (no recalculation)
- Assessment policy (24-cap, four-prompt spacing, incomplete-set exclusion)
- FSRS scheduling state (new content treated as new cards)

**Files:** Extend `packages/learning-engine/content.ts` to load versioned releases; `packages/learning-engine/demand.ts` for satisfied-demand tracking

## Data contracts

### Demand record storage
**Location:** `_data/demand/YYYY-MM-DD_demand.jsonl` (append-only daily log)  
**Schema:** One JSON object per line, `ContentDemand` type  
**Retention:** Keep all demand records for production planning and analysis

### Production order storage
**Location:** `_data/production/orders/order-YYYY-MM-DD-NNN.json`  
**Schema:** `ProductionOrder` type  
**Status transitions:** draft → generated → review → approved/rejected

### Generated frames
**Location:** `content/production_frames_YYYY-MM-DD.json` (working directory)  
**Schema:** Same as existing `context_frames_refined.json`  
**Compilation:** Use existing `compile_contexts_refined.mjs`

### Review decisions
**Location:** `pipelines/02_content/source/production_review_YYYY-MM-DD.tsv`  
**Schema:** Extend existing review tracking format  
**Import:** Via `--reviews` flag in compilation script

### Integrated releases
**Location:** `_releases/local-context-v2-draft-N/`  
**Schema:** Existing `Release` type from `content.ts`  
**Versioning:** Immutable; new version for each integration

## Failure handling

**Demand emission fails:** Log error, continue session without new content. Demand record written to error log for manual review.

**Production planning fails:** No new orders created. Existing approved content remains available. Manual intervention required.

**Frame generation fails validation:** Author notified with specific validation errors. No contexts added to review queue until validation passes.

**Review rejects frame:** Mark production order as rejected, record reason. Update planning heuristics to avoid similar future attempts. Demand remains unsatisfied; may trigger alternative production approach.

**Integration fails validation:** Abort release creation. No runtime changes. Fix validation errors and retry.

**Runtime fails to load new release:** Fall back to previous release version. Log error. Learner sessions continue on stable release.

## Invariants

1. **Immutable evidence:** No demand, production, or integration step ever mutates existing learner observations or skill state
2. **Review before activation:** No context reaches practice bank without linguistic review approval
3. **Version isolation:** Each release is immutable; changes create new versions
4. **Family separation:** New contexts get distinct family IDs (no assessment leakage)
5. **Voice separation:** Practice A/B, check C reserved (never mixed)
6. **Assessment policy preserved:** 24-cap, four-prompt spacing, incomplete-set exclusion unchanged
7. **Fail-closed:** Every gate rejects on error rather than passing unvalidated content

## Minimal vertical slice (proof of loop before scaling)

**Goal:** Prove the production loop end-to-end with smallest implementable scope. No human trials; synthetic learner profiles only.

**Scope:** Single journey goal (get-a-drink), single diversity gap (need third group), one new frame, simplified review gate.

**Slice steps:**
1. **Synthetic audit:** Hardcode coverage gap: "get-a-drink has 2 groups (café, home), needs 3"
2. **Manual demand:** Create single demand JSON file (no runtime instrumentation yet)
3. **Planning:** Generate one production order for "get-a-drink in restaurant context"
4. **Authoring:** Write one frame JSON with 2-3 slot values (beverage variations)
5. **Review:** Owner manually approves in TSV (no review tooling yet)
6. **Integration:** Run script to create `local-context-v2-draft-4` with one new context
7. **Runtime test:** Synthetic learner state (exhausted café + home) loads new release, confirms third diversity group available, journey no longer suspended

**Files touched:**
- `pipelines/02_content/output/manual_demand.json` (fixture)
- `pipelines/production_planner.mjs` (minimal: one order from one demand)
- `content/production_frames_manual.json` (one frame)
- `pipelines/02_content/source/manual_review.tsv` (one approval)
- `pipelines/integrate_production.mjs` (version increment + validate)
- `tests/production_vertical_slice.test.mjs` (synthetic learner, load new release, confirm eligibility)

**Success criteria:**
- New release created with incremented version ID
- One new practice item with distinct diversity group
- Synthetic learner state shows journey resume (not suspended)
- All existing items unchanged (immutability verified)
- `npm run test:content` passes with new release

**Timeline:** 2-3 days to implement minimal slice; demonstrates loop before committing to full instrumentation infrastructure.

**Objection response:** Proves capability→intervention→evidence chain with concrete example; validates IndexedDB continuity with actual learner state fixture; confirms review gate enforcement.

## Implementation stages

### Stage A: Proactive coverage audit + minimal slice (2–3 days)

- [ ] Create `pipelines/audit_coverage.mjs` with structural gap detection
- [ ] Audit diversity group counts per journey goal
- [ ] Audit construction path completeness (encounter → guided → transfer)
- [ ] Generate `CoverageGap` records with capability/barrier/intervention/evidence chains
- [ ] Implement minimal vertical slice (see above) to prove loop
- [ ] Add `npm run audit:coverage` command
- [ ] Tests: Gap detection logic, diversity counting, construction path validation
- [ ] **Acceptance:** Audit identifies missing diversity groups; vertical slice demonstrates demand→review→integration→runtime with synthetic learner

### Stage B: Anonymized telemetry + aggregation (2–3 days)

- [ ] Create `packages/learning-engine/telemetry.ts` with privacy-preserving signal logging
- [ ] Extend `experience-policy.ts:selectExperience()` to emit anonymized signals (session hash only, no PII)
- [ ] Create `pipelines/aggregate_demand.mjs` to batch-process signals
- [ ] Implement ≥5-session threshold filter (noise rejection)
- [ ] Cross-reference runtime signals with audit-identified gaps
- [ ] Add `npm run demand:aggregate` command
- [ ] Tests: Signal anonymization, aggregation thresholds, audit cross-reference
- [ ] **Acceptance:** Synthetic multi-session telemetry aggregated; structural gaps prioritized over individual noise

### Stage C: Production planning with deduplication (2–3 days)
### Stage C: Production planning with deduplication (2–3 days)

- [ ] Create `pipelines/production_planner.mjs` with deduplication logic
- [ ] Check existing approved frames for reuse opportunities (slot substitution path)
- [ ] Check pending review queue before creating duplicate orders
- [ ] Merge overlapping demands (80%+ similarity)
- [ ] Implement review effort scoring: sessionCount * impact - reviewEffort * cost
- [ ] Enforce review capacity budget (2-3 hours per batch)
- [ ] Add `npm run production:plan` command
- [ ] Tests: Deduplication detection, reuse identification, priority scoring, capacity enforcement
- [ ] **Acceptance:** Planner reuses approved frames where possible; generates minimal new-frame orders; respects review capacity budget
### Stage D: Frame authoring and validation (3–4 days)

- [ ] Extend `compile_contexts_refined.mjs` to validate against production orders
- [ ] Create `pipelines/validate_production.mjs` for order-alignment checks
- [ ] Implement capability/barrier/intervention/evidence validation (objection 5)
- [ ] Author 2–3 example production frames addressing documented demands
- [ ] Generate variants and validate: no duplicates, references resolve, support budget respected
- [ ] Add `npm run production:validate` command
- [ ] Tests: Frame validation, support budget enforcement, diversity check, evidence chain completeness
- [ ] **Acceptance:** Production frames compile successfully with explicit capability justifications; validation confirms order alignment; no duplicate sentences

### Stage E: Review integration (1–2 days)
### Stage E: Review integration (1–2 days)

- [ ] Extend review tracking schema in `pipelines/02_content/source/`
- [ ] Implement review import for production contexts
- [ ] Enforce batch-approval restriction: only for demonstrably invariant slot substitutions
- [ ] Add review status to production order tracking
- [ ] Create review report: pending/approved/rejected counts, estimated hours
- [ ] Add `npm run production:review-status` command
- [ ] Tests: Review import, status tracking, batch approval constraints, individual-review enforcement
- [ ] **Acceptance:** Approved production contexts marked for integration; rejected contexts excluded; batch approval limited to slot reuse only; review manifest complete

### Stage F: Release integration with IndexedDB continuity (2–3 days)
- [ ] Create `pipelines/integrate_production.mjs`
- [ ] Implement immutable release versioning (new `releaseId`, preserve old)
- [ ] Verify IndexedDB schema unchanged (no migration needed)
- [ ] Add approved production contexts to new release version
- [ ] Preserve all prior releases unchanged on disk
- [ ] Implement breaking-change detection (abort if schema migration required)
- [ ] Run full content validation on integrated release
- [ ] Add `npm run production:integrate` command
- [ ] Tests: Version increment, IndexedDB continuity, immutability, family ID uniqueness, evidence isolation by releaseId
- [ ] **Acceptance:** New release version created; prior releases unchanged; existing learner sessions continue on pinned release; `npm run test:content` passes; evidence projection confirmed isolated per release

### Stage G: Runtime integration (2–3 days)
### Stage G: Runtime integration (2–3 days)
- [ ] Extend `content.ts` to load versioned releases by ID
- [ ] Update journey eligibility to recognize new diversity groups
- [ ] Re-enable suspended journeys when new variants available
- [ ] Track satisfied gaps (which orders addressed which audit/demand records)
- [ ] Add telemetry: gap→order→approval→integration→usage
- [ ] Implement opt-in mechanism for learners to adopt new release
- [ ] Tests: Release loading, journey resume, satisfied-gap tracking, opt-in flow
- [ ] **Acceptance:** Browser tests show suspended journey resumed after new content integrated; gap-satisfaction telemetry recorded; existing sessions continue on old release until opt-in

### Stage H: End-to-end validation (1–2 days)
- [ ] Run full pipeline: audit → telemetry → aggregation → planning → authoring → review → integration → runtime
- [ ] Verify exhausted journey resumes after production cycle
- [ ] Confirm immutable evidence preserved throughout
- [ ] Validate no assessment leakage (family IDs distinct per release)
- [ ] Document production SLAs: gap→delivery timeline
- [ ] Update roadmap with production gate status
- [ ] **Acceptance:** Full production cycle demonstrated with synthetic multi-session telemetry; learner continues adaptive learning with new content; all gates passed; IndexedDB continuity verified

**Total estimate:** 15–22 days for complete pipeline implementation (includes 2-3 day vertical slice proving loop first)

## Acceptance tests

### Test 1: Coverage gap detection (proactive)
**Given:** Existing release has 2 "get-a-drink" diversity groups  
**When:** `audit_coverage.mjs` runs  
**Then:** Gap record emitted: `{capability: 'order common drinks in restaurant', barrier: 'only 2 contexts, need 3+ for sustained practice', intervention: 'add restaurant ordering frame', evidence: 'unaided success on fourth+ restaurant encounter'}`

### Test 2: Anonymized telemetry aggregation
**Given:** 7 synthetic sessions hit "get-a-drink" exhaustion; 2 sessions hit "ask-directions" exhaustion  
**When:** `aggregate_demand.mjs` runs with threshold=5  
**Then:** "get-a-drink" gap promoted to priority queue; "ask-directions" filtered out as noise

### Test 3: Deduplication and reuse detection
**Given:** Existing approved frame "我想喝茶" (slot: 茶/咖啡/水); new gap requires "order juice"  
**When:** `production_planner.mjs` runs  
**Then:** Order marked as "reuse-approved" (add 果汁 slot value to existing frame), not new authoring

### Test 4: Capability justification validation
**Given:** Production order without explicit `expectedEvidence` field  
**When:** `validate_production.mjs` runs  
**Then:** Validation fails with error: "missing evidence chain in production order"

### Test 2: Production planning
**Given:** Demand log with 3 journey-exhaustion records for "get-a-drink"  
**When:** `npm run production:plan` executes  
**Then:** Production order created with new scene/intent distinct from existing variants, support budget within policy, priority 0

### Test 3: Frame validation
**Given:** Authored production frame targeting "get-a-drink" with new scene  
**When:** Frame compiled with `compile_contexts_refined.mjs`  
**Then:** Validation passes, no duplicate sentences, all sense IDs resolve, support burden within order budget, diversity group distinct from existing

### Test 4: Capability justification validation
**Given:** Production order without explicit `expectedEvidence` field  
**When:** `validate_production.mjs` runs  
**Then:** Validation fails with error: "missing evidence chain in production order"

### Test 5: Review integration
**Given:** Reviewer approves production frame with checklist complete  
**When:** Review imported with `--reviews` flag  
**Then:** Production order status → approved, contexts marked for integration, review hash recorded

### Test 6: IndexedDB continuity
**Given:** Existing learner state with `releaseId: 'local-context-v2-draft-2'`, observations and skill state  
**When:** New release `draft-3` integrated, learner session continues  
**Then:** Old observations remain pinned to `draft-2`; new content only available after opt-in; evidence projection filters by `releaseId`; no schema migration

### Test 7: Release integration
**Given:** Reviewer approves production frame with checklist complete  
**When:** Review imported with `--reviews` flag  
**Then:** Production order status → approved, contexts marked for integration, review hash recorded

### Test 7: Release integration
**Given:** Approved production contexts for "get-a-drink" journey  
**When:** `npm run production:integrate` runs  
**Then:** New release version created (`draft-3`), approved contexts added, prior `draft-2` unchanged on disk, `npm run test:content` passes

### Test 8: Runtime resume with opt-in
### Test 8: Runtime resume with opt-in
**Given:** Learner had "get-a-drink" suspended (exhausted), new release `draft-3` integrated  
**When:** Learner opts into new release OR starts new session with `draft-3`  
**Then:** `selectExperience()` returns "get-a-drink" recommendation with new variant from draft-3, journey no longer suspended

### Test 9: Evidence preservation
### Test 9: Evidence preservation
**Given:** Learner has existing observations before production cycle  
**When:** New content integrated and runtime resumed with opt-in  
**Then:** All prior event IDs, outcomes, skill state unchanged; new contexts treated as unexposed; FSRS state preserved

### Test 10: Family isolation
**Given:** Original "get-a-drink" contexts in families `life-water-home`, `life-water-cafe`  
**When:** New production contexts integrated  
**Then:** New contexts have distinct family IDs, no family crosses practice/check banks

## Limitations and safeguards

**Not claims of mastery:** Additional practice contexts provide more opportunities for supported practice and gradual familiarization. They do not automatically confer independent transfer capability or prove real-life communicative competence. Assessment remains limited to completed independent check sets per existing policy.

**Not automatic linguistic approval:** Production generates draft contexts only. Human linguistic review is required before any content reaches the practice bank. No LLM generation bypasses this gate.

**Not unlimited scale:** Production targets 1–3 new frames per demand cycle (roughly 10–30 total contexts per batch). Review capacity is the deliberate bottleneck. Corpus-scale expansion remains a separate gate (X0/X1 in roadmap).

**Not retroactive:** Existing learner runs continue on their pinned release version. New content does not alter past observations or retroactively change skill state.

**Not free of author error:** Frame authoring is human-supervised. Linguistic review catches semantic/pragmatic errors, but no process guarantees pedagogical optimality or learner preference. Early evaluation (G-E) remains blocked until owner authorization.

**Corpus statistics optional:** Production can operate with reviewed sense inventory alone until corpus gate (gate 3) passes. Corpus statistics improve slot value selection but are not prerequisites.

**Audio remains owner-managed:** Audio production is a separate gate per existing policy (D07). Text-only production unblocked.

## Governing criterion application

**Previously inaccessible:** Learner repeatedly struggles with a practical goal (e.g., "get-a-drink") and exhausts available practice variants. Adaptive system suspends that goal permanently, leaving the learner without further supported practice opportunities before independent assessment.

**Newly accessible:** System identifies the specific barrier (exhausted diversity, insufficient support paths, missing constructions), generates bounded offline alternatives with explicit semantic constraints and author review, and returns approved content to adaptive runtime. Learner continues supported practice with genuinely diverse contexts until ready for delayed independent application.

**Mechanism:** Demand-driven production pipeline with six stages: runtime demand identification → offline planning → human-supervised authoring → linguistic review → versioned release integration → adaptive resume. Preserves immutable evidence, review gates, and assessment policy throughout.

**Evidence:** Measured by production pipeline telemetry (demand→order→approval→integration→usage) and adaptive runtime outcomes (suspended journeys resumed, diversity group coverage increased, learner progresses to closing success). No claim of independent transfer or real-life competence from additional practice alone.

**Safeguards:** Fail-closed gates at every stage. Human linguistic review required before activation. Immutable releases and event history preserved. No retroactive changes to learner state. Assessment policy (24-cap, four-prompt spacing, incomplete-set exclusion) unchanged. No runtime generative content. Corpus statistics optional until verified.

**Limitations:** Additional practice contexts support gradual familiarization, not guaranteed mastery. Author capacity is deliberate bottleneck. Early learner trials remain blocked (G-E gate). Real-life communicative competence requires independent delayed transfer, not repeated supported practice.
