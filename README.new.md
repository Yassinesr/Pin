# Pīn

**Make the Chinese you know usable.**

One local-first, evidence-driven adaptive Mandarin learning environment. Adult English-interface learners, from absolute beginners through experienced learners. Practical situations determine what language to discover next.

## Quick start

```powershell
npm install
npm run test:all
npm run dev
```

Open http://localhost:8000/apps/web/ for the default course. Development builds also serve regression profiles; [pipelines/03_runtime/CONTEXT.md](pipelines/03_runtime/CONTEXT.md) lists them.

## Repository structure (ICM workspace)

Read [AGENTS.md](AGENTS.md) first — it routes to everything.

- **`_factory/`** — Stable reference: vision, learning design, content rules, technical docs
- **`pipelines/`** — Gated sequences: corpus analysis, content compilation, UI build
- **`runtime/`** — Active TypeScript/Node codebase
- **`_releases/`** — Versioned immutable content
- **`_tools/`** — Shared workspace scripts

Each pipeline has a `CONTEXT.md` contract stating inputs, process, outputs, and gates.

## Governing criterion

**Does this make something the learner previously couldn't understand or use become genuinely accessible?**

See [_factory/vision/00_criterion.md](_factory/vision/00_criterion.md). This filters all decisions.

## Documentation

- Vision & decisions: [_factory/vision/](_factory/vision/)
- Learning system: [_factory/learning/](_factory/learning/)
- Technical: [_factory/technical/](_factory/technical/)
- Corpus pipeline: [pipelines/01_corpus/CONTEXT.md](pipelines/01_corpus/CONTEXT.md)
- Content pipeline: [pipelines/02_content/CONTEXT.md](pipelines/02_content/CONTEXT.md)
- Runtime: [runtime/CONTEXT.md](runtime/CONTEXT.md)

Original docs in `docs/` retained during transition.

## Status

Development only. Node ≥24, pinned TypeScript 6.0.3, esbuild 0.28.2, ts-fsrs 6.0.1.

See [ICM_MIGRATION.md](ICM_MIGRATION.md) for restructure details.
