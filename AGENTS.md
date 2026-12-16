# Pīn — Adaptive Mandarin Learning

**Identity:** Make the Chinese you know usable. One local-first, evidence-driven adaptive Mandarin learning environment.

**Governing criterion:** Does this make something the learner previously couldn't understand or use become genuinely accessible? Read `_factory/vision/00_criterion.md` before proposing or changing anything.

## Where to go

| Task | Start here |
|---|---|
| Pick up current state, hard rules and known pitfalls (dated snapshot) | `HANDOVER.md` |
| Understand product vision and criterion | `_factory/vision/` |
| Find a decision or policy | `_factory/vision/02_decisions.md` |
| Implement learning features | `_factory/learning/` + `runtime/CONTEXT.md` |
| Work on content production | `_factory/content/` + `pipelines/02_content/CONTEXT.md` |
| Run corpus analysis | `pipelines/01_corpus/CONTEXT.md` |
| Build UI or run dev server | Root `npm run dev` / `npm run build` |
| Run tests or dev environment | Root `package.json` + `tests/` |
| Review technical architecture | `_factory/technical/` |
| Access historical context | `_factory/_archive/milestones/` |
| Execute scored improvement climb | `.claude/skills/hill-climb/` + `_factory/technical/engineering-verification.md` |
| Run a pipeline stage, see what is stale, trace or improve its output | `icm:icm-operator` skill from the `icm` plugin (setup: `HANDOVER.md` §4) |

## Repository structure

- **`_factory/`** — Stable rules, vision, constraints (read-only reference material)
  - `vision/` — Always-load essentials: criterion, product vision, decisions
  - `learning/` — Learning system design: science, behavior, assessment, FSRS
  - `content/` — Content rules: language graph, content pipeline, audio specs
  - `technical/` — Architecture, roadmap, acceptance criteria
  - `_archive/` — Historical milestones and superseded docs

- **`pipelines/`** — Gated production sequences (executable scripts at root `pipelines/`)
  - `01_corpus/` — Corpus analysis contracts, manifests, outputs
    - Scripts: `pipelines/analyze_corpus.mjs`, `pipelines/corpus_intelligence.py`
  - `02_content/` — Content compilation contracts
    - Source: `content/*.json` (root level)
    - Scripts: `scripts/compile_*.mjs`
  - `03_runtime/` — UI build contracts (reference only)
    - Actual build: `scripts/build.mjs`, `scripts/dev.mjs`

- **Active codebase** (root-level, no `runtime/` wrapper)
  - `packages/` — learning-engine, local-storage
  - `apps/web/` — UI, styles, service worker
  - `tests/` — Core, identity, assessment, real-origin harnesses
  - `scripts/` — Build, dev server, content compilation
  - `build/` — Compiled output (gitignored)
  - `content/` — Source JSON (working directory for content production)

- **`_releases/`** — Release catalog: `README.md` lists each release and the URL profile that serves it
  - No release folders yet: releases are defined in `packages/learning-engine/` (`content.ts`, `*-release.ts`)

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
- Original `docs/` retained until `_factory/` verified complete
- Root-level `packages/`, `apps/`, `tests/`, `scripts/` are the working directories (no `runtime/` wrapper yet)
- Root-level `content/` contains source JSON (links to `pipelines/02_content/source/` in contracts)
- Pipeline executables at root `pipelines/*.{mjs,py}` and `scripts/*.mjs`

Agents: when in doubt, check contracts for logical flow, but execute from root-level paths.
