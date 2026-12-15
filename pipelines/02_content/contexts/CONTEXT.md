# 02_content/contexts — Context Frames

One job: compile the hand-authored context frame banks into reviewable drafts with review queues. Nothing here reaches the runtime.

## Inputs

### Reference (every run)
- `../../../_factory/content/context-production.md` (context frame rules)
- `../../../_factory/vision/02_decisions.md` (D07, D15, D33, D37 establish content policy)

### Read by the commands (this run)
- `../../../content/context_frames_fixture.json`, `../../../content/context_frames_expanded.json`, `../../../content/context_frames_refined.json`

**Do NOT load:** Unreviewed generated content; raw corpus sentences; external word lists; corpus statistics in `build/corpus/`

## Process

1. **Compile context frames**
   ```powershell
   node scripts/compile_contexts.mjs            # Basic contexts
   node scripts/compile_contexts_expanded.mjs   # Expanded dialogues
   node scripts/compile_contexts_refined.mjs    # Refined with metadata
   ```
   Outputs include semantic metadata, slot types, review queues

2. **Run context tests**
   ```powershell
   npm run test:context
   ```
   Validates context compile and review rules

## Outputs

- `../../../build/context-fixture/`, `../../../build/context-expanded/`, `../../../build/context-refined/` (drafts, review queues, reports)

## Check

**Gate: Content Reviewer + Native Reviewer**

Reviewers work from each folder's `review_queue.json` through [../references/review-checklist.md](../references/review-checklist.md). Its audio section does not apply: these compilers write no audio specifications.

**Pass criteria:**
- Native reviewer signs off on semantic/pragmatic naturalness
- Context tests pass (`npm run test:context`)
- Review hashes recorded in each `review_queue.json`
- Write `output/check.md` with verdict: `pass` or `fail: <reason>`

**On fail:** see the checklist.

## Notes

No command or module reads `content/context_frames_runtime.json`.
