# Why ICM works

What the paper claims, where each idea comes from, and how much evidence stands behind each claim. Source: Van Clief & McDermott, *Interpretable Context Methodology: Folder Structure as Agent Architecture*, arXiv:2603.16021v2, March 2026. Section numbers are the paper's.

Contents: The claim · Five principles · Scoped context · Reference apart from working · The contract · Checks · Recompile, trace, improve · Evidence · Where it does not fit

## The claim

For sequential workflows where a person reviews each step, the coordination a multi-agent framework provides, passing the right context to the right agent at the right time, can be done by putting the right files in the right folders (§2.2). One agent reads different instructions at each stage. Folder numbering is the sequence, the hierarchy scopes the context, files on disk are the state, and one folder's output being the next folder's input is the coordination (§3.2). Scripts do the parts that need no model: fetching data, moving files, formatting output (§1).

What it trades (§3.2, Table 1): a framework's built-in retries, programmatic branching and concurrency, in exchange for plain files anyone can port, inspect and edit. Changing stage order becomes renaming folders; changing a prompt becomes editing a markdown file; inspecting intermediate state becomes opening a folder; handing the system to someone becomes copying it. The paper cites Gabriel's "worse is better": systems that favor simple implementation spread and improve because they are easy to port, understand and change. The authors call that tradeoff the point.

## Five principles and where they come from (§3.1)

| Principle | Borrowed from | What it buys |
|---|---|---|
| One stage, one job | McIlroy's Unix rule; Parnas on information hiding; the passes of a multi-pass compiler | each stage can be replaced, inspected and re-run alone |
| Plain text as the interface | Kernighan and Pike | any tool, and anyone with a text editor, can take part |
| Layered context loading | Liu et al., "Lost in the Middle" | the model sees only what the step needs: prevention instead of compression (Jiang et al.) |
| Every output is an edit surface | Horvitz's mixed-initiative principles; Shneiderman's direct manipulation | the person can stop, correct and resume at natural breakpoints |
| Configure the factory, not the product | continuous delivery (Humble and Farley) | set up once, then every run behaves the same way |

Make (Feldman, 1979) supplies the rest (§2.1): files are both the artifacts of the work and the coordination between stages, and no orchestration layer is needed when the filesystem tracks what was produced and what depends on it. `icm.py status` and `impact` take that literally: the Inputs lists are the dependency graph, and `inputs.lock` records what each output was built from.

## Why scope the context (§2.2, §3.2, §5.4)

Models do worse on information buried in the middle of a long context, and the more irrelevant material there is, the worse they do on the material that matters (Liu et al.). Compression can cut prompts up to 20x with little loss (Jiang et al.), but never loading the irrelevant material is simpler.

The paper's representative numbers come from its script-to-animation workspace (Fig. 3): about 4.9k, 5.5k and 5.6k tokens for its three stages, against about 42k for a monolithic prompt that loads every stage's instructions, every reference and every prior output, most of it for stages other than the current one. Layers 0 to 2 together run about 1,300 to 1,600 tokens, Layer 3 adds 500 to 2,000, and a stage's whole context typically lands between 2,000 and 8,000. A monolithic prompt for the same pipeline reaches 30,000 to 50,000. That is where the 8,000-token budget in `load` comes from.

Scoping also changes the task (§5.4). The same model given research instructions, sources and a topic brief behaves differently from the same model given a script template, a voice guide and a research summary. Its capability stays fixed; what changes is the information it has when it writes.

Tools follow the same rule (§2.2). Loading every tool definition up front slows agents and raises cost (Jones and Kelly, Anthropic). A stage that uses MCP connects only to what that stage needs. MCP solves how a model reaches a service; ICM decides what context the model has while it does.

## Why reference and working material stay apart (§3.2, Table 2)

| | L3 reference: the factory | L4 working: the product |
|---|---|---|
| Changes between runs | no | yes |
| Examples | voice.md, design-system.md, conventions.md | research-output.md, script-draft.md |
| The model should | internalize it as constraints | process it as input |
| Configured | once, at setup | every run |
| Lives in | `references/`, `_config/`, `_shared/` | `output/` |
| Analogy | the recipe | the ingredients |

Mixed into one undifferentiated prompt, rules and material have to be sorted by the model on its own. Kept apart by the folders, they arrive already sorted. Practitioners report more consistent adherence to style and format when the two are clearly separated; whether that measurably beats a flat context of the same content is an open question (§5.4). No agent reads everything: a rendering step might need only Layers 0 to 2, while a writing step reads down to Layer 4 (§3.2).

## Why the contract's Inputs list is the control point (§3.2, §3.3, §4.1)

Without an explicit list, an agent either loads the whole workspace or relies on its own judgment about what matters. The Inputs list makes the choice explicit, editable and auditable, and it can point at sections of a file, not only whole files. Large reference collections get their own `CONTEXT.md` router: the Layer 1 pattern applied again inside Layer 3.

The contract is also the documentation, in the manner of Knuth's literate programming (§3.3). The file that instructs the agent tells a person what the stage does, what it expects and what it produces, so a new collaborator can read the `CONTEXT.md` files top to bottom and understand the pipeline without running it.

And it is the delegation spec (§4.1). In the paper's workspaces the orchestrating model read the contract hierarchy and the Layer 3 files to decide what each sub-agent should receive and do. The same folder tells a person what each stage does and tells the agent how to brief its helpers.

Splitting the work into stages helps in its own right (§3.3). Chain-of-thought research shows that intermediate steps improve reasoning (Wei et al.), and AI Chains (Wu, Terry and Cai) showed that chained prompts, each step's output becoming the next step's input, are more transparent and controllable. ICM runs the chain through folders, and every link is a plain file.

## Why stop at checks (§2.3, §4.3, §4.5, §5.3)

