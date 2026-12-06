# Technical Layer

## Purpose
How Pin is built: architecture, database, UI/UX, testing, evaluation, and development roadmap.

## Key Documents

### Architecture
- **architecture.md** — Technical architecture overview
- **technical/technical-architecture.md** — Unified runtime implementation
- **database-schema.md** — IndexedDB schema and storage contracts
- **consolidation.md** — Main branch consolidation status

### Product
- **requirements.md** — Product requirements document
- **roadmap.md** — Development roadmap and priorities

### UI/UX
- **ui-spec.md** — UI/UX specification (Everyday layout, Reveal, Reconstruct)
- **ui-decisions.md** — UI decision addendum (Ink & Amber, accessibility)

### Quality
- **acceptance-tests.md** — Test suite and acceptance criteria
- **evaluation-protocol.md** — Evaluation and research protocol

## Status
✅ Active — Guides current implementation

## Related
- Runtime contract: `runtime/CONTEXT.md`
- UI pipeline: `pipelines/03_runtime/CONTEXT.md`

## Tests
Run from project root:
```powershell
npm run test:all           # All JavaScript tests
python tests/real_origin.py  # Browser smoke tests
```
