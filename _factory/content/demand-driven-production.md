# Demand-driven context production engine

**Governing criterion:** Does this make something the learner previously couldn't understand or use become genuinely accessible?

Approved 2026-12-06. Design rationale for a unified production mechanism that translates observed learner barriers into reviewed contextual content, supporting adaptive learning from absolute beginners through experienced learners without exhausting available practice.

## Problem

Current state (commit 9859422):
- Eight practical-v2 journey variants insufficient for sustained adaptive learning
- Runtime suspends exhausted journeys instead of requesting new alternatives
- Demand records emitted (`learning_system_v2.mjs:74,80`) but no production pipeline
- Slot substitutions within frames do not constitute meaningful contextual diversity
- Corpus statistics remain optional until gate 3 passes

**Previously inaccessible:** A beginner exhausts two "get-a-drink" variants and has no reachable alternative contexts targeting the same practical goal. The adaptive system suspends that goal permanently, even though the learner needs more supported practice before independent transfer.

**Newly accessible:** When observed evidence shows repeated difficulty or exhausted diversity groups, the system identifies the specific practical capability gap, generates bounded offline alternatives with explicit semantic constraints, routes them through linguistic review, and returns approved content to the adaptive runtime—without breaking immutable item versions or existing evidence integrity.

## Architecture decision

**Selected approach:** Staged demand-driven production with fail-closed gates

### Three alternatives considered

1. **Runtime generative assessment** — Generate new contexts on-demand during learning sessions  
   ❌ **Rejected:** Violates immutable item versions, review-before-activation policy, voice separation (D26, D29, 30). No linguistic approval gate. Assessment leakage risk.

2. **Unbounded batch expansion** — Pre-generate thousands of slot-substituted variants per frame  
   ❌ **Rejected:** Slot substitutions within one frame do not provide meaningful contextual diversity (context-production.md:5). Creates review bottleneck without addressing actual learner barriers. Wastes review time on variants the learner may never need.

3. **Demand-driven staged production** — Runtime identifies gaps → production generates bounded alternatives → review → versioned release → adaptive integration  
   ✅ **Selected:** Preserves review gates, immutable versions, evidence integrity. Scales production effort to observed learner needs. Supports heterogeneous skill profiles without fixed levels.

## Production pipeline

### Stage 1: Demand identification (runtime)

**Input:** Learner state, eligible content, session history, current time  
**Output:** Demand records with structured justification

**Mechanism:** Extend `learning_system_v2.mjs:plan()` and `experience-policy.ts:selectExperience()` to emit structured demand when:
- Two distinct journey variants exhausted without unaided closing success
- Target sense has <3 diversity groups (existing check at line 80)
- Grammar or character support needed but no reachable contexts available
- Due retrieval blocked by missing audio (line 49)

**Demand record schema:**
```typescript
interface ContentDemand {
  kind: 'journey-exhaustion' | 'diversity-gap' | 'grammar-gap' | 'audio-missing';
  goal?: string; // practical-v2 journey goal ID
  target: string; // sense/grammar/character ID
  existingGroups: string[]; // already-used diversity groups
  existingScenes: string[]; // existing scenario labels
  constructions: string[]; // constructions involved
  supportNeeds: {senses: string[]; grammar: string[]; characters: string[]};
  evidence: {attempts: number; lastOutcome: string; hintLevel: number}[];
  priority: number; // 0=blocking, 1=beneficial, 2=future
  emittedAt: string; // ISO date
}
```

**Files:** `packages/learning-engine/demand.ts` (new), extend `experience-policy.ts` and `learning_system_v2.mjs`

### Stage 2: Production planning (offline)

**Input:** Aggregated demand records, existing content bank, corpus statistics (optional), production policy  
**Output:** Production work orders with explicit semantic constraints

**Mechanism:**
1. Group demands by target and goal
2. Check if existing unapproved drafts already address the gap
3. If not, identify:
   - New communicative intent (distinct from existing scenes/intents)
   - Required semantic domain for slot values
   - Construction variations needed
   - Maximum support burden
   - Diversity from existing frames

