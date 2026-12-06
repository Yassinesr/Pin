# Pīn

**Make the Chinese you know usable.**

**Does this make something the learner previously couldn't understand or use become genuinely accessible?**

One local-first, evidence-driven adaptive Mandarin learning environment. Practical situations, not fixed levels or textbook lessons, determine what language to discover next. Read [governing criterion](docs/35_GOVERNING_LEARNING_CRITERION.md), [vision](docs/00_PRODUCT_VISION.md), [decision register](docs/18_DECISION_REGISTER.md), [roadmap](docs/17_DEVELOPMENT_ROADMAP.md) and [main consolidation](docs/40_MAIN_CONSOLIDATION.md) first. Earlier milestones/specifications are historical where they conflict with these controlling decisions.

## Run locally (development only)
Node >=24, pinned TypeScript 6.0.3, esbuild 0.28.2 and ts-fsrs 6.0.1. Install dependencies with npm install, then:

```powershell
npm run test:all
npm run dev
```

Open http://localhost:8000/apps/web/?profile=v2 for the current practical-v2 experience (eight draft scenario variants, guided reply building, adaptive support and delayed variant revisits). http://localhost:8000/apps/web/ retains the earlier identity development profile for regression and existing local data. Same host and port retain the corresponding IndexedDB profile; the two profiles remain separate and backups are release-specific. No automatic migration or deletion. If a stale service worker controls the origin, use http://localhost:8000/__pin_dev/recover to retire Pīn caches only. Do not clear IndexedDB. No public release or automatic cloud deployment.

## Integrated systems
- [Unified learning system](docs/34_UNIFIED_LEARNING_SYSTEM_V2.md), [runtime](docs/36_UNIFIED_RUNTIME.md), [learner intelligence](docs/37_LEARNER_INTELLIGENCE.md), [adaptive journeys](docs/38_ADAPTIVE_JOURNEYS.md), [practical experience](docs/39_PRACTICAL_EXPERIENCE.md).
- [Reconstruct](docs/31_RECONSTRUCT.md), optional canonical stroke tracing/recall, and [FSRS](docs/29_FSRS_ACCEPTANCE.md), restricted to eligible recognition evidence.
- [Starter content](docs/30_STARTER_CONTENT_ENGINE.md) and [context production](docs/33_CONTEXT_PRODUCTION.md): original draft content, review queues, no unreviewed release.
- [Corpus foundation](docs/32_ADAPTIVE_CORPUS_FOUNDATION.md), [subtitle census](docs/32_SUBTITLE_CENSUS.md), [corpus frontier research](docs/32_CORPUS_FRONTIER.md). Current downloaded file must pass integrity and documented permissions before analysis. Use the pinned, aggregate-only Python pipeline in 32_ADAPTIVE_CORPUS_FOUNDATION as the primary first run; census is a private sensitivity research tool, and Node corpus/frontier is a separate research prototype. Never use these alternative entry points to bypass rights or integrity gates. No raw subtitle lines in Git, app or lessons. Source authorization and output review remain mandatory. No measured inventory yet. Python dependencies: existing primary requirements under pipelines/requirements-corpus.txt; research adapter has separate root requirements-corpus.txt. Do not mix incompatible pinned environments.

## Validation
npm run test:all runs core (including Reconstruct and all journey policies), context and corpus JS suites. npm run content:build builds the draft starter; npm run corpus:fixture runs synthetic corpus analysis. For Python: python -m unittest discover -s tests -p "test_*.py". For browser, run tests/ui_identity.py, tests/ui_assessment.py, tests/ui_reconstruct.py, tests/real_origin.py and tests/real_origin_reconstruct.py with the documented local setup. Existing acceptance records apply only to their tested commits. New integrated strict build, full tests and real-browser QA must pass locally; no fabricated lockfile, permissions, or educational efficacy.
