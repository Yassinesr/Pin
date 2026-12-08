# FSRS local acceptance — 2026-12-05

## Provenance and scope
Owner reported acceptance output from Windows, Node.js v26.14.0 and Python 3.13 on candidate commit e1e45a34b9ce3f7621af934da493c0187c175e78. This records the user's reported results, not an independent execution by the assistant. The tested candidate's implementation files are unchanged in this promotion; only documentation is updated. The preceding main was bf79327045b358e24ee2679d304c7f51283f22ac. No production release, cloud changes, paid generation, content promotion or learner trial.

## Reported verification
- npm installation succeeded; npm reported zero vulnerabilities at installation time (not a security certification).
- TypeScript 6.0.3 with ESNext.Temporal, strict/noEmitOnError, actual ts-fsrs 6.0.1 and esbuild 0.28.2.
- npm run test:core: 45 tests, 45 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo, duration_ms 245.8727. Includes four real-library FSRS tests, with parity, eligibility, modality isolation, replay and active session policy.
- python tests/dev_server.py: "Dev server: initial build, no-store, reload generation, change detection, failed-build retention, recovery passed".
- python tests/ui_identity.py: "8/8 browser flows passed (memory adapter)".
- python tests/ui_assessment.py: "Pīn TypeScript + local FSRS browser bundle ready." and "8/8 assessment browser flows passed (memory adapter)".
- python tests/real_origin.py: build succeeded and "Real-origin draft resume, atomic commit, stale-tab rejection and offline shell checks passed".
- Memory UI tests use actual scheduler and application bundle but substitute storage. Real-origin script exercises first-look response/draft persistence and offline shell resume, not all offline recognition scheduling or actual audio. No evidence here of a native screen reader test or learning outcome.

## Accepted implementation
New sessions use actual FSRS-7 through the pinned library, not the fixed-interval approximation. Existing raw recognition observations are replayed in canonical local append order; historical events and stored plans remain unchanged. Active legacy runs retain baseline policy. Independent unassisted recognition maps correct to Good, incorrect and not_sure to Again; assisted, assessment, sentence/construction and unavailable responses do not update retrieval. Written/audio identities remain distinct. Parameters in 28 are engineering defaults, not calibrated retention outcomes. No database reset or migration. Dev port remains 8000; bundle local, no CDN.

## Remaining gates and reproducibility
Owner-generated package-lock.json is not present on the remote tested branch. Retain it from the successful local installation, inspect it, and commit it to main; no invented integrity hashes. Direct package versions are pinned but complete transitive reproducibility remains open until the lockfile is tracked. Verify clean npm ci and repeat acceptance after that. Actual approved content/audio, offline recognition exercise with actual scheduler updates, end-to-end listening/dictation, full placement, backup coverage, accessibility and educational validation remain pending. The earlier baseline test results and candidate failure records remain historical.

## Next milestone
Expand the authored 80-entry starter bank into reviewed contextual exercises, with explicit senses, prerequisites, families, distractors, practice/check partition, audio manifests and unscored introductions. No draft linguistic approval or corpus-derived frequency claim. Preserve assessment cap, separation, exclusion and behavioral contract; no visual redesign.

## Rollback
If necessary revert the FSRS implementation changes using a new commit; do not force-reset shared main or delete IndexedDB. Export a backup before testing. Legacy scheduler is preserved in source; a rollback needs to account for open FSRS-versioned sessions and changed due dates, rather than silently overwrite their evidence.
