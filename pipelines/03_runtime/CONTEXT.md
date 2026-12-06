# 03_runtime — UI Build Pipeline

One job: Compile TypeScript/esbuild → bundled web application ready for local development or deployment.

## Inputs

### Working (this run)
- `../../packages/learning-engine/*.ts` (session, journeys, intelligence, fsrs, reconstruct)
- `../../packages/local-storage/*.ts` (IndexedDB, backup, versioning)
- `../../apps/web/*.ts` (UI, service worker)
- `../../apps/web/style.css` (Ink & Amber theme)
- Content releases loaded from compiled JSON

### Reference (every run)
- `references/ui-spec.md` (from docs/12_UI_UX_SPECIFICATION.md)
- `references/ui-decisions.md` (from docs/20_UI_DECISION_ADDENDUM.md)
- `references/runtime-spec.md` (from docs/36_UNIFIED_RUNTIME.md)
- `references/practical-experience.md` (from docs/39_PRACTICAL_EXPERIENCE.md)
- `../../_factory/vision/02_decisions.md` (D09, D20-D22, D27-D29 establish UI/behavior policy)
- `../../_factory/technical/architecture.md`

**Do NOT load:** Test files during production build; unreviewed content; external UI frameworks not in package.json

## Process

**All commands run from repository root:**

1. **Development build** (for local testing)
   ```powershell
   npm run dev
   ```
   Runs `scripts/build.mjs` with watch mode → compiles to `build/`, starts dev server at http://localhost:8000

2. **Production build** (when authorized)
   ```powershell
   npm run build
   ```
   Compiles with minification, generates hashes, outputs to `build/`

3. **UI fixture build** (for testing without backend)
   ```powershell
   npm run build:ui-fixture
   ```
   Runs `scripts/build-ui-fixture.mjs` → standalone testing artifact

## Outputs

### Development (to `build/`, gitignored at root)
- Compiled TypeScript → JavaScript ES modules
- Bundled CSS
- Service worker
- Development reload hooks

### Production (to `build/`, when authorized)
- Minified bundles with content hashes
- Static assets ready for hosting
- Service worker with precache manifest
- Build manifest (for rollback/versioning)

## Check

**Gate: Engineering QA + Accessibility + Owner**

### Engineering checklist
- [ ] `npm run test:all` passes (core + context + corpus JS suites)
- [ ] TypeScript strict mode, no type errors
- [ ] Python browser tests pass: `python tests/ui_identity.py`, `tests/ui_assessment.py`, `tests/ui_reconstruct.py`, `tests/real_origin.py`
- [ ] Dev server starts cleanly, both profiles load: `/?profile=v2` (practical-v2) and `/` (identity)
- [ ] 320px mobile + desktop responsive layout
- [ ] Ink & Amber theme in light/dark mode
- [ ] No console errors on fresh load or resume

### Behavioral checklist (from docs/27_BEHAVIORAL_ASSESSMENT.md)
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
- Two profiles work without data loss
- IndexedDB namespaces stable (local-draft-3, local-context-v2-draft-1)
- Service worker cache recovery works (`/__pin_dev/recover`)
- Write `output/check.md` with verdict: `pass` or `fail: <reason>`

**On fail:** Fix root code, recompile, re-test. Do not deploy broken builds.

## Status

- Source `.ts` files modified → needs rebuild
- `build/` exists and dev server runs → development ready
- `output/check.md` first line is `pass` → gate passed, may deploy (when authorized)
- Otherwise → blocked or needs QA

## Current profiles (preserve both)

1. **Identity profile** (`/` bare URL)
   - Profile: `local-draft-3`
   - Earlier development harness
   - Intentionally retained for regression and existing local data

2. **Practical-v2 profile** (`/?profile=v2`)
   - Profile: `local-context-v2-draft-1`
   - Current experience: 8 scenario variants, guided reply building, adaptive support
   - Separate IndexedDB namespace (no cross-contamination)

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
