# _releases — Versioned Content Releases

This directory tracks immutable content releases used by the runtime.

## Current releases

### local-draft-3
- **Type:** Identity development profile
- **Status:** Stable, retained for regression
- **IndexedDB namespace:** `local-draft-3`
- **URL:** http://localhost:8000/apps/web/ (bare)

### local-context-v2-draft-1  
- **Type:** Practical-v2 experience
- **Status:** Active development
- **Content:** 8 scenario variants, guided reply building, adaptive support
- **IndexedDB namespace:** `local-context-v2-draft-1`
- **URL:** http://localhost:8000/apps/web/?profile=v2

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
