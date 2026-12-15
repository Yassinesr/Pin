# Pīn

**Make the Chinese you know usable.**

> **Does this make something the learner previously couldn't understand or use become genuinely accessible?**

One local-first, evidence-driven adaptive Mandarin learning environment. Practical situations, not fixed levels or textbook lessons, determine what language to discover next.

## 📂 Documentation Structure (ICM)

This workspace follows [Interpretable Context Methodology](https://arxiv.org/abs/2603.16021) — folder structure serves as agent navigation. See [CONTEXT.md](CONTEXT.md) for system overview and [HOW_ICM_HELPS.md](HOW_ICM_HELPS.md) for workflow guide.

**Start here:**
- **[_factory/vision/](_factory/vision/)** — Criterion, product vision, locked decisions (read first)
- **[AGENTS.md](AGENTS.md)** — Agent routing table (single source of truth)
- **[pipelines/](pipelines/)** — Three transformation pipelines with explicit gates

**By topic:**
- Learning system design → [_factory/learning/](_factory/learning/)
- Content production → [_factory/content/](_factory/content/)
- Technical architecture → [_factory/technical/](_factory/technical/)
- Codebase overview → [runtime/CONTEXT.md](runtime/CONTEXT.md)

## Run locally (development only)
Node >=24, pinned TypeScript 6.0.3, esbuild 0.28.2 and ts-fsrs 6.0.1. Install dependencies with npm install, then:

```powershell
npm run test:all
npm run dev
```

Open http://localhost:8000/apps/web/ for the default course: the practical-v2 experience (eight draft scenario variants, guided reply building, adaptive support and delayed variant revisits) with corpus-informed practical tasks, the adaptive starter bank and corpus-ranked vocabulary. Development builds keep three regression profiles: `?profile=legacy-v2` (the practical-v2 course before those additions), `?profile=legacy-expanded` (the expanded practical tasks) and `?profile=identity` (the earlier identity development profile). Any other `?profile=` value, `v2` included, opens the default. Same host and port retain the corresponding IndexedDB profile; each profile has its own database and backups are release-specific. No automatic migration or deletion. If a stale service worker controls the origin, use http://localhost:8000/__pin_dev/recover to retire Pīn caches only. Do not clear IndexedDB. No public release or automatic cloud deployment.

## Integrated Systems

### Learning System
Adaptive journeys, learner intelligence, evidence-driven scheduling. See [_factory/learning/](_factory/learning/) for design and [pipelines/02_content/CONTEXT.md](pipelines/02_content/CONTEXT.md) for content demand contract.

### Content Production  
Original contextual material with review gates. Draft starter (80 entries, 92 characters), context frames, and demand-driven generation. See [_factory/content/](_factory/content/) and [pipelines/02_content/](pipelines/02_content/).

### Corpus Analysis
Permission-gated statistical analysis. See [pipelines/01_corpus/CONTEXT.md](pipelines/01_corpus/CONTEXT.md) for explicit gates: source verification, permission manifest, approval required before analysis. No raw subtitle lines in Git/app/lessons.

### Runtime
Local TypeScript/IndexedDB with optional Reconstruct (canonical stroke guides) and FSRS (eligible recognition only). See [runtime/CONTEXT.md](runtime/CONTEXT.md) for codebase overview.

## Validation

```powershell
# JavaScript tests (core, context, corpus)
npm run test:all

# Content compilation
npm run content:build

# Python tests
python -m unittest discover -s tests -p "test_*.py"

# Browser smoke tests
python tests/real_origin.py
python tests/ui_identity.py
python tests/ui_assessment.py
python tests/ui_reconstruct.py

# ICM workspace validation
python _tools/links.py    # Validate cross-references
```

Existing acceptance records apply only to their tested commits. New changes must pass local strict build, full tests and browser QA. No fabricated lockfile, permissions, or educational efficacy claims.

## Workspace Status

✅ ICM structure operational — agents navigate via folder contracts  
✅ Three pipeline contracts with explicit gates  
✅ Vision layer always loads first  
✅ Documentation migrated to appropriate layers  
⏭️ Corpus analysis pending source verification  
⏭️ Audio integration pending owner-generated assets

See [ICM_IMPLEMENTATION_SUMMARY.md](ICM_IMPLEMENTATION_SUMMARY.md) for migration details.
