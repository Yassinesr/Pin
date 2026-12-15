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

Open http://localhost:8000/apps/web/?profile=v2 for the current practical-v2 experience (eight draft scenario variants, guided reply building, adaptive support and delayed variant revisits). http://localhost:8000/apps/web/ retains the earlier identity development profile for regression and existing local data. Same host and port retain the corresponding IndexedDB profile; the two profiles remain separate and backups are release-specific. No automatic migration or deletion. If a stale service worker controls the origin, use http://localhost:8000/__pin_dev/recover to retire Pīn caches only. Do not clear IndexedDB. No public release or automatic cloud deployment.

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

## ICM skills as a Claude Code plugin

This repository is also a plugin marketplace, `icm-tools` (`.claude-plugin/marketplace.json`). Its `icm` plugin carries the two ICM skills from `.claude/skills/` to any project: `icm-architect` (MIT, Jake Van Clief) designs or restructures a workspace, and `icm-operator` runs one. Install it in Claude Code 2.1.275 or later:

```text
/plugin install icm --marketplace Yassinesr/Pin
```

On older versions, run `/plugin marketplace add Yassinesr/Pin`, then `/plugin install icm@icm-tools`. Installed skills are named `icm:icm-architect` and `icm:icm-operator`; `/plugin marketplace update icm-tools` fetches later changes. Inside this repository the same skills already load as project skills, so there is no need to install the plugin here.
