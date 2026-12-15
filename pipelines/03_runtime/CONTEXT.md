# 03_runtime — UI Build Pipeline

One job: Compile TypeScript/esbuild → bundled web application ready for local development or deployment.

## Inputs

### Reference (every run)
- `../../_factory/technical/unified-runtime.md` (runtime specification)
- `../../_factory/technical/technical-architecture.md`
- `../../_factory/vision/02_decisions.md` (D09, D20-D22, D27-D29 establish UI/behavior policy)

### Read by the commands (this run)
- `../../packages/learning-engine/*.ts` (session, journeys, intelligence, fsrs, reconstruct, content modules including practical-expansion.generated.ts from 02_content/practical)
- `../../packages/local-storage/*.ts` (IndexedDB, backup, versioning)
- `../../apps/web/*.ts` (UI)
- `../../apps/web/style.css` (Ink & Amber theme), `../../apps/web/index.html`, `../../apps/web/sw.js` (service worker)
- `../../resources/` (course data and reviewed audio the build reads)
- `../../tsconfig.json`, `../../scripts/build.mjs`

**Do NOT load:** Test files during production build; unreviewed content; external UI frameworks not in package.json; the UI specifications (reviewers use them at the check)

## Process

**All commands run from repository root:**

1. **Local build**
   ```powershell
   npm run build
   ```
   Runs `scripts/build.mjs`: `scripts/course.mjs` regenerates the course modules (`packages/learning-engine/{contexts,glyphs,lexicon}.generated.ts`, gitignored) from `resources/`, `tsc` compiles to `build/packages/` and `build/apps/`, esbuild bundles `build/apps/web/main.js`. `npm run test:core` runs this build itself.

2. **Development server** (for the check)
   ```powershell
   npm run dev
   ```
   Runs `scripts/dev.mjs`: rebuilds on source edits, serves http://localhost:8000

3. **Hosted build** (only when the owner authorizes a deployment)
   ```powershell
   npm run build:amplify
   ```
   Needs `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY`; packages released assets, `release.json` and the service worker into `build/amplify-site/`

## Outputs

- `../../build/packages/`, `../../build/apps/` (compiled ES modules, the `main.js` bundle and listening page; gitignored at root)
- `../../build/amplify-site/` (hosted build, only when authorized)

## Check

**Gate: Engineering QA + Accessibility + Owner**

Reviewers check against [ui-ux-specification.md](../../_factory/technical/ui-ux-specification.md), [ui-decision-addendum.md](../../_factory/technical/ui-decision-addendum.md) and [practical-experience.md](../../_factory/learning/practical-experience.md).

### Engineering checklist
- [ ] `npm run test:all` passes (core + context + corpus JS suites)
- [ ] TypeScript strict mode, no type errors
- [ ] Python browser tests pass: `python tests/ui_identity.py`, `tests/ui_assessment.py`, `tests/ui_reconstruct.py`, `tests/ui_practical_expansion.py` (profile routing), `tests/real_origin.py`
- [ ] Dev server starts cleanly and every profile under Current profiles loads
- [ ] 320px mobile + desktop responsive layout
- [ ] Ink & Amber theme in light/dark mode
- [ ] No console errors on fresh load or resume

### Behavioral checklist (from [behavioral-assessment.md](../../_factory/learning/behavioral-assessment.md))
- [ ] Explicit confirmation for all scored responses
- [ ] Neutral "not sure" distinct from wrong
- [ ] 24-item session cap enforced
- [ ] Pause/resume exact state preservation
- [ ] Stale tab/reload recovery works
- [ ] Keyboard navigation complete
- [ ] Screen reader: landmarks, announcements, focus management

### Accessibility checklist
- [ ] WCAG AA color contrast (4.5:1 text, 3:1 UI)
- [ ] Non-color-only feedback (green ✓ + "Correct", red ✗ + "Incorrect")
- [ ] Touch targets ≥44×44px
- [ ] Reduced motion respected
- [ ] Semantic HTML (not div soup)

### Pass criteria
- All tests pass locally
- Every profile works without data loss
- Each profile keeps its own IndexedDB database, named as under Current profiles
- Service worker cache recovery works (`/__pin_dev/recover`)
- Write `output/check.md` with verdict: `pass` or `fail: <reason>`

**On fail:** Fix root code, recompile, re-test. Do not deploy broken builds.

## Status

Reported by the icm-operator skill's `status`:
- a source file or the 02_content/practical module changed since the last stamp → needs rebuild
- `build/apps/` exists and the dev server runs → development ready
- `output/check.md` first line is `pass` → gate passed, may deploy (when authorized)
- Otherwise → blocked or needs QA

## Current profiles (preserve all four)

`apps/web/main.ts` reads `?profile=` only in dev builds. The three named profiles are regression fixtures; any other value, `v2` and `expanded` included, opens the default.

| URL | Release | IndexedDB database |
|---|---|---|
| `/` | default course, `local-adaptive-starter-draft-2`: corpus-informed practical tasks plus the adaptive starter bank | `pin-local-draft-v3` |
| `?profile=legacy-v2` | practical-v2 context course, `local-context-v2-draft-1` | `pin-local-legacy-context-regression-1` |
| `?profile=legacy-expanded` | practical expansion from 02_content/practical, `local-practical-expansion-draft-1` | `pin-local-legacy-expanded-regression-1` |
| `?profile=identity` | identity harness, `local-draft-3` | `pin-local-identity-regression-draft-3` |

## Dependencies

- Node >=24
- TypeScript 6.0.3 (pinned)
- esbuild 0.28.2 (pinned)
- ts-fsrs 6.0.1 (pinned, FSRS-7 algorithm)
- Python 3.13 (for browser tests)
- Chromium/Playwright (for real-origin tests)

## Notes

- **Executables at root:** `scripts/build.mjs`, `scripts/dev.mjs`, all tests at `tests/`
- **Build output at root:** `build/` directory (gitignored)
- **No automatic migration** between profiles or releases
- **Same host:port required** for IndexedDB identity
- **Service worker cache**: only Pīn assets removed by recovery; IndexedDB untouched
- **Production deployment**: owner authorization required; no automatic cloud push
- Current build is local development only; proposed React/Vite/Capacitor stack (D11) pending owner confirmation
