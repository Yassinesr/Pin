# Pīn — implementation handoff

Start with [Product vision](docs/00_PRODUCT_VISION.md), [Coverage Engine](docs/05_FREQUENCY_LEXICON.md), [Infrastructure setup](INFRASTRUCTURE_SETUP.md), [Roadmap](docs/17_DEVELOPMENT_ROADMAP.md) and [Decision register](docs/18_DECISION_REGISTER.md).

These 19 Markdown specifications and supplementary corpus source register supersede earlier conflicting concept documents. The corpus-derived coverage approach replaces all third-party frequency-list dependencies. No actual corpus statistics, approved vocabulary bank, production accounts or validated learning outcomes are included. The redesigned HTML is a runnable UI prototype, not the production stack.

## Specification index
- [00_PRODUCT_VISION](docs/00_PRODUCT_VISION.md)
- [01_PRODUCT_REQUIREMENTS](docs/01_PRODUCT_REQUIREMENTS.md)
- [02_LEARNING_SCIENCE](docs/02_LEARNING_SCIENCE.md)
- [03_BEHAVIORAL_DESIGN](docs/03_BEHAVIORAL_DESIGN.md)
- [04_LANGUAGE_KNOWLEDGE_GRAPH](docs/04_LANGUAGE_KNOWLEDGE_GRAPH.md)
- [05_FREQUENCY_LEXICON](docs/05_FREQUENCY_LEXICON.md)
- [06_PERSONAL_LEARNER_MODEL](docs/06_PERSONAL_LEARNER_MODEL.md)
- [07_ADAPTIVE_LEARNING_ENGINE](docs/07_ADAPTIVE_LEARNING_ENGINE.md)
- [08_EXERCISE_SPECIFICATION](docs/08_EXERCISE_SPECIFICATION.md)
- [09_CONTENT_PIPELINE](docs/09_CONTENT_PIPELINE.md)
- [10_ELEVENLABS_AUDIO_PIPELINE](docs/10_ELEVENLABS_AUDIO_PIPELINE.md)
- [11_ASSESSMENT_SYSTEM](docs/11_ASSESSMENT_SYSTEM.md)
- [12_UI_UX_SPECIFICATION](docs/12_UI_UX_SPECIFICATION.md)
- [13_TECHNICAL_ARCHITECTURE](docs/13_TECHNICAL_ARCHITECTURE.md)
- [14_DATABASE_SCHEMA](docs/14_DATABASE_SCHEMA.md)
- [15_ACCEPTANCE_TESTS](docs/15_ACCEPTANCE_TESTS.md)
- [16_EVALUATION_PROTOCOL](docs/16_EVALUATION_PROTOCOL.md)
- [17_DEVELOPMENT_ROADMAP](docs/17_DEVELOPMENT_ROADMAP.md)
- [18_DECISION_REGISTER](docs/18_DECISION_REGISTER.md)

- [19_CORPUS_SOURCE_REGISTER](docs/19_CORPUS_SOURCE_REGISTER.md)

## Selected design

The approved Everyday layout uses Guided Sheet response rows and segmented progress, with Ink & Amber in both light and dark themes. See [selected UI addendum](docs/20_UI_DECISION_ADDENDUM.md) and [color tokens](config/ui_tokens.json).

## Run the UI prototype

From this directory run `python -m http.server 8000 --bind 127.0.0.1` and open `http://localhost:8000/Pin_UI_Modern.html`. The responsive layout adapts to phone and desktop widths. This is a draft interaction prototype, not the production React application.

## UI smoke checks

Run `python -m pip install playwright` and `python -m playwright install chromium` if needed, then `python tests/ui_smoke.py`. Set `CHROMIUM_PATH` to a local Chromium executable if required. The checked-in report records eight flows across four viewport widths and two themes, with real pointer clicks and keyboard actions, an in-memory storage shim and audio skip.