**Work order schema:**
```typescript
interface ProductionOrder {
  id: string; // production-YYYY-MM-DD-NNN
  demands: string[]; // IDs of demand records this addresses
  goal: string; // practical journey goal
  newIntent: string; // communicative purpose (distinct from existing)
  newScene: string; // scenario label
  construction: string; // grammatical construction ID
  targetSenses: string[]; // must include in targetIds
  semanticConstraints: {slotName: string; role: string; domain: string}[];
  supportBudget: {senses: number; grammar: number; characters: number};
  diversityFrom: string[]; // existing group IDs to differ from
  variantTarget: number; // aim for N distinct diversity groups
  priority: number;
  createdAt: string;
  status: 'draft' | 'generated' | 'review' | 'approved' | 'rejected';
}
```

**Decision logic:**
- Prioritize journey-exhaustion > diversity-gap > grammar-gap
- For exhausted journeys: author 1–2 new scene alternatives (different location/social context)
- For diversity gaps: author 1 new frame with 2–3 slot-eligible values per unfilled group
- Maximum 50 new contexts per production batch (review capacity constraint)
- Corpus statistics inform slot value selection when available; fallback to reviewed sense inventory

**Files:** `pipelines/production_planner.mjs` (new)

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

**Input:** Approved production batch, existing release  
**Output:** New immutable content release with version increment

**Mechanism:**
1. Assign immutable item IDs (preserve across future versions)
2. Increment release version: `local-context-v2-draft-2` → `draft-3`
3. Add approved contexts to release manifest
4. Preserve ALL prior release versions unchanged (no mutation)
5. Update content index: sense coverage, diversity group counts, journey member lists
6. Run full content validation: `npm run test:content`
7. Generate release manifest with review hashes

**Release policy:**
- New contexts added to `practice` bank only
- No automatic activation: learner must opt into new release or start new run
- Old runs continue on pinned release (no retroactive content changes)
- Family IDs remain distinct (no assessment leakage)
- Voice assignments: practice items use A/B, never C (D26)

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

## Implementation stages

### Stage A: Demand instrumentation (1–2 days)
- [ ] Create `packages/learning-engine/demand.ts` with demand record types
- [ ] Extend `experience-policy.ts:selectExperience()` to emit journey-exhaustion demands
- [ ] Extend `learning_system_v2.mjs:plan()` to structure existing demand records
- [ ] Write demand records to `_data/demand/` JSONL files
- [ ] Add `npm run demand:aggregate` to summarize recent demands
- [ ] Tests: Verify demand emission for exhausted journeys, diversity gaps
- [ ] **Acceptance:** Demand log populated during practical-v2 sessions; aggregation produces priority-ranked work summary

### Stage B: Production planning (2–3 days)
- [ ] Create `pipelines/production_planner.mjs` with order generation logic
- [ ] Implement demand grouping by target/goal
- [ ] Check existing draft content before creating new orders
- [ ] Generate work orders with semantic constraints and support budgets
- [ ] Add `npm run production:plan` command
- [ ] Tests: Verify order generation from demands, deduplication, constraint extraction
- [ ] **Acceptance:** Given demand log, planner produces valid production orders; existing content reused before new authoring

### Stage C: Frame authoring and validation (3–4 days)
- [ ] Extend `compile_contexts_refined.mjs` to validate against production orders
- [ ] Create `pipelines/validate_production.mjs` for order-alignment checks
- [ ] Author 2–3 example production frames addressing documented demands
- [ ] Generate variants and validate: no duplicates, references resolve, support budget respected
- [ ] Add `npm run production:validate` command
- [ ] Tests: Frame validation, support budget enforcement, diversity check
- [ ] **Acceptance:** Production frames compile successfully, validation confirms order alignment, no duplicate sentences

