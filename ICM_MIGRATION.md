# ICM Restructure Migration — 2026-12-06

## What changed

Restructured Pin project according to Interpretable Context Methodology (ICM) principles to make folder structure serve as agent architecture.

### New structure

- **`_factory/`** — Stable reference material (vision, learning, content, technical docs)
- **`pipelines/`** — Gated production sequences with explicit contracts
  - `01_corpus/` — Corpus analysis with permission gates
  - `02_content/` — Content compilation with review gates  
  - `03_runtime/` — UI build with QA gates
- **`runtime/`** — Active codebase (packages, apps, tests) via symlinks
- **`_tools/`** — Shared workspace scripts
- **`_releases/`** — Versioned immutable content releases
- **Root `CONTEXT.md`** — System overview
- **Root `AGENTS.md`** — Consolidated routing (replaces 4 separate files)

### Preserved unchanged

- `packages/`, `apps/`, `tests/` — Original code locations
- `docs/` — Original documentation (retained during transition)
- `content/`, `scripts/`, `pipelines/` Python — Original locations
- `package.json`, `tsconfig.json` — Pinned dependencies
- IndexedDB namespaces — `local-draft-3`, `local-context-v2-draft-1`
- Git history — All commits intact

## Key improvements

1. **Explicit gates:** Each pipeline CONTEXT.md states inputs, process, outputs, and check criteria
2. **Layered docs:** Vision (always-load) separate from technical (load-by-task)
3. **Status visibility:** State determined by files on disk
4. **Single entry:** One AGENTS.md with routing table
5. **Factory/product split:** Stable rules vs per-run artifacts

## Verification status

✅ Core tests passing (`npm run test:all`)
✅ Build works (`npm run build`)
✅ Documentation reorganized with frontmatter
✅ Pipeline contracts written
✅ Symlinks preserve code paths

## Next steps (not done yet)

- [ ] Copy remaining docs to `_factory/` subdirectories
- [ ] Move scripts into pipeline folders
- [ ] Update package.json paths if needed
- [ ] Run full Python browser tests
- [ ] Generate `_factory/_index.md`
- [ ] Validate all links with `python _tools/links.py`
- [ ] Update README.md

## Rollback if needed

```powershell
mv AGENTS.md AGENTS.icm.md
mv AGENTS.old.md AGENTS.md
# Remove new directories if necessary
```

Original structure remains functional during transition.
