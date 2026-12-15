# Operations

Detail for running a workspace with `icm.py`. Read when the script misreads a contract, when a status needs explaining, or before adding the optional contract sections.

Contents: What the script reads · Status · inputs.lock · Load layers · Script-only inputs · Optional contract sections · Delegation · Several stages in one go

## What the script reads in a contract

- **A stage** is a `CONTEXT.md` with a heading that starts with Inputs and one that starts with Outputs, at any level. A sub-heading stays inside its section, so `### Reference (every run)` under `## Inputs` works. Folders starting with `.`, and `node_modules/`, `_archive/`, `_templates/`, `raw/` and any `--skip` folder, are not searched.
- **Inputs** are list items under Inputs. Each backticked token that looks like a path (it has a `/` or a file extension) is one; globs such as `src/*.ts` are expanded. A path inside parentheses is an aside, not an input: `` `a.md` (replaces `old.md`) `` declares only `a.md`. Items in the paper's own style, without backticks (`- Layer 3 (reference): ../../_config/voice.md`), are read too, taking the text after the last colon.
- **Kind** comes from the item's label, the text before its first path (`Reference (every run):`, `Working (this run):`, `Example:`, `Layer 3`, `Layer 4`, `Script-only:`), else from the sub-heading it sits under, else it is working. An item whose label says `optional` is never reported missing.
- **Paths** resolve against the contract's folder first, then the workspace root.
- **Do NOT load** lines are shown by `load` and never read.
- **Verify:** list items under a Verify heading are inputs too, read after the working files.
- **Outputs** are the backticked paths in the Outputs section's list items, table rows and sub-headings. Prose and parenthetical asides are not read, so a sentence such as "`build/` is gitignored" declares nothing. `` `draft.md` -> `output/` `` (or the paper's bare `draft.md -> output/`) means `output/draft.md`. With none, the stage's `output/` folder. An output whose label says `optional` (`` - Optional: `extra.json` ``) may be absent without making the run `partial`.
- **The verdict** is `check.md` in the stage's `output/`, else beside the contract, else beside a declared output. First line `pass` or `fail: <why>`; anything after it is notes.
- **Never product:** `check.md`, `inputs.lock`, `edits.md`, `.gitkeep`, and dot-files.

When the script misreads a contract, fix the contract's shape (a path in backticks, under the right heading) rather than the script. The next agent to read the contract benefits too.

## Status

| RUN | Meaning |
|---|---|
| `not run` | no output file exists |
| `partial` | some declared outputs exist and others do not, such as a committed module whose build folder is gone; the note names what is missing, and the next action is run |
| `fresh` | `inputs.lock` matches every input, the contract included |
| `stale` | an input or the contract changed since the stamp; the note names which |
| `stale?` | no stamp, and an input's modification time is newer than the output's. Unreliable after a fresh clone, which resets times; stamp to be exact |
| `unstamped` | output exists, no stamp, nothing looks newer |

CHECK is `pass`, `fail`, `none` (no `check.md`), `?` (its first line is neither), or `-` (no output to check). A stage is **done** when it is fresh or unstamped and its check passed. Stage B is **downstream** of A when B's inputs include a path A outputs; the script finds this from paths, not folder numbers, and orders stages from it.

`next:` lists every stage that is not done and whose upstream stages are all done, with the action: unblock (a reference is missing, or an input that no stage makes), run (when partial, it names the missing output), re-run, fix and re-run (the check failed), or check (the output waits for its verdict).

Notes: `changed` (what made it stale), `missing output` (why the run is partial), `edited at gate` (outputs differ from the stamp: someone edited them after the run), `missing reference`, `missing input`, `waiting on` (upstream not done, nothing run yet), `upstream not done, this output may change`, `check.md has no output beside it`.

## inputs.lock

`stamp` writes it in the stage's `output/`, or beside the contract when there is no `output/`. Plain text, one file per line, paths from the workspace root, hashes truncated to 16 hex characters (files over 512 MB are fingerprinted by size and modification time):