## Latest palette revision
Green/red replace blue/red correctness semantics; Ink & Amber remains the brand palette. Token-pair contrast calculations are recorded in `tests/UI_COLOR_CONTRAST.json`. The historical interaction report predates the semantic revision. New targeted tests in `tests/UI_SEMANTICS_RESULTS.json` passed eight flows with a storage shim. Real reload and assistive-technology/audio verification remain required.

## Core-first checkpoint
Read [V0 reconciliation](docs/22_V0_RECONCILIATION.md) and [updated roadmap](docs/17_DEVELOPMENT_ROADMAP.md). No cloud or corpus rights requirement for authored starter content. The 80 starter candidates are draft, not approved. Run `npm install` (pinned TypeScript 5.8.3, lockfile not generated in offline environment), `npm run test:core`, then `python -m http.server 8000 --bind 127.0.0.1` and open `http://localhost:8000/apps/web/`. This minimal TypeScript harness is not the production UI; `Pin_UI_Modern.html` remains the visual reference. Run `python tests/ui_semantics.py` for targeted outcome/finish regression (uses storage shim).

## Local milestone 02
See [local milestone](docs/23_LOCAL_MILESTONE.md). The TypeScript development harness now has a draft text-only first-look and practice flow, versioned plans and an IndexedDB adapter. It does not replace the approved visual prototype. `npm run test:core` runs both core test suites (13 tests). Real browser/IndexedDB integration remains unverified.

## Local milestone 03
See [expanded local mechanism and gate status](docs/24_LOCAL_ENGINEERING.md). Run `npm run test:core` (24 tests), `node tests/simulate-local.mjs`, and `python -m unittest discover -s tests -p test_content_review.py -v`. Start `python -m http.server 8000 --bind 127.0.0.1` and open `http://localhost:8000/apps/web/` in a fresh test browser profile. The updated local UI uses IndexedDB v2, the approved color palette, neutral uncertainty, weekly planning and backup controls. The scheduler is a transparent baseline, **not FSRS**. All starter/audio content remains draft. Run `python tests/real_origin.py` locally for reload, concurrent-tab and offline verification; it was blocked by environment policy here. The earlier HTML prototype remains the visual reference. No cloud or production release.

## Current identity checkpoint (local draft 3)
See [identity reconciliation](docs/25_IDENTITY_RECONCILIATION.md). Prioritize the full contextual challenge → reveal → train → apply → recheck loop; the draft text experience restores onboarding, explicit word introduction, three-stage Reveal, actual plan preview, focus modes, guided construction and searchable word/construction evidence. Incomplete probes are quarantined from adaptive selection and evidence summaries. Current tests: `npm run test:core`, `python tests/ui_identity.py`, `node tests/simulate-identity.mjs`, and `python tests/real_origin.py` locally. Earlier UI reports are historical. The v3 development store is separate and does not migrate v1/v2 data. Content/audio approval, actual FSRS, full assessments and real-origin QA remain gates. No public release.

## Current workflow and approved policy (2026-12-05)
From root: `npm install` (once), `npm run dev`, then open **http://localhost:8000/apps/web/**. This rebuilds and reloads on source changes, keeps the previous successful build on errors, uses no-store HTTP and does not register a service worker. Stop any previous static or development server before starting. Use the original hostname and port 8000 to retain its existing v3 IndexedDB profile. If an older static service worker controls that origin, unregister it and remove only Pīn Cache Storage entries once; do not clear IndexedDB. Data created on other ports remains separate; backups are not merged automatically. Static-server offline testing remains separate (`python tests/real_origin.py`). Current checks: `npm run test:core` (37 tests), `python tests/dev_server.py`, `python tests/ui_identity.py`, `python scripts/review_readiness.py`. See [approved policy and sprint](docs/26_APPROVED_POLICY_SPRINT.md). FSRS install, full reviewed content/audio, real browser persistence and release gates remain pending.

## Behavioral assessment checkpoint
See [27_BEHAVIORAL_ASSESSMENT.md](docs/27_BEHAVIORAL_ASSESSMENT.md). Optional check-in introduction, respectful decline, immediate invalidation of unusable checks, and task-specific observation summary. Run `npm run test:core` (41 tests), `python tests/ui_assessment.py`, and `python tests/ui_identity.py`. Local development stays at http://localhost:8000/apps/web/. Actual audio, real-origin persistence, placement and educational validation remain pending.

