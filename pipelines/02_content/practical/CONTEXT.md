# 02_content/practical — Practical-v2 Tasks

One job: compile reviewed practical-v2 tasks into `practical-expansion.generated.ts`. It appears only in the dev-only `?profile=legacy-expanded` regression preview. The default course takes its practical tasks from `review/corpus-informed/`, rebuilt only when the owner asks, and reads this module only to word journey prompts.

## Inputs

### Reference (every run)
- `../../../_factory/content/context-production.md` (context frame rules; the practical source is a refined context bank)
- `../../../_factory/learning/practical-experience.md` (practical-v2 task policy: two authored variants per capability, encounter, optional support, closing action)
- `../../../_factory/vision/02_decisions.md` (D07, D15, D33, D37 establish content policy; D36 practical journeys)

### Read by the commands (this run)
- `../../../content/practical_expansion_source.json`, `../../../content/practical_expansion_tasks.json`

**Do NOT load:** Unreviewed generated content; raw corpus sentences; external word lists; corpus statistics in `build/corpus/`

## Process

1. **Compile practical expansion**
   ```powershell
   npm run content:practical
   ```
   Writes `build/practical-expansion/` and stops if `packages/learning-engine/practical-expansion.generated.ts` differs from the source.

2. **Run context tests** (the practical compiler reuses the context compile and review code)
   ```powershell
   npm run test:context
   ```

3. **Write the runtime module, only after the check passes**
   ```powershell
   npm run content:practical -- --write-generated
   ```
   Refuses a changed task without a version bump. Then record the new output, keeping the verdict, which covers what this step wrote (`<icm-operator>` is the icm-operator skill's folder):
   ```powershell
   python3 -I <icm-operator>/scripts/icm.py stamp 02_content/practical --keep-check
   ```

## Outputs

- `../../../build/practical-expansion/` (drafts, review queue, report, runtime draft)
- `../../../packages/learning-engine/practical-expansion.generated.ts` (changed only by step 3; read by [../../03_runtime/CONTEXT.md](../../03_runtime/CONTEXT.md))

## Check

**Gate: Content Reviewer + Native Reviewer**

Reviewers work from `build/practical-expansion/review_queue.json` through [../references/review-checklist.md](../references/review-checklist.md). Its audio section does not apply: this compiler writes no audio specifications.

**Pass criteria:**
- Native reviewer signs off on semantic/pragmatic naturalness
- Context tests pass (`npm run test:context`)
- Review hashes recorded in `build/practical-expansion/review_queue.json`
- Write `output/check.md` with verdict: `pass` or `fail: <reason>`

**On fail:** see the checklist. Do not run step 3.
