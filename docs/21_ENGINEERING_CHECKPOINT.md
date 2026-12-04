# Engineering checkpoint 01 — fixture foundation and infrastructure readiness

2026-12-04. Owner approved proceeding after the selected Ink & Amber UI with green/red feedback. Product and visual rules remain locked. This is not a completed G0 or G1 gate, nor a production application.

## What is implemented
- `pipelines/coverage.py`: dependency-free Python 3.10+ kernel using presegmented lexeme IDs and None for unresolved included tokens.
- Deterministic source/genre stratum and family split, with a roughly 20% held-out family count rounded upward and at least one family in each partition; reject small strata, cross-stratum families and exact duplicate token sequences rather than silently resolve them.
- Development-only ranking with deterministic Unicode lexeme-ID tie-break, counts and document dispersion; exact integer comparisons at 80/90/95/98/99 percent; frozen development prefix evaluated on heldout, unknowns and OOV included. No production corpus figures.
- 11 unit tests in `tests/test_coverage.py`. Local Python 3.13.5 run passed 11/11; CLI rejects external input.
- Run from repository root: `python -m unittest discover -s tests -p test_coverage.py -v`, then `python -m pipelines.coverage`. Output is explicitly synthetic. Do not expose it to learners as coverage.

## Owner setup — no purchases required for this checkpoint
| Order | Service | Action | Evidence needed |
|---|---|---|---|
| 1 | GitHub | Already connected private repo. Configure owner review and MFA; verify secret scan and CI permissions. | Repo owner, main SHA, protection settings |
| 2 | Cloudflare | Sign in/create account at https://dash.cloudflare.com/sign-up; create a private/restricted staging project when access controls are available. No domain purchase yet. | Account ownership, staging URL and access policy |
| 3 | Supabase | https://supabase.com/dashboard — create owner-controlled org; select region only after connectivity/data review. Start with one nonproduction project. | Project ref, region, public URL; secret keys remain local |
| 4 | R2 | Enable staging bucket only after reviewing billing requirements. Keep write credentials restricted; no corpus or private learner data in public buckets. | Bucket name and read/write policy |
| 5 | ElevenLabs | https://elevenlabs.io/ — create account if not already owned; do not activate paid plan until model/license/budget are approved. | Plan and permitted commercial use, private key locally |
| 6 | Resend and domain | Deferred until domain selection and external email verification are required. | Verified sending domain before external auth |

Never transmit secrets in chat or commit them. Use local ignored environment files and service dashboards. See INFRASTRUCTURE_SETUP.md. No service account has been created or activated by this checkpoint. No charges authorized. Singapore remains a candidate, not a verified network choice.

## Next technical work
1. Confirm local stack choice (React/Vite/TypeScript, Capacitor later); keep all service integrations replaceable. Scaffold with pinned dependencies and lockfile after runtime/dependency verification. Do not assume a cloud deployment works.
2. Re-run current UI prototype regression in real browser including storage and keyboard; actual screen reader and audio verification separate. The prior interaction results predate green/red change.
3. Source-rights manifest and legal/permission review before any external corpus download or production-derived claims. Fixture CLI cannot ingest a corpus. Implement immutable hashes, normalization, near-duplicate grouping, tokenizer and segmentation audit, rights gate, per-genre reporting and snapshot outputs before G1. Current kernel is in-memory, not a scalable ingestion system; group IDs and lexeme IDs must come from validated upstream pipeline.
4. Once G0 and relevant source rights pass, integrate approved content and test-only audio, then build event reducer and adaptive engine. Do not implement full product breadth before first complete experience.

## Open decisions
24 scored-item cap remains in force; total session composition not resolved. Partial-check production rule remains proposed. Infrastructure stack/region and cloud plan remain provisional; no real corpus, native audio or learning-efficacy results.
