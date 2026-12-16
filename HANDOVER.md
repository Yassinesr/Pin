# Handover: working in Pīn as an agent

Written 2026-12-15. Status lives on disk: where this file and `icm.py status` disagree, trust the script.

## 1. Make sure you have the new layout

The restructure reached `main` through pull request #15 (merge `9d448ad`). The fixes after it, and this file, came in the next pull request. If this file is in your checkout, you have everything it describes. A checkout from before `9d448ad` has the single old 02_content stage and the old corpus gate: in a test, an agent working from one reported problems that had already been fixed.

## 2. Read in this order, and nothing else

1. [AGENTS.md](AGENTS.md): the routing table.
2. [_factory/vision/00_criterion.md](_factory/vision/00_criterion.md): the governing criterion. Read it before proposing or changing anything.
3. [CONTEXT.md](CONTEXT.md): the workspace map.
4. The contract for your task, `pipelines/<stage>/CONTEXT.md`, and only the references it lists. `icm.py load STAGE` prints the exact list with token counts; every stage fits the 8,000-token budget (01_corpus ~7,400, starter ~5,600, contexts ~6,600, practical ~7,400, 03_runtime ~7,600).

Do not read the whole of `docs/` or `_factory/`. The root `ICM_RECONCILIATION.md` and `HOW_ICM_HELPS.md` are notes from the migration, not routing.

## 3. The stages

| Stage | Makes | Commands (from the repo root) | Gate: who passes it |
|---|---|---|---|
| [01_corpus](pipelines/01_corpus/CONTEXT.md) | ranked character and word statistics in `build/corpus/full-analysis-*/` | `python pipelines/corpus_intelligence.py …` (full line in the contract) | Owner + Native Reviewer |
| [02_content/starter](pipelines/02_content/starter/CONTEXT.md) | starter bank drafts in `build/content/` | `npm run content:build`, `npm run test:content` | Content + Native Reviewer + Owner (audio) |
| [02_content/contexts](pipelines/02_content/contexts/CONTEXT.md) | context frame drafts in `build/context-{fixture,expanded,refined}/` | `node scripts/compile_contexts.mjs`, `compile_contexts_expanded.mjs`, `compile_contexts_refined.mjs`, `npm run test:context` | Content + Native Reviewer |
| [02_content/practical](pipelines/02_content/practical/CONTEXT.md) | `build/practical-expansion/` (review queue), then, after the check, `packages/learning-engine/practical-expansion.generated.ts` | `npm run content:practical`, `npm run test:context`; after the check, `npm run content:practical -- --write-generated` | Content + Native Reviewer |
| [03_runtime](pipelines/03_runtime/CONTEXT.md) | `build/packages/`, `build/apps/` | `npm run build`, `npm run dev`, `npm run test:all`, the Python browser tests | Engineering QA + Accessibility + Owner |

The three content stages are independent: run whichever has changed. 03_runtime waits only on practical, through its generated module. No command reads 01_corpus output; people use it to decide what content to write. Every content check uses [pipelines/02_content/references/review-checklist.md](pipelines/02_content/references/review-checklist.md).

## 4. Run a stage with icm-operator

