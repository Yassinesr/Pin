# Debugging and improving a workspace

For when an output is wrong, or when the same fix keeps being made by hand. From §6.2 and §6.3 of the paper; the reasoning is in [why.md](why.md).

Contents: Trace a wrong output · Edit the output or the source · The edit log

## Trace a wrong output

1. **Quote the passage.** Run `python -I icm.py trace STAGE "the passage"`. It prints where the passage sits in the stage's output and the nearest `<!-- from: -->` marker above it, then the lines in the contract and inputs that share the most words with it (Chinese and other CJK text by character pairs), then the files ranked by total match.
2. **Read the top hits in place.** The ranking is word overlap. A cause that shares no words with its effect (a missing rule, a length limit) will not rank; deciding the cause is the agent's job.
3. **Name the cause**, one of five:

| Cause | Sign | Fix at |
|---|---|---|
| Instruction | the contract's Process says it or implies it | the contract |
| Rule | a reference says it, or says it ambiguously | that reference (L3) |
| Upstream | the input already carried it | the earlier stage: trace again there |
| Missing rule | nothing in the load says otherwise, but the person expected something specific | a new line in the reference or contract it belongs to |
| Misread | the sources clearly say otherwise | re-run; if it recurs, add `[pause]` after the step, or a matching example under `examples/` |

4. **Follow an upstream cause back** until it stops being upstream, and fix it at the earliest stage where it appears; every stage after that inherits the fix. Then run `impact` on the file you changed to list what must re-run, in order.
5. **Fix a source only with the person's approval.** A contract or reference change alters every future run. Show it as a diff, with the trace that led to it.

When the stage has a `## Verify` section, a mismatch it reports is the trace's starting point: it already names the two passages that disagree.

## Edit the output or the source?

Editing the output fixes this run. Editing the contract or a reference fixes every run after it; the paper compares the first to patching a binary (§6.3). Both are legitimate.

- **Edit the output** when the change is judgment no rule would produce: choosing the angle at a direction-setting stage, a better turn of phrase, a one-off fact.
- **Edit the source** when the same kind of change has been made at the same stage before, or when the trace lands on an instruction or rule that is plainly wrong.

## The edit log

Each stage whose check names a person keeps an `edits.md` beside its contract (template: [../assets/templates/edits.md](../assets/templates/edits.md)). One line per run at that check:

```markdown
- 2026-12-15 | run-07 | tone | made the opening less formal
- 2026-12-15 | run-07 | length | cut the third beat
- 2026-12-16 | run-08 | none |
```

Log `none` when the output passed untouched; without those lines the edit rate cannot be known. Several kinds in one run are several lines with the same run id.

**Kinds** need a small, stable vocabulary so the counts mean something. Start with `direction` (what the piece is about), `structure`, `length`, `tone`, `fact`, `alignment` (it disagrees with an earlier stage), `format`, `none`. Add a kind to the template's list before using it.

`python -I icm.py edits` prints, per stage, the runs logged, the runs with an edit, and the rate: the workspace's own version of the paper's Fig. 5. Then every stage and kind that recurs in at least `--threshold` runs (default 3, the paper's "three runs in a row"), counted since that kind's last amendment. Then any stage never edited across that many runs.

**A recurring kind:**

1. Read the logged notes and the diffs for those runs (`git log -p` on the output file).
2. Name the rule the person keeps applying: "opening under three sentences", "spoken register, not written".
3. Find its one home. A behavior of this stage belongs in the contract's Process; a style or content rule belongs in the reference that governs it, where every stage loading that reference picks it up.
4. Show the amendment as a diff and get approval. Then log `- date | amended | kind | what changed and where`. Counting for that kind starts over from there, so the next count measures whether the fix worked.

A recurring `direction` edit at a first stage is the check doing its job. Leave it unless the person says the direction has become predictable enough to write down.

**A stage never edited** across many runs: offer to fold it into a neighbor, or to replace its person check with a script or small-model check (icm-architect, "Let it harden"). Never remove a check the contract or the workspace's rules require, such as a native-speaker review.
