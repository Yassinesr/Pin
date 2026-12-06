# Pīn — System Overview

## What Pīn is

An adaptive Mandarin learning environment that makes the Chinese you know usable. From absolute beginners through experienced learners, Pīn helps navigate coherent practical situations rather than following fixed textbook lessons. The system observes what you understand, what you produce, and what you retrieve over time — then adaptively selects the next meaningful encounter.

## The three integrated systems

### 1. Corpus Intelligence (`pipelines/01_corpus/`)
**Input:** OpenSubtitles bilingual corpus (19.6M rows, permission-gated)  
**Output:** Character rankings (top 3,000), word-form frequencies, coverage statistics, language graph  
**Purpose:** Determine what Chinese is statistically recurring and contextually useful  
**Gate:** Source verification, aggregate-only analysis, native review before publication

### 2. Content Production (`pipelines/02_content/`)
**Input:** Hand-authored source JSON (starter bank, context frames), corpus statistics  
**Output:** Versioned immutable content releases with review hashes  
**Purpose:** Create original contextual learning material: situations, dialogues, assessments  
**Gate:** Semantic review, family partitioning, audio approval (owner-managed), no unreviewed activation

### 3. Learning Runtime (`runtime/` + `pipelines/03_runtime/`)
**Input:** Compiled content releases, learner's IndexedDB evidence  
**Output:** Adaptive practice sessions, independent assessments, delayed revisits  
**Purpose:** Observable meaningful access to Chinese through practical journeys  
**Gate:** Explicit confirmation, neutral uncertainty, 24-item session cap, immutable evidence replay

## How they relate

```
Corpus Analysis → Language Statistics → Content Demand
                                         ↓
                              Original Reviewed Content
                                         ↓
                              Runtime Compilation
                                         ↓
                            Learner Session (evidence)
                                         ↓
                              Intelligence Projection
                                         ↓
                        Next Adaptive Recommendation
                                         ↓
                              Content Gaps/Demand
```

The corpus informs what language to prioritize. Content production creates reviewed contextual material. The runtime delivers adaptive journeys and captures observations. Learner intelligence projects what's accessible next and identifies content gaps. The loop closes: gaps drive new content demand.

## Critical constraints

1. **Governing criterion:** Every decision filtered through learner accessibility (see `_factory/vision/00_criterion.md`)
2. **Local-first:** No mandatory cloud, accounts, or external dependencies for core function
3. **Evidence integrity:** Separate modalities (written/spoken), explicit assistance, immutable events, independent assessments
4. **Content rights:** Original authored material only; corpus for statistics, never raw lessons
5. **Review gates:** Native QA, accessibility, licensing checks before any public release
6. **Data preservation:** Profile namespaces (local-draft-3, local-context-v2-draft-1) remain stable

## Development workflow

1. Read `_factory/vision/` to understand product direction
2. Check `_factory/vision/02_decisions.md` for existing policy
3. Use `pipelines/*/CONTEXT.md` contracts for each production stage
4. Implement in `runtime/packages/` and `runtime/apps/`
5. Test with `npm run test:all` and Python browser harnesses
6. Verify via `runtime/CONTEXT.md` acceptance criteria

## Status visibility

Status lives on disk:
- Pipeline outputs exist → stage complete
- `check.md` beside output → pass/fail verdict
- `_releases/_index.md` → content release catalog
- IndexedDB (browser) → learner progress (inspect via devtools)
- Git history → all decisions and migrations

No hidden state. An agent can determine current status by reading the filesystem.