```
# inputs.lock: what this stage's output was made from. Written by icm.py stamp; do not edit.
# stamped 2026-12-15T09:41:07Z
in   9c1e0b2f7a3d4e51  stages/02_script/CONTEXT.md
in   41aa07c2d9e8f310  stages/01_research/output/research.md
in   missing           stages/02_script/references/structure.md
out  e07d55a1c3b29f84  stages/02_script/output/script_draft.md
```

Commit it with the output. It is how the next session knows what is current without remembering anything. Like Make, it is conservative: any change to the contract, even a typo fix, marks the stage stale. Re-run it, or stamp again if the change could not have affected the output, and say so in the commit message.

- `stamp STAGE` after a run. It removes the previous `check.md`: that verdict was about the old output.
- `stamp STAGE --accept-edits` after a person edited the output at its check: keeps the inputs record, re-records the outputs.
- `stamp STAGE --keep-check` when adopting the script in a workspace whose outputs were already checked: records the current state as the baseline and keeps the verdict.

## Load layers

`load` lists, in reading order: L0 the root `AGENTS.md`; L1 the root `CONTEXT.md` and any `AGENTS.md` or `CONTEXT.md` in folders between the root and the stage; L2 the contract; L3 references and examples; L4 working and verify inputs; then the script-only inputs, which are not read. Token counts are estimates: about one token per CJK character, one per four characters of other text. Files over 256 KB or binary count as script-only wherever they are listed. A missing input that some stage outputs shows as `not made yet`.

`load` exits 1 when a reference is missing or the total is over `--budget` (default 8,000), so it can serve as a scripted check of the structure itself.

The paper does not fix the order of files inside the window and lists order as untested (§5.4). The order here (contract, references, working files) puts the rules in place before the material they govern.

## Script-only inputs

A file the stage's commands read but the model never needs (a source JSON a compiler reads, a corpus a counting script reads) is still an input: when it changes, the output is stale. Label it so it is hashed for staleness and never loaded:

```markdown
## Inputs
### Read by the commands (this run)
- `../../content/starter_bank_source.json`
### Reference (every run)
- `references/structure.md`
```

The marker is `script-only` or `read by the scripts` / `read by the commands`, in an item's label or in the sub-heading above it. This is the paper's split taken one step further: scripts do the mechanical work (§1), and the files only they read stay out of the model's context.

## Optional contract sections

Copy from [../assets/templates/contract-sections.md](../assets/templates/contract-sections.md). Most stages need none of them.

- **`[pause]`** at the end of a Process step: the run stops after that step, shows what it produced, and waits. This is a breakpoint in markdown (§6.2). Use it where a stage interprets a constraint that is easy to misread; remove it once the step has gone right for several runs.
- **`## Verify`**, between Process and Check: earlier outputs to re-read and the criteria to compare them against. Mismatches go into `check.md` under the verdict. The paper's example compares stage n with stage n−2 (an animation spec against the script: timing, frame counts, visual density, pacing at scene boundaries).
- **Provenance comments** in outputs: `<!-- from: references/structure.md#opening -->` on the line before a section, naming the inputs that shaped it. Invisible when rendered, cheap to write, and `trace` reports the nearest one above the passage before it ranks anything. Ask for them in the Process of stages whose output is long or often traced.

## Delegation

From §4.1: the orchestrating agent reads the contracts to decide what context each sub-agent gets. Fill [../assets/templates/delegation-brief.md](../assets/templates/delegation-brief.md) from `load STAGE`: the contract path, the files to read, the output paths. Send nothing from the conversation. The sub-agent does not stamp, write `check.md` or start another stage. When it returns, the orchestrator confirms the declared outputs exist, stamps, and runs the check.

Several sub-agents can share a stage only when the contract splits the work into independent outputs (one per record, one per section). Stages still run one after another.

## Several stages in one go

Only when the person asked for it ("run through to 03"). Between stages: stamp, run the check, continue only on `pass`. A check that names a person ends the run there whatever was asked; report where it stopped and what the person needs to look at.
