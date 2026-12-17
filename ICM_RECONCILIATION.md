# ICM Reconciliation — Completed 2026-12-06

## Problem

ICM contracts described paths that didn't match executable implementation:
- Contracts referenced `runtime/` wrapper; actual code at root `packages/`, `apps/`, `tests/`, `scripts/`
- Content source contracts referenced `pipelines/02_content/source/`; actual files at root `content/`
- Corpus contracts referenced nested input paths; actual corpus at root `raw-corpora/`
- Duplicate documentation between original `docs/` and new `_factory/` layers

## Solution

Reconciled contracts with actual executable paths without relocating working code:

### Updated contracts
- `AGENTS.md`: Document root-level working directories
- `pipelines/01_corpus/CONTEXT.md`: Correct corpus paths, executable locations
- `pipelines/02_content/CONTEXT.md`: Reference root `content/` for source JSON
- `pipelines/03_runtime/CONTEXT.md`: Build outputs to root `build/`
- `runtime/CONTEXT.md`: Add header noting reference-only status

### Established canonical paths

| Logical concept | Executable path | Contract reference |
|---|---|---|
| Learning engine source | `packages/learning-engine/` | ✅ Matches contracts |
| Web UI source | `apps/web/` | ✅ Matches contracts |
| Tests | `tests/*.{test.mjs,py}` | ✅ Matches contracts |
| Build scripts | `scripts/*.mjs` | ✅ Documented |
| Content source | `content/*.json` | ✅ Documented |
| Corpus executables | `pipelines/*.{mjs,py}` | ✅ Documented |
| Build output | `build/` (root, gitignored) | ✅ Documented |
| Corpus data | `raw-corpora/` (root) | ✅ Documented |

### Validation

```powershell
# All tests pass
npm run test:all
✔ 37 learning core tests
✔ 4 context tests
✔ 5 corpus tests
```

## Benefits

1. **Contracts match reality:** Agents read accurate executable paths
2. **No unnecessary file moves:** Working implementation unchanged
3. **Clear command patterns:** All `npm run` and `node scripts/` from root
4. **Status determinism:** File existence checks reference correct paths
5. **Gate enforcement:** Contracts describe actual verification steps

## Remaining work

### Canonical specification consolidation
- Original `docs/` retained for reference until `_factory/` verified complete
- Some duplicates between pipeline `references/` and `_factory/` layers
- Cross-reference validation needed (`python _tools/links.py` when implemented)

### Pipeline output tracking
- `pipelines/*/output/` directories exist but empty (no runs yet)
- `pipelines/*/output/check.md` gates not yet executed
- Corpus manifest verification blocked on permission approval
- Content review gates blocked on native reviewer

### Documentation debt
- `runtime/` directory now contains only CONTEXT.md (reference)
- Consider moving to `_factory/technical/runtime-reference.md`
- ICM skill templates reference paths that need updating

## Next actionable task

**Gate 2: Native runtime verification**

Execute:
```powershell
# 1. Verify dev server starts
npm run dev

# 2. Test every profile (development build)
# - http://localhost:8000/apps/web/ (default course, local-adaptive-starter-draft-2)
# - http://localhost:8000/apps/web/?profile=legacy-v2 (practical-v2, local-context-v2-draft-1)
# - http://localhost:8000/apps/web/?profile=legacy-expanded (local-practical-expansion-draft-1)
# - http://localhost:8000/apps/web/?profile=identity (identity, local-draft-3)

# 3. Run Python browser tests
python tests/ui_identity.py
python tests/ui_assessment.py
python tests/ui_reconstruct.py
python tests/ui_practical_expansion.py
python tests/real_origin.py

# 4. Document results in pipelines/03_runtime/output/check.md
```

Expected blockers:
- Python/Playwright dependencies may need installation
- Browser automation may require additional setup
- Dev server port conflict possible

## Commit

Reconciled ICM contracts with actual repository structure at f9db2d4. All tests passing. No breaking changes to working code.