### Stage D: Review integration (1–2 days)
- [ ] Extend review tracking schema in `pipelines/02_content/source/`
- [ ] Implement review import for production contexts
- [ ] Add review status to production order tracking
- [ ] Create review report: pending/approved/rejected counts
- [ ] Add `npm run production:review-status` command
- [ ] Tests: Review import, status tracking, batch approval constraints
- [ ] **Acceptance:** Approved production contexts marked for integration; rejected contexts excluded; review manifest complete

### Stage E: Release integration (2–3 days)
- [ ] Create `pipelines/integrate_production.mjs`
- [ ] Implement immutable release versioning
- [ ] Add approved production contexts to new release version
- [ ] Preserve all prior releases unchanged
- [ ] Run full content validation on integrated release
- [ ] Add `npm run production:integrate` command
- [ ] Tests: Version increment, immutability, family ID uniqueness, content validation
- [ ] **Acceptance:** New release version created with approved production content; prior releases unchanged; `npm run test:content` passes

### Stage F: Runtime integration (2–3 days)
- [ ] Extend `content.ts` to load versioned releases by ID
- [ ] Update journey eligibility to recognize new diversity groups
- [ ] Re-enable suspended journeys when new variants available
- [ ] Track satisfied demands (which orders addressed which demands)
- [ ] Add telemetry: demand→order→approval→integration→usage
- [ ] Tests: Release loading, journey resume, satisfied-demand tracking
- [ ] **Acceptance:** Browser tests show suspended journey resumed after new content integrated; demand-satisfaction telemetry recorded

### Stage G: End-to-end validation (1–2 days)
- [ ] Run full pipeline: demand emission → planning → authoring → review → integration → runtime
- [ ] Verify exhausted journey resumes after production cycle
- [ ] Confirm immutable evidence preserved throughout
- [ ] Validate no assessment leakage (family IDs distinct)
- [ ] Document production SLAs: demand→delivery timeline
- [ ] Update roadmap with production gate status
- [ ] **Acceptance:** Full production cycle demonstrated with real demand from browser session; learner continues adaptive learning with new content; all gates passed

**Total estimate:** 12–19 days for complete pipeline implementation

## Acceptance tests

### Test 1: Demand emission
**Given:** Learner exhausts two "get-a-drink" variants without unaided success  
**When:** `selectExperience()` runs with that history  
**Then:** Demand record emitted with `kind: 'journey-exhaustion'`, `goal: 'get-a-drink'`, priority 0

### Test 2: Production planning
**Given:** Demand log with 3 journey-exhaustion records for "get-a-drink"  
**When:** `npm run production:plan` executes  
**Then:** Production order created with new scene/intent distinct from existing variants, support budget within policy, priority 0

### Test 3: Frame validation
**Given:** Authored production frame targeting "get-a-drink" with new scene  
**When:** Frame compiled with `compile_contexts_refined.mjs`  
**Then:** Validation passes, no duplicate sentences, all sense IDs resolve, support burden within order budget, diversity group distinct from existing

### Test 4: Review integration
**Given:** Reviewer approves production frame with checklist complete  
**When:** Review imported with `--reviews` flag  
**Then:** Production order status → approved, contexts marked for integration, review hash recorded

### Test 5: Release integration
**Given:** Approved production contexts for "get-a-drink" journey  
**When:** `npm run production:integrate` runs  
**Then:** New release version created (`draft-3`), approved contexts added, prior `draft-2` unchanged, `npm run test:content` passes

### Test 6: Runtime resume
**Given:** Learner had "get-a-drink" suspended (exhausted), new release integrated  
**When:** New session starts with updated release  
**Then:** `selectExperience()` returns "get-a-drink" recommendation with new variant, journey no longer suspended

### Test 7: Evidence preservation
**Given:** Learner has existing observations before production cycle  
**When:** New content integrated and runtime resumed  
**Then:** All prior event IDs, outcomes, skill state unchanged; new contexts treated as unexposed

### Test 8: Family isolation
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
