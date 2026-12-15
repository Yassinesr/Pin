---
name: icm-operator
description: Run, check, trace and improve an existing ICM (Interpretable Context Methodology) workspace. Runs the next stage on only the context its contract declares, reports status and what is stale, says which stages a change to a file would re-run, briefs a sub-agent for one stage, traces a wrong line of output back to the instruction, reference or earlier output that caused it, and turns edits that keep recurring at a check into a fix in the contract. Use for "run the next stage", "run 02", "pipeline status", "what's stale", "what does changing X hit", "re-run what changed", "why does the output say X", "trace this back", "I keep fixing the same thing", or "delegate this stage". To design a workspace, or restructure a folder into one, use icm-architect.
license: MIT
---

# ICM Operator

icm-architect builds an ICM workspace. This skill runs one. Both follow *Interpretable Context Methodology: Folder Structure as Agent Architecture* (Van Clief & McDermott, arXiv:2603.16021), which treats a workspace as a multi-pass compiler for content: each stage is a pass, each `output/` is an intermediate representation a person can open and edit. The paper's Sections 3 and 4 describe running a workspace. Its Section 6 names what was still missing: knowing what to recompile after a change, tracing a bad line back to its source, and turning repeated hand fixes into fixes at the source. This skill does those three things. One standard-library script handles the mechanical parts, the agent handles judgment, and the person makes every decision.

Why each part works, with the evidence for each claim and how strong it is: [references/why.md](references/why.md).

## The script

`scripts/icm.py` reads the stage contracts and nothing else. Run it from anywhere inside the workspace (it walks up to the folder that holds `AGENTS.md`; `--root` overrides), or copy it into the workspace's `_tools/` beside icm-architect's `links.py`. Use `python3` or `py` where that is the name.

| Command | Answers |
|---|---|
| `python -I icm.py status` | every stage: has it run, is its output fresh or stale, its check verdict, what is next |
| `python -I icm.py load STAGE` | the exact files one run reads, by layer, with token estimates against the 8,000 budget |
| `python -I icm.py impact PATH...` | which stages a change to these files makes stale, in re-run order |
| `python -I icm.py stamp STAGE` | after a run: records in `inputs.lock` what the output was made from |
| `python -I icm.py trace STAGE "text"` | the contract and input lines most like a passage of the output |
| `python -I icm.py edits` | the check edits logged in each stage's `edits.md`: rate per stage, kinds that recur |

STAGE is a folder path or a unique part of one (`02_script`). A stage is any `CONTEXT.md` with an Inputs heading and an Outputs heading, in icm-architect's contract format. What the script reads in a contract, and what every status means: [references/operations.md](references/operations.md).

## Run one stage

1. **Orient.** Read `AGENTS.md` and the root `CONTEXT.md`, then run `status`. Run the stage `status` names as next, or the one the person named if every stage upstream of it is done. If an upstream check has not passed, say which and stop: nothing moves until the last check passes.
2. **Load.** Run `load STAGE`. Read the contract, then the reference files (L3, rules to follow), then the working files (L4, material to transform), and nothing else. Skip what it marks script-only or do-not-load. A missing reference stops the run. A load over budget is a structural problem: propose tightening the Inputs or splitting the stage.
3. **Run the process.** Take the numbered steps in order. A step that names a command is that command, run from the workspace root. A step marked `[pause]` stops, shows what it produced, and waits for the person. If an input is missing, empty or contradicts the contract, stop and name it. Do not fill the gap yourself.
4. **Write only the declared outputs.** During a run, never edit an input, a reference or another stage's output. A problem upstream gets reported. Patching it downstream would hide it.
5. **Stamp.** `stamp STAGE` records the hash of every input, the contract included, and every output. It also removes the previous run's `check.md`, because a verdict belongs to one output.
6. **Stop at the check.** If the contract names a script or a small model, run it and write `check.md`: first line `pass` or `fail: <why>`, then the date and what was checked. If it names a person, give them the output path and the one thing the check asks them to judge, then stop. Go on to the next stage only if the check passed and the person asked for more than one stage.

