# 02_content/starter — Starter Bank

One job: compile the hand-authored starter bank into reviewable drafts with review hashes. Nothing here reaches the runtime.

## Inputs

### Reference (every run)
- `../../../_factory/content/starter-content-engine.md` (starter bank rules, generated files, what reviewers inspect)
- `../../../_factory/vision/02_decisions.md` (D07, D15, D33, D37 establish content policy)

### Read by the commands (this run)
- `../../../content/starter_bank_source.json` (starter bank: entries, characters, audio specs)

**Do NOT load:** Unreviewed generated content; raw corpus sentences; external word lists; corpus statistics in `build/corpus/`

## Process

1. **Compile starter bank**
   ```powershell
   npm run content:build
   ```
   Runs `scripts/compile_starter.mjs` → draft-only `build/content/`: immutable IDs (preserve across versions), explicit token/support references, family partitions (prevent assessment leakage), review queue.

2. **Run content tests**
   ```powershell
   npm run test:content
   ```
   Validates IDs, family partitions, token references, duplicate prompts

3. **Review queue management**
   - `content/starter_candidates.tsv`: proposed additions
   - `content/starter_review.tsv`: tracking review status

## Outputs

- `starter_bank_draft.json`, `starter_character_graph.json`, `starter_release_draft.json`, `starter_audio_manifest.json`, `starter_manifest.json`, `starter_review_queue.csv` -> `../../../build/content/`

## Check

**Gate: Content Reviewer + Native Reviewer + Owner (Audio)**

Reviewers work from `build/content/starter_review_queue.csv` through [../references/review-checklist.md](../references/review-checklist.md), audio section included.

**Pass criteria:**
- Native reviewer signs off on semantic/pragmatic naturalness
- Content tests pass (`npm run test:content`)
- Review hashes recorded in `build/content/starter_review_queue.csv`
- Owner approves audio specifications
- Write `output/check.md` with verdict: `pass` or `fail: <reason>`

**On fail:** see the checklist.
