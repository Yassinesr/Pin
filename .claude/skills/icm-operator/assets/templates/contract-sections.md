# Optional contract sections

Paste what a stage needs into its `CONTEXT.md`. Most stages need none of these. Why each exists: the paper's §6.2, summarized in the icm-operator skill's `references/why.md`.

## A breakpoint in Process

Append `[pause]` to a step. The run stops after that step, shows what it produced, and waits for the person.

```markdown
## Process
1. If an input is missing or empty, stop and say which.
2. Outline the script as numbered beats. [pause]
3. Draft each beat in the tone of voice.md.
```

Remove the marker once the step has gone right for several runs.

## Verify, between Process and Check

Earlier outputs to re-read, and what to compare. Usually stage n against stage n-2, where drift accumulates unseen.

```markdown
## Verify
- Earlier output: `../01_research/output/research.md`
- Criteria: every claim in the draft appears in the research; the argument keeps the research's order.

Write each mismatch under the verdict in `output/check.md`: `- {passage here} | {passage there} | {what differs}`.
```

## Provenance in outputs

One line in Process, for stages whose output is long or often traced:

```markdown
4. Before each section of the output, add `<!-- from: {input path}#{heading} -->` naming the inputs that shaped it.
```

`icm.py trace` reports the nearest marker above a quoted passage before ranking anything else.

## Inputs only the commands read

Files a script reads but the model never needs: hashed for staleness, never loaded.

```markdown
### Read by the commands (this run)
- `../../data/source.json`
```
