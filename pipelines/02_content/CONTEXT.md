# 02_content — Content Compilation Pipeline

One job: Compile hand-authored source JSON into reviewable drafts with review hashes, and reviewed practical tasks into the runtime module.

## Inputs

### Reference (every run)
- `../../_factory/content/starter-content-engine.md` (starter bank rules, generated files, review order)
- `../../_factory/content/context-production.md` (context frame rules)
- `../../_factory/vision/02_decisions.md` (D07, D15, D33, D37 establish content policy)

### Read by the commands (this run)
- `../../content/starter_bank_source.json` (starter bank: entries, characters, audio specs)
- `../../content/context_frames_fixture.json`, `../../content/context_frames_expanded.json`, `../../content/context_frames_refined.json`
- `../../content/practical_expansion_source.json`, `../../content/practical_expansion_tasks.json` (practical-v2)

**Do NOT load:** Unreviewed generated content; raw corpus sentences; external word lists; corpus statistics in `build/corpus/`

## Process

All commands run from the repository root.

1. **Compile starter bank**
   ```powershell
   npm run content:build
   ```
   Runs `scripts/compile_starter.mjs` → draft-only `build/content/`: immutable IDs (preserve across versions), explicit token/support references, family partitions (prevent assessment leakage), review queue with SHA256 per entity. Refuses approved status.

2. **Compile context frames**
   ```powershell
   node scripts/compile_contexts.mjs            # Basic contexts
   node scripts/compile_contexts_expanded.mjs   # Expanded dialogues
   node scripts/compile_contexts_refined.mjs    # Refined with metadata
   ```
   Outputs include semantic metadata, slot types, review queues

3. **Compile practical expansion**
   ```powershell
   npm run content:practical
   ```
   Writes `build/practical-expansion/` and stops if `packages/learning-engine/practical-expansion.generated.ts` differs from the source. Changed tasks pass the Check below first; only then run `npm run content:practical -- --write-generated` (refuses a changed task without a version bump). The only step that changes what the runtime serves.

4. **Run content tests**
   ```powershell
   npm run test:content
   npm run test:context
   ```
   Validates IDs, family partitions, token references, duplicate prompts, context compile and review rules

5. **Review queue management**
   - `content/starter_candidates.tsv`: proposed additions
   - `content/starter_review.tsv`: tracking review status
   - Review order: senses → constructions → sentences → distractors → audio → family partition

Only when the owner asks, not this stage: `npm run content:corpus-informed`, `npm run audio:approve`.

## Outputs

- `starter_bank_draft.json`, `starter_character_graph.json`, `starter_release_draft.json`, `starter_audio_manifest.json`, `starter_manifest.json`, `starter_review_queue.csv` -> `../../build/content/`
- `../../build/context-fixture/`, `../../build/context-expanded/`, `../../build/context-refined/`, `../../build/practical-expansion/` (drafts, review queues, reports)
- `../../packages/learning-engine/practical-expansion.generated.ts` (changed only by step 3 with `--write-generated`; read by [../03_runtime/CONTEXT.md](../03_runtime/CONTEXT.md))

`build/` is gitignored draft output; of these outputs, only the generated module reaches the runtime.

## Check

**Gate: Content Reviewer + Native Reviewer + Owner (Audio)**

Reviewers use the compiled review queues, [exercise-specification.md](../../_factory/content/exercise-specification.md) and [content-pipeline.md](../../_factory/content/content-pipeline.md) (validation catalog, current limitations).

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
- [ ] 50-example benchmark prioritized (`content/audio_benchmark.tsv`)?

### Pass criteria
- Native reviewer signs off on semantic/pragmatic naturalness
- Content tests pass (`npm run test:content`, `npm run test:context`)
- Review hashes recorded in the compiled review queues (`build/content/starter_review_queue.csv`, each `review_queue.json`)
- Owner approves audio specifications
- Write `output/check.md` with verdict: `pass` or `fail: <reason>`

**On fail:** Revise source JSON, recompile, re-review. Do not activate unreviewed content in runtime.

## Status

Reported by the icm-operator skill's `status`. `output/check.md` first line `pass` → gate passed, may integrate into runtime.

## Dependencies

Node >=24; TypeScript 6.0.3, esbuild 0.28.2; npm scripts `content:build`, `content:practical`, `test:content`, `test:context`.

## Notes

Source JSON and review-tracking TSVs live in root `content/`. No command or module reads `content/context_frames_runtime.json`.