When automation is opaque, people either trust it blindly or stop using it (Parasuraman and Riley), and both failures come from not seeing what happened between input and output. Appropriate trust needs observable behavior (Lee and See). Horvitz: let people invoke, adjust and stop automated work at natural breakpoints. Shneiderman: high automation and high human control can coexist when the system is comprehensible, predictable and controllable. Rudin: build systems that are interpretable from the start rather than explaining opaque ones afterward.

An ICM pipeline cannot run without producing inspectable intermediate files, because those files are how its stages communicate (§5.3). Observability comes free: no logging layer, no dashboard. So do the staged review, audit trail and intervention points that oversight rules such as the EU AI Act describe; the paper notes the structural fit and leaves compliance as a legal question. Amershi et al.'s guidelines ask systems to make clear what they can do and to support efficient correction and dismissal. Contracts state what a stage does, editing a file is correction, and every check offers dismissal: stop, re-run the earlier stage, or abandon the run.

Where people step in (§4.5, Fig. 5): of 33 practitioners using multi-stage workspaces, 30 described a U-shape. They edited the first stage's output almost always (about 92%: direction, deciding what the piece is about), the middle stage rarely (about 30%: execution constrained by the stage before and the references), and the last stage often (about 78%: alignment, checking the output against earlier decisions, closer to debugging). The other three edited about equally at every stage. These are self-reports from conversation, not instrumented measurements. The pattern fits Parasuraman, Sheridan and Wickens: the right level of automation differs by task function.

Correction is cheapest at the earliest check. The paper's course-deck workspace puts the structural plan in an editable file before any slide is drafted, because a wrong plan makes everything downstream wrong (§4.3).

## Recompile, trace, improve (§6)

The paper's future-work section. This skill implements a version of each idea.

- **Incremental compilation (§6.1).** If stage 1's output is fine and stage 2 needs rework, re-run stage 2 alone. If a voice guide changes, only the stages that load it need to run again. The paper: a stage's Inputs table declares which files it reads, and a change to any of them signals that its output may be stale. `inputs.lock` records the hashes, `status` compares them, and `impact` answers ahead of time.
- **Semantic debugging (§6.2).** ICM gives observability without traceability: when a phrase in stage 3 sounds wrong, the practitioner reads the contract, checks which files it loaded, reads those, and forms a judgment, which is like debugging by reading the source and thinking hard. The paper proposes three aids. Output provenance: lightweight markers linking each section of output to the instruction or reference that produced it, the way debug symbols link a binary to its source. Cross-stage verification: a `Verify` section that re-reads earlier outputs and compares against stated criteria; in the animation workspace an audit of the stage 3 spec against the stage 2 script consistently caught frame-count discrepancies, visual-density mismatches and pacing breaks at scene boundaries. Breakpoints in markdown: "after this instruction, show me what you produced before continuing." `trace`, provenance comments, `## Verify` and `[pause]` are those three ([operations.md](operations.md)).
- **The edit-source principle (§6.3).** Editing an output is patching the binary: it fixes this run. Fixing the contract or the reference fixes every run after it. Creative work is fuzzier than code, and sometimes the person adds what no rule would produce; editing the output is right then. But recurring edits are diagnostic: if the opening gets tightened every time, the contract should say "keep the opening under three sentences"; if the tone drifts formal every time, the voice guide needs a stronger example. The paper proposes tracking output edits across runs and surfacing a pattern after the same kind of edit three runs in a row. `edits.md` and `icm.py edits` do that ([debugging.md](debugging.md)). In the paper's words, if workspaces are only as good as the last human edit of their output, they remain tools; if they improve their own source files over time, they get better with use.

## How strong the evidence is (§4.4–§4.6, §5.4)

When arguing from the paper, say which kind of claim you are making.

- **Published findings the method builds on:** performance drops with long contexts full of irrelevant material (Liu et al.); prompt compression works (Jiang et al.); intermediate steps help reasoning (Wei et al.); chained prompts are more controllable (Wu et al.); the human-automation trust literature (Parasuraman, Lee and See, Horvitz, Shneiderman).
- **Practitioner reports** (an invite-only community of 52, informal conversations rather than structured interviews, open to selection and enthusiasm bias): the U-shaped editing pattern; people without development experience changing stage behavior by editing contracts ("keep scripts under 90 seconds"); three people with no coding experience building workspaces that produced ten-minute animated videos; copying a working workspace for a new format instead of building from nothing; more consistent style adherence with reference and working material separated. Outside the authors' organization (§4.4), researchers at the University of Edinburgh's Neuropolitics Lab have built workspaces, and teams at ICR Research and the Academy of International Affairs in Bonn are developing them; details are under nondisclosure agreements.
- **Untested:** no controlled comparison between scoped loading and a monolithic prompt on the same tasks, so the quality claim rests on the long-context literature and practitioner judgment; all testing used one model family (Claude Opus 4.6 orchestrating, Sonnet 4.6 as sub-agents); whether the five layers generalize across models; whether the order of files inside a layer matters; whether scoping matters less as context windows grow. The human-side arguments, observability, editability and checks, would hold either way.

## Where it does not fit (§5.2)

- Agents that must react to each other in tight, real-time loops: file handoffs are too slow; message-passing frameworks exist for this.
- Many users hitting one pipeline at once: that needs queueing, state isolation and deployment infrastructure. ICM is local-first.
- Branching decided automatically mid-pipeline: a person can choose between stage 3a and 3b after reading stage 2's output, but scripting that choice turns ICM into a framework.

The paper's claim is narrower than "ICM replaces frameworks". For a large, common class of workflows, the sequential, reviewable and repeatable kind, existing frameworks bring more complexity than the problem needs, and that complexity costs opacity, fragility, dependence on a developer, and slower iteration.