When the person edits an output at its check, the next `status` reports it as edited. Read the change (`git diff` on the file, or ask), add one line to that stage's `edits.md` (template: [assets/templates/edits.md](assets/templates/edits.md)), then run `stamp STAGE --accept-edits`.

## By request

- **"Status?"** Run `status` and report it in the workspace's own words: what is done, what is stale and why, what is next. Status is what is on disk. Leave out anything remembered from an earlier session.
- **"I changed X" or "what would changing X hit?"** Run `impact X` and re-run the stages it lists, in its order, each through its check. Leave the rest alone: their stamps show they are current. This is the paper's incremental compilation (§6.1).
- **"Delegate this stage."** The contract is the brief. Fill [assets/templates/delegation-brief.md](assets/templates/delegation-brief.md) from `load STAGE` and give the sub-agent that and nothing from this conversation. The orchestrator keeps the stamp and the check (§4.1).
- **"Why does the output say X?"** Run `trace STAGE "X"`, name the cause (one of five), and fix it at the earliest stage where it appears, with the person's approval. Method: [references/debugging.md](references/debugging.md).
- **"I keep fixing the same thing."** Run `edits`. A kind of edit that recurs three times at one stage is a rule nobody wrote down. Draft it into the contract or the reference it belongs to, show the change as a diff, and once the person approves, run `impact` on the changed file (§6.3).
- **A choice between branches.** ICM has no automated branching (§5.2). When one stage's output decides between `03a_` and `03b_`, the person chooses. Record the choice in one line in the chosen stage's `check.md` or input folder, so status can still be read from disk.

## Where the person stands

Practitioners in the paper edited the first stage's output most (choosing the direction), the middle stages least (held in place by the stage before and the references), and the last stage heavily again (realigning the output with earlier decisions). Make the first and last outputs quick to review. A middle stage nobody edits over many runs can earn a scripted check or fold into a neighbor (icm-architect, "Let it harden"); `edits` shows each workspace's own pattern.

## Guardrails

- **Never pass a person's check for them.** When the contract names a person, `pass` is theirs to write.
- **Contracts and references are the factory.** Editing one changes every future run. Propose those edits as diffs and apply them only with approval. Outputs are the product: edit them when the person asks.
- **Not every edit is a bug.** A person sharpening a phrase or choosing an angle is what the check is for. Only an edit that recurs, at the same stage and of the same kind, points at the source.
- **Stop and say why.** A missing input, a failed check, an over-budget load or a stale upstream stage stops the run, plainly reported. A stop costs a sentence. A wrong output costs every stage after it.
- **Know the limits.** The paper scopes ICM to sequential, reviewable, repeatable work. Agents collaborating in real time, many users on one pipeline, and branching decided automatically mid-run need framework code. Say so instead of bending a workspace into one.
- **Workspace rules come first.** If the workspace's `AGENTS.md` names a criterion, policy or gate (a native reviewer, an owner approval), it binds every run and every proposed amendment.

## References

- [references/why.md](references/why.md): the paper's case for each part (scoped loading, factory and product, contracts, checks, plain files), where each idea comes from, and which claims are measured, reported by practitioners, or untested. Read when someone asks why, or when a change would break a principle.
- [references/operations.md](references/operations.md): what the script reads in a contract, every status, `inputs.lock`, load layers, script-only inputs, `[pause]`, `## Verify`, provenance markers, delegation, several stages in one go. Read when the script misreads a contract, or before adding those sections.
- [references/debugging.md](references/debugging.md): tracing output to its source, the five causes, editing the output versus the source, the edit log. Read when output is wrong or edits recur.
- [assets/templates/](assets/templates/): `edits.md` (the check edit log, one per stage), `contract-sections.md` (optional pause, Verify and provenance sections for a contract), `delegation-brief.md` (the message to a sub-agent).
- [icm-architect](https://github.com/RinDig/icm-architect) (MIT): designs and restructures the workspaces this skill runs.
