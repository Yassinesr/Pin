# icm-operator

An agent skill that runs an **ICM workspace** (folder structure as agent architecture) after [icm-architect](https://github.com/RinDig/icm-architect) has built it. It follows the same open [Agent Skills](https://agentskills.io) format and the same conventions, so it works in any agent that reads `SKILL.md` and on any workspace icm-architect produces.

The [ICM paper](https://arxiv.org/abs/2603.16021) (Van Clief & McDermott) describes running a workspace as multi-pass compilation: each stage reads the previous stage's output, applies its own contract, and writes a plain file a person can check and edit. Its Section 6 lists what that still lacked: knowing what to recompile after a change, tracing a wrong line of output to its source, and turning repeated hand fixes into fixes at the source. This skill adds those, and writes down the paper's reasons for every part of the method, with how strong the evidence for each is.

## What it does

- **Run** the next stage on only the context its contract declares, stop at its check, and record what the output was made from.
- **Status** for every stage from what is on disk: not run, fresh, stale (and which input changed), the check verdict, and what is next.
- **Impact**: which stages a change to a file makes stale, in the order to re-run them.
- **Delegate** one stage to a sub-agent, with the contract as the brief.
- **Trace** a passage of output back to the instruction, reference or earlier output most likely behind it.
- **Improve**: count the edits people make at each check, and flag kinds that recur so they become a rule in the contract or a reference.

## Install

Keep the folder named `icm-operator`, next to `icm-architect` if you use both.

| Agent | Put the `icm-operator/` folder in |
|---|---|
| Codex | `~/.agents/skills/` or `.agents/skills/` in a repo |
| Gemini CLI | `~/.gemini/skills/` or `~/.agents/skills/` |
| Claude Code | `~/.claude/skills/` or `.claude/skills/` in a project |
| Claude apps | zip the folder (the folder itself is the zip root) and upload it under Customize → Skills |
| Any other agent or model | give it the folder and say "use this skill", or paste `SKILL.md` and then each file it points to |

Then ask your agent "what's the status of the pipeline", "run the next stage", or "why does the output say X".

## What's inside

- `SKILL.md`: the operating loop and the requests it serves. Load it first; it routes to the rest.
- `references/why.md`: the paper's argument for each part of ICM, its sources, and which claims are measured, reported by practitioners, or untested.
- `references/operations.md`: what the script reads in a contract, every status, `inputs.lock`, load layers, script-only inputs, optional contract sections, delegation.
- `references/debugging.md`: tracing output to its source, editing the output or the source, the edit log.
- `assets/templates/`: `edits.md`, `contract-sections.md`, `delegation-brief.md`.
- `scripts/icm.py`: one standard-library Python 3 script (`status`, `load`, `impact`, `stamp`, `trace`, `edits`). Run it from inside a workspace, or copy it into the workspace's `_tools/`. An agent without a shell can follow the same steps by reading the contracts.

MIT licensed, like the protocol and icm-architect.