## Chrome shows an old build
Close all Pīn tabs, stop the previous server, pull the latest main and run `npm run dev`. Open http://localhost:8000/__pin_dev/recover and choose Refresh development assets. This removes the exact Pīn /apps/web/ worker registration and Pīn shell caches, not IndexedDB or localStorage. The development server also serves a retirement worker at the old script URL, rather than returning 404. The static offline server is unchanged. Compare http://localhost:8000/__pin_dev/status with the terminal build generation; a missing status endpoint indicates the wrong server. HTTP-level development tests passed; real browser service-worker lifecycle remains to be verified locally.

## Current checkpoint — FSRS local acceptance (2026-12-05)
The actual ts-fsrs 6.0.1 / FSRS-7 scheduler replaces the fixed-interval baseline for newly planned runs. Node.js >=24, TypeScript 6.0.3 and esbuild 0.28.2 are pinned as described in [29_FSRS_ACCEPTANCE.md](docs/29_FSRS_ACCEPTANCE.md). Owner-reported acceptance on Windows: 45/45 core tests, 8/8 identity flows, 8/8 assessment flows, dev server recovery and real-origin resume/atomic commit/stale-tab/offline shell passed. Use `npm install` and `npm run dev` at http://localhost:8000/apps/web/. The tested dependency lockfile is still to be committed from the owner's checkout; no fabricated lockfile. Prior checkpoints above are historical. Offline practice retrieval beyond the tested shell path, audio, full content approval, native accessibility, and educational evaluation remain open.

## Language content engine draft
Run `npm run content:build` and `npm run test:content` for the expanded starter bank, reviewer queue and audio manifest under `build/content/`. See [30_STARTER_CONTENT_ENGINE.md](docs/30_STARTER_CONTENT_ENGINE.md). Existing playable profile stays on local-draft-3. No linguistic approvals or recordings for this bank. Do not install it over existing learning data.

## Optional Reconstruct experiment
See [31_RECONSTRUCT.md](docs/31_RECONSTRUCT.md). Explore → Reconstruct a character, or accept an optional invitation after an uncertain/incorrect independent written recognition practice response. Four original schematic draft guides; no external assets or automatic grading. Two guided attempts, optional third, blank drawing, comparison and context. Current learner data and FSRS remain unchanged. Run `npm run test:core` and `python tests/ui_reconstruct.py` locally. Candidate branch acceptance pending.

`npm run content:build` also emits `build/content/starter_character_graph.json`, containing draft character nodes and positional membership edges to starter lexeme/sense IDs. No character semantic inference or automatic knowledge propagation.

Reconstruct candidate now has numbered auto-advancing guided strokes, exact canonical fills, a printed-glyph completion stage, nonpunitive skipped-stroke cues and optional delayed blank recall. Test `npm run test:core` and `python tests/ui_reconstruct.py`. See 31.

Current Reconstruct candidate: locally bundled font-derived outline assets for four characters, exact source JSON and original Arphic Public License retained. Accepted strokes fill actual shapes; a full printed glyph follows each trace. Test `npm run test:core` (59 expected), `python tests/ui_reconstruct.py`, `python tests/real_origin_reconstruct.py`, and existing regression suite. No new npm dependency. See 31.

New Reconstruct activities use canonical-recall-v2: from-memory strokes also snap to exact outlines, but the grid starts empty and no future stroke is shown. Legacy activities retain freehand comparison. Expected 61 core tests; candidate acceptance pending.

## Governing learning criterion (owner-mandated)

**Does this make something the learner previously couldn't understand or use become genuinely accessible?**

Apply this as the primary decision and acceptance filter for every Pīn change, prompt and response. Define the learner barrier, practical capability unlocked, mechanism and evidence; retain safeguards and disclose uncertainty. Read docs/35_GOVERNING_LEARNING_CRITERION.md. This applies recursively even when older specifications use different priorities.
