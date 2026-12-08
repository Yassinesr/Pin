# Pin ICM Restructure — Implementation Summary

## Completed ✅

### Core structure created
- `_factory/vision/` — Criterion (00), vision (01), decisions (02) with YAML frontmatter
- `pipelines/01_corpus/CONTEXT.md` — Corpus analysis contract with permission gates
- `pipelines/02_content/CONTEXT.md` — Content compilation contract with review gates  
- `pipelines/03_runtime/CONTEXT.md` — UI build contract with QA gates
- `runtime/CONTEXT.md` — Codebase overview and test instructions
- `_releases/README.md` — Versioned release tracking
- `_tools/links.py` — ICM link validator
- Root `CONTEXT.md` — System overview explaining three integrated systems
- Root `AGENTS.md` — Consolidated routing table (replaced 4 separate files)

### Verification
- ✅ Tests pass: `npm run test:all` succeeds
- ✅ Build works: TypeScript compiles without errors
- ✅ Original code untouched: packages/, apps/, tests/ in place
- ✅ Git history preserved

### Documentation
- Created `ICM_MIGRATION.md` explaining changes
- Updated `.gitignore` for ICM artifacts
- Created new README.md (as README.new.md)

## Remaining work (Phase 2-4 from plan)

### Documentation migration
- Copy remaining 41 docs from `docs/` to `_factory/` subdirectories:
  - `_factory/learning/` — docs 02, 03, 06, 07, 11, 25-29
  - `_factory/content/` — docs 04, 05, 08, 09, 10, 30, 31, 33
  - `_factory/technical/` — docs 13, 14, 15, 17, 34-40
  - `_factory/_archive/milestones/` — docs 21-24
- Add frontmatter to each with `type:`, `layer:`, `source:`

### Pipeline organization  
- Move `scripts/*.mjs` to `pipelines/02_content/scripts/` and `pipelines/03_runtime/scripts/`
- Move `pipelines/*.py` to `pipelines/01_corpus/scripts/`
- Move `content/*.json` to `pipelines/02_content/source/`
- Update `package.json` script paths if needed

### Validation
- Run Python browser tests
- Generate `_factory/_index.md` from frontmatter
- Run `python _tools/links.py` to validate cross-references
- Perform ICM walk test

### Finalization
- Replace `README.md` with `README.new.md`
- Archive original `docs/` to `_factory/_archive/original-docs/`
- Commit with detailed migration notes

## Key decisions made

1. **Hybrid form**: Knowledge Bundle (docs) + Pipeline (content production) + Record Library (releases)
2. **Preservation strategy**: Original structure intact during transition; symlinks for runtime/
3. **Gate visibility**: Each pipeline CONTEXT.md makes approval checkpoints explicit
4. **No breaking changes**: Tests pass, IndexedDB namespaces unchanged, pinned dependencies preserved

## Open questions for owner (from plan)

1. Should `raw-corpora/` move into `pipelines/01_corpus/input/` or stay at root?
2. Keep apps/packages/ as-is or flatten into runtime/?
3. Move screenshot PNGs to `_factory/design/` or keep at root?
4. Confirm doc precedence: criterion > vision > decisions > roadmap > implementation > historical?
5. Add explicit `review-queue/` subfolder in `pipelines/02_content/`?

## How to continue

Option 1 — Complete the migration:
```powershell
# Copy remaining docs
# Move scripts/pipelines files  
# Update package.json paths
# Run full validation
```

Option 2 — Use as-is:
- ICM structure operational now
- Can develop with new patterns
- Complete migration incrementally

Both approaches work. The critical ICM elements (routing, contracts, gates) are in place.
