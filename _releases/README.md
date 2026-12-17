# _releases — Versioned Content Releases

This directory tracks immutable content releases used by the runtime.

## Current releases

### local-adaptive-starter-draft-2
- **Type:** Default course
- **Status:** Active development, draft
- **Content:** the practical-v2 experience with corpus-informed practical tasks, the adaptive starter bank and corpus-ranked vocabulary
- **IndexedDB database:** `pin-local-draft-v3`
- **URL:** http://localhost:8000/apps/web/ (bare; any unrecognised `?profile=`, `v2` included, opens it too)

### local-context-v2-draft-1
- **Type:** Practical-v2 experience
- **Status:** Regression fixture, development builds only
- **Content:** 8 scenario variants, guided reply building, adaptive support
- **IndexedDB database:** `pin-local-legacy-context-regression-1`
- **URL:** http://localhost:8000/apps/web/?profile=legacy-v2

### local-practical-expansion-draft-1
- **Type:** Expanded practical tasks, compiled by `pipelines/02_content/practical/`
- **Status:** Regression fixture, development builds only
- **IndexedDB database:** `pin-local-legacy-expanded-regression-1`
- **URL:** http://localhost:8000/apps/web/?profile=legacy-expanded

### local-draft-3
- **Type:** Identity development profile
- **Status:** Regression fixture, development builds only
- **IndexedDB database:** `pin-local-identity-regression-draft-3`
- **URL:** http://localhost:8000/apps/web/?profile=identity

## Release policy

- Each release has immutable IDs and versioned content
- Review hashes track content changes
- No automatic migration between releases
- Learner data namespaced per release (no cross-contamination)

## Adding a new release

1. Compile in `pipelines/02_content/` with review gate passed
2. Create release folder here with manifest
3. Update `_index.md` (generated)
4. Runtime imports via release ID

See [../pipelines/02_content/CONTEXT.md](../pipelines/02_content/CONTEXT.md) for content production pipeline.
