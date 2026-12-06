# Pīn — Adaptive Mandarin Learning

**Identity:** Make the Chinese you know usable. One local-first, evidence-driven adaptive Mandarin learning environment.

**Governing criterion:** Does this make something the learner previously couldn't understand or use become genuinely accessible? Read `_factory/vision/00_criterion.md` before proposing or changing anything.

## Where to go

| Task | Start here |
|---|---|
| Understand product vision and criterion | `_factory/vision/` |
| Find a decision or policy | `_factory/vision/02_decisions.md` |
| Implement learning features | `_factory/learning/` + `runtime/CONTEXT.md` |
| Work on content production | `_factory/content/` + `pipelines/02_content/CONTEXT.md` |
| Run corpus analysis | `pipelines/01_corpus/CONTEXT.md` |
| Build UI or compile runtime | `pipelines/03_runtime/CONTEXT.md` |
| Run tests or dev environment | `runtime/CONTEXT.md` |
| Review technical architecture | `_factory/technical/` |
| Access historical context | `_factory/_archive/milestones/` |

## Repository structure

- **`_factory/`** — Stable rules, vision, constraints (read-only reference material)
  - `vision/` — Always-load essentials: criterion, product vision, decisions
  - `learning/` — Learning system design: science, behavior, assessment, FSRS
  - `content/` — Content rules: language graph, content pipeline, audio specs
  - `technical/` — Architecture, roadmap, acceptance criteria
  - `_archive/` — Historical milestones and superseded docs

- **`pipelines/`** — Gated production sequences
  - `01_corpus/` — Corpus analysis: OpenSubtitles → character/word rankings
  - `02_content/` — Content compilation: source JSON → reviewed releases
  - `03_runtime/` — UI build: TypeScript/esbuild → bundled web app

- **`runtime/`** — Active TypeScript/Node codebase
  - `packages/` — learning-engine, local-storage
  - `apps/web/` — UI, styles, service worker
  - `tests/` — Core, identity, assessment, real-origin harnesses
  - `build/` — Compiled output (gitignored)

- **`_releases/`** — Versioned immutable content releases
  - `local-draft-3/` — Identity development profile
  - `local-context-v2-draft-1/` — Current practical-v2 experience

- **`_tools/`** — Shared workspace scripts
  - `dev-server.py` — Development HTTP server
  - `links.py` — ICM link validation (to add)
  - `index.py` — Documentation index generator (to add)

## Load discipline

Load only what your task needs. Each working folder has its own `CONTEXT.md` contract stating exact inputs, process, outputs and checks. Contracts + their inputs stay under ~8,000 tokens each.

## ICM compliance

This workspace follows Interpretable Context Methodology (Van Clief & McDermott, arXiv:2603.16021):
- One folder, one job
- Numbered folders encode sequence
- Factory (stable) separate from product (per-run)
- Status lives on disk
- Every step ends at a check

## Compatibility notes

**Legacy paths during migration:**
- Original `docs/` retained until `_factory/` verified
- Original `scripts/` and `pipelines/` Python files retained until pipeline restructure complete
- Original `content/*.json` retained until moved to `pipelines/02_content/source/`

Agents: when in doubt, check both old and new locations. Prefer new paths for new work.
