# 02_content — Content Compilation Pipeline

One job: Compile hand-authored source JSON into versioned immutable content releases with review hashes.

## Inputs

### Working (this run)
- `source/starter_bank_source.json` (80 original draft entries, 92 characters, 200 audio specs)
- `source/context_frames_fixture.json` (21 written context fixtures)
- `source/context_frames_expanded.json` (expanded dialogue frames)
- `source/context_frames_refined.json` (refined with semantic metadata)
- `source/context_frames_runtime.json` (runtime-ready contexts)
- `source/starter_candidates.tsv` (candidate review queue)
- `source/starter_review.tsv` (review tracking)
- `source/audio_benchmark.tsv` (50-example audio specification)

### Reference (every run)
- `references/starter-content.md` (from docs/30_STARTER_CONTENT_ENGINE.md)
- `references/context-production.md` (from docs/33_CONTEXT_PRODUCTION.md)
- `references/reconstruct.md` (from docs/31_RECONSTRUCT.md — optional stroke guides)
- `references/exercise-spec.md` (from docs/08_EXERCISE_SPECIFICATION.md)
- `../01_corpus/output/characters_top_3000.json` (corpus-derived priorities, when available)
- `../../_factory/vision/02_decisions.md` (D07, D15, D33, D37 establish content policy)

**Do NOT load:** Unreviewed generated content; raw corpus sentences; external word lists

## Process

1. **Compile starter bank**
   ```powershell
   npm run content:build
   ```
   Runs `scripts/compile_starter.mjs` → generates typed draft items with:
   - Immutable IDs (preserve across versions)
   - Explicit token/support references
   - Family partitions (prevent assessment leakage)
   - Review hashes (SHA256 of content for change tracking)

2. **Compile context frames**
   ```powershell
   # Context compilation scripts
   node scripts/compile_contexts.mjs            # Basic contexts
   node scripts/compile_contexts_expanded.mjs   # Expanded dialogues
   node scripts/compile_contexts_refined.mjs    # Refined with metadata
   ```
   Outputs include semantic metadata, slot types, review hashes

3. **Run content tests**
   ```powershell
   npm run test:content
   ```
   Validates: ID uniqueness, family partitions, token references resolve, no duplicate prompts within families

4. **Review queue management**
   - `source/starter_candidates.tsv`: proposed additions
   - `source/starter_review.tsv`: tracking review status
   - Review order: senses → constructions → sentences → distractors → audio → family partition

## Outputs

Compiled releases to `output/`:
- `output/starter_bank_compiled.json` (ready for runtime import)
- `output/contexts_compiled.json` (all context releases)
- `output/review_manifest.json` (review hashes, approval status, version)

## Check

**Gate: Content Reviewer + Native Reviewer + Owner (Audio)**

### Content review checklist
- [ ] Senses accurate and contextually appropriate?
- [ ] Constructions natural (not textbook-only patterns)?
- [ ] Sentences coherent, pragmatically appropriate for situation?
- [ ] Distractor set: structurally discriminating, not keyword-solvable?
- [ ] Family partition: no near-duplicates, variants separated?
- [ ] English glosses natural, not word-for-word translation?
- [ ] Pinyin: correct tones, sandhi, polyphone contexts?

### Audio specification review (owner-managed)
- [ ] Transcripts match content exactly?
- [ ] Voice role assignments appropriate (practice A/B, probe C reserved)?
- [ ] Pronunciation notes documented (tone changes, rhythm)?
- [ ] 50-example benchmark prioritized?

### Pass criteria
- Native reviewer signs off on semantic/pragmatic naturalness
- Content tests pass (`npm run test:content`)
- Review hashes recorded in `output/review_manifest.json`
- Owner approves audio specifications
- Write `output/check.md` with verdict: `pass` or `fail: <reason>`

**On fail:** Revise source JSON, recompile, re-review. Do not activate unreviewed content in runtime.

## Status

- `source/*.json` modified since last compile → needs compilation
- `output/*_compiled.json` exist and newer than source → compiled
- `output/check.md` first line is `pass` → gate passed, may integrate into runtime
- Otherwise → blocked or needs review

## Current limitations (from handover)

- **Content bottleneck:** 8 practical-v2 variants insufficient for all-level adaptive experience
- **No dynamic generation:** All content hand-authored; LLM generation is draft-only, never runtime
- **Audio pending:** Owner generates; agent prepares specs only
- **Corpus integration incomplete:** Utility rankings are provisional fixtures until corpus analysis passes its gate

## Dependencies

- Node >=24
- TypeScript 6.0.3, esbuild 0.28.2
- npm scripts: `content:build`, `test:content`

## Notes

The content production engine is the central remaining bottleneck (from handover section 6). Extend the existing frame/review compiler rather than build an unrelated generator. A content-demand record should identify: practical capability, blocked distinction, evidence dimension, candidate senses/chunks/constructions, support burden, task form, novelty/family requirement, and modality. Deduplicate equivalent demand. Generate **draft** artifacts only; review before activation.