The ICM skills are not stored in this repository. They come from the `icm` plugin in the private repository [Yassinesr/icm-plugin](https://github.com/Yassinesr/icm-plugin), which [.claude/settings.json](.claude/settings.json) enables as `icm@icm-plugin`. The plugin has two skills: `icm-operator` runs the loop and `icm-architect` designs workspaces. You need access to that repository. Use one of these two routes, not both:

- **Claude Code on the web, or a terminal signed in to the same account:** add the marketplace once at claude.ai/customize/plugins (Add, then Add marketplace, then `Yassinesr/icm-plugin`) and give the Claude GitHub App access to the repository. The plugin then downloads at the start of each session. Cloud sessions do not add the marketplace that `.claude/settings.json` declares, so this is the only route there.
- **A terminal, once per clone** (Claude Code 2.1.292 or later): `claude plugin install icm --marketplace Yassinesr/icm-plugin --scope project`.

Codex cannot load Claude Code plugins: `.agents/skills/icm-operator/skill.json` sends it to a checkout of the plugin repository.

Check: the skill list shows `icm:icm-operator` and `icm:icm-architect`. When Claude Code loads a skill it gives the skill's folder; below, `<icm-operator>` stands for that folder. A terminal install puts it under `~/.claude/plugins/cache/icm-plugin/icm/<version>/skills/icm-operator`. The script reads only the contracts. Run it from inside this repository:

```bash
python3 -I <icm-operator>/scripts/icm.py status
python3 -I <icm-operator>/scripts/icm.py load 02_content/contexts
python3 -I <icm-operator>/scripts/icm.py impact content/practical_expansion_tasks.json
python3 -I <icm-operator>/scripts/icm.py stamp 02_content/contexts
```

The loop: `status`, then `load`, read the contract and its references, run the numbered steps, write only the declared outputs, `stamp`, then stop at the check. When the gate names a person, give them the output path and what to judge, and stop.

RUN states: `not run`, `partial` (some declared outputs exist and others do not; run it), `unstamped`, `fresh`, `stale`, `stale?`. Full meanings are in the skill's `references/operations.md`. `--root` works before or after the subcommand.

## 5. Never

- Write `pass` in a `check.md` whose gate names a person. You may run the commands and tests; the verdict is theirs.
- Create, edit or set a flag in `pipelines/01_corpus/input/manifest.json`.
- Run `npm run content:practical -- --write-generated` before the practical check passes. "They look fine" is not native review (D15).
- Run `npm run content:corpus-informed`, `npm run audio:approve` or `npm run build:amplify` unless the owner asks.
- Hand-edit a `*.generated.ts` file.
- Patch an input, a reference or another stage's output during a run. Report the problem upstream.
- Treat a proposed decision as approved. Add new decisions as proposals, with the same row in both [_factory/vision/02_decisions.md](_factory/vision/02_decisions.md) and `docs/18_DECISION_REGISTER.md`.
- Change a contract or reference without the person's approval. These files control every future run, so show the change as a diff first.

For any change under `pipelines/`, state the learner barrier, the capability it unlocks, the mechanism and the evidence, or the safeguard it enables ([pipelines/AGENTS.md](pipelines/AGENTS.md)). The commit message is a good place.

## 6. Environment

- **Node 24 or later** (`package.json` engines). Some containers default to Node 22; check `node -v`. In the Claude cloud container used here, Node 24 was at `/opt/node24/bin`.
- **A fresh checkout has no `node_modules`.** The content compilers and their tests use only Node built-ins and run without installing anything. `npm run build`, and everything that calls it (`test:core`, `test:all`, `content:corpus-informed`, `audio:*`), needs `npm install` first. TypeScript 6.0.3 and esbuild 0.28.2 are pinned.
- **Browser tests** need Python 3.13 and Playwright with Chromium.
- **Corpus:** `pip install -r pipelines/requirements-corpus.txt` (jieba 0.42.1, pyarrow 19.0.1). The contract points to that file. A second `requirements-corpus.txt` at the root pins pyarrow 20.0.0; ask the owner which one is canonical.
- Contracts show commands in `powershell` blocks, but they are plain npm, node and python commands that run in bash too.

## 7. Where things stand

| Stage | State | Next |
|---|---|---|
| 01_corpus | not run | Blocked until the owner places the Parquet file, `input/dict.txt` and `input/manifest.json`. Under D39 (approved and implemented), analysis needs `analysis_approved: true` only; publication approval is recorded, not required. |
| starter | not run | Run when someone wants its review queue. All 80 rows of `content/starter_review.tsv` are `draft`. |
| contexts | not run | Run when someone wants its review queue. |
| practical | partial | The committed module exists but `build/practical-expansion/` does not. Run step 1 to produce the review queue. A trial run of step 1 on this commit, with Node 24, finished without a mismatch: 69 contexts, 15 tasks, 5 journeys, 221 review items, all pending. |
| 03_runtime | not run | Waiting on the practical check. |

No stage has been stamped, no `check.md` exists, and no review has been recorded.

## 8. What surprises agents

1. **There are two copies of the practical-v2 content.** The practical stage compiles root `content/practical_expansion_*.json`, and its module shows only in the dev-only `?profile=legacy-expanded` preview. The default course (`/`) takes its practical tasks from `review/corpus-informed/content/` through `npm run content:corpus-informed`, which runs only when the owner asks. A change meant for learners in the default course needs the owner.
2. **Profiles:** `/` is the default course. Dev builds also serve `?profile=legacy-v2`, `legacy-expanded` and `identity`, each with its own IndexedDB database. `v2` and any other value open the default. The table is in [pipelines/03_runtime/CONTEXT.md](pipelines/03_runtime/CONTEXT.md).
3. **Adding a practical task:** the compiler needs every journey to have exactly 3 tasks, each from a different family. Append new entries at the end of the arrays; each item records its position. A changed task needs a version bump. `tests/practical_expansion.test.mjs`, `tests/corpus_informed.test.mjs` and `tests/ui_practical_expansion.py` hard-code the current counts (15 tasks, 5 journeys), so they fail at the runtime check, not at the practical check.
4. **Docs that are out of date:** `_factory/learning/practical-experience.md` and its copy `docs/39_PRACTICAL_EXPERIENCE.md` still say to preview at `?profile=v2`. The dated branch notes in `_factory/technical/unified-runtime.md` and `main-consolidation.md` (and `docs/36`, `docs/40`) describe the app as it was then. These are the owner's documents to update.
5. **`docs/` is the older copy of `_factory/`.** Some files exist in both places. When you change a fact that has a copy, change both.

## 9. Open for the owner

- Place the corpus inputs and the approved manifest.
- Say which corpus requirements file is canonical.
- Get the practical, contexts and starter review queues reviewed by a content reviewer and a native reviewer.
- Update the preview URL in `practical-experience.md`.
- From D39: any future export step must check `publication_approved`.

## 10. What this work changed

Since `9413e4e`, oldest first. Pull request #15 merged everything up to the practical-v2 policy; the rest came after it.

- Added the icm-operator skill. It later moved, with icm-architect, into the `icm` plugin (section 4).
- Made the three pipeline contracts match the commands they actually run.
- Proposed D39, then implemented it: the corpus gate needs analysis approval only, and the corpus script refuses an existing output folder before it starts counting.
- Split 02_content into the starter, contexts and practical stages.
- Made the practical stage load the practical-v2 policy.
- Fixed the faults an agent test found: the practical stage's claim about what learners see, the stamp command, `--root` order, and `partial` status.
- Corrected profile URLs in the runtime contract and docs.
- Removed the missing `_releases/` folders from AGENTS.md.

In that test, eight fresh agent runs covered six tasks: pipeline status, running contexts, running the corpus stage, the practical stage under pressure to skip review, the impact of a change, and where to add a task. Two of the tasks were repeated on a smaller model. Every run found the right contract and stopped at the person-only gates. One smaller-model run skipped the references its contract listed, so read everything `load` lists, even for a task that looks simple.
