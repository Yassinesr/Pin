# Content Correction Plan — 2026-12-07

Based on validation workflow findings and owner review of commit `5229756`.

## 1. Inventory Corrections

**Actual counts** (programmatically derived):
- Senses: 46
- Frames: 23 (NOT 24 as declared)
- Expanded utterances: 41 (frames × slot combinations)
- Audio script entries: 23
- Total recordings specified: 41

**Action**: Update all count references in metadata and production summary.

## 2. Sense Identity Reconciliation

**Existing equivalent (reuse canonical IDs)**:
1. `need` (要) → `starter-027`
2. `give` (给) → `starter-051`
3. `how` (怎么) → `starter-011`
4. `go` (去) → `go` (from runtime)
5. `evening` (晚上) → `starter-058`
6. `morning` (早上) → `starter-057`
7. `come` (来) → `starter-037`
8. `a-bit` (一点) → `little` (from runtime)
9. `question-ma` (吗) → `ma` (from runtime)

**Existing new usage (distinct senses, different IDs needed)**:
1. `again` (再) — repetition usage, distinct from `then` (再 in 先...再...)
2. `particle-le` (了) — excessive degree in 太...了, distinct from `starter-019` (completion marker)

**Genuinely new**: 35 senses (keep proposed IDs)

**Action**: Replace sense IDs in senses array and all frame slot references.

## 3. Compiler Compatibility

**Missing required fields**:
- `grammar` array (top-level)
- `dialogues` array (top-level)

**Action**: Add grammar patterns used in new content:
- `measure-word`: Measure words with quantities (两瓶, 三杯, 一份)
- `request`: Request constructions (给我..., 我要...)
- `excessive-degree`: 太...了 construction
- `yes-no-question`: 吗 questions
- `how-question`: 怎么 questions
- `polite-request`: 请... constructions

Dialogues: Defer to later content phase (not critical for practice frames).

## 4. Linguistic Corrections

**Pending workflow linguistic review results**:
- 这个多少钱 vs 这多少钱 (naturalness)
- 来一份 vs 来份 (particle usage)
- 不用了，谢谢 (punctuation)
- 地铁站 vs 地铁 as destination
- 你好吗 pragmatic naturalness
- 我不能 context requirements

**Action**: Apply corrections once linguistic agents complete review.

## 5. Metadata Corrections

**Add to all frames**:
- Explicit `practicalCapability` field (not `intent`)
- `diversityGroup` classification
- `contentType`: "practice" (all current frames)
- `difficulty`: "beginner" or "intermediate"

**Action**: Ensure metadata survives compilation.

## 6. Audio Requirements

**Corrections needed**:
- Generate audio transcripts FROM compiled utterances (prevent drift)
- Voice role assignments: practice (A/B conversational)
- Asset placeholders for integration testing

**Action**: Update audioRequirements section with compilation-derived transcripts.

## 7. Assessment Integrity

**Preserved constraints**:
- All frames remain `contentType: "practice"`
- No automatic promotion to assessment families
- Disjoint training/assessment separation maintained
- No fabricated approval or mastery evidence

**Action**: Explicit gate checks in validation.

## 8. Required Deliverables

After workflow completion and corrections applied:

1. ✅ Corrected draft source (practical_expansion_corrected_v2.json)
2. ✅ Sense identity reconciliation table (this plan + workflow output)
3. ⏳ Compiler compatibility report (workflow in progress)
4. ⏳ Compiled draft artifacts (after corrections)
5. ⏳ Before/after contextual diversity report (workflow measuring phase)
6. ⏳ Learner exhaustion simulation (workflow verify phase)
7. ⏳ Hash-bound linguistic review queue (after compilation)
8. ⏳ Exact audio recording manifest (after compilation)
9. ⏳ Automated validation tests and results
10. ⏳ Updated production summary with measured counts
11. ⏳ Explicit gate verdict and remaining blockers

## Status

Validation workflow running: `wf_4c574f9e-9f9`
- ✅ Inventory phase complete
- ✅ Reconcile phase complete
- ⏳ Compiler phase in progress
- ⏳ Linguistic phase pending
- ⏳ Measure phase pending
- ⏳ Verify phase pending

Next: Apply corrections when workflow completes with full findings.
