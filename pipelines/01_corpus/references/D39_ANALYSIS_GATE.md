# D39: separate local analysis approval from publication approval in the corpus gate

**Status:** Owner approved option B on 2026-12-15 and it is implemented (see "Decision" below). Proposed earlier the same day.
**Register row:** D39 in `_factory/vision/02_decisions.md`, mirrored in `docs/18_DECISION_REGISTER.md`.

## The conflict, as it stood before D39

- `gate()` in `pipelines/corpus_intelligence.py` (line 94) refuses to run unless the manifest sets both `analysis_approved` and `aggregate_publication_approved` to `true`.
- D38 approves the full OpenSubtitles run for local aggregate analysis only. D19 says publication of statistics is not approved. The owner has not given publication approval.
- So a run that stays inside D38 cannot pass the gate unless someone sets a flag claiming a permission the owner never gave. The 01_corpus contract forbids agents from editing the manifest, so stage 01 stops at step 1.
- The 8 December run did pass the gate. Its manifest (`raw-corpora/opensubtitles-v2024/source.json`) is local and not in Git. `subtitle_source.py prepare` writes neither flag, so they were most likely added by hand. This is an inference: nobody has inspected that manifest since. If it is right, the run's outputs are fine under D38, but its manifest records a publication approval that D38 does not grant.
- The Node path already keeps the two apart. `config/corpus_authorization.example.json` has `analysisApproved` and `aggregatePublicationApproved` as separate fields, `subtitle_source.py` checks only the first, and `32_CORPUS_FRONTIER.md` step 3 says the publication flag stays false unless confirmed.

## Criterion framing (enabling safeguard)

- **Previously inaccessible:** the content pipeline has no repeatable, policy-consistent corpus measurement. The ranks that decide which of the 3,000 starting characters and which word forms a learner meets first (D33) rest on one run whose manifest misstates its permission. That run cannot be repeated without repeating the misstatement.
- **Newly accessible:** learners are not affected directly. Re-runs under D38 become possible without a false flag, so the ranks behind content order can be reproduced and checked. Independent reproducibility verification is still listed as pending under Change control.
- **Mechanism:** the gate checks the permission the owner actually gave, and publication stays behind its own check.
- **Evidence:** engineering checks only: gate unit tests, plus a re-run whose counts match the 8 December outputs. This makes no claim about learning.
- **Safeguards and limitations:** see "What D39 does not change" below.

## Options

**A. The owner grants aggregate publication approval.** The script runs unchanged. This goes beyond the basis the owner gave for D38, and the chain-of-title caveat in the source register (19) is still open. Not recommended unless the owner actually intends to publish statistics.

**B. Split the gate (recommended, approved).**
- `gate()` requires `analysis_approved: true` together with the checks it already makes: reviewer, review date, evidence and dictionary hashes, and the exact shard inventory.
- `aggregate_publication_approved` is no longer needed to run. Its value is copied into `corpus_manifest.json` as `publication_approved`, which is `false` unless the manifest says `true`. The output status stays `measured_local_snapshot_not_release_approved`.
- Any future step that publishes or exports statistics outside `build/corpus/` checks that flag itself. No such step exists today: the flag appears only in the gate, the 01_corpus contract and the example config.
- Port the row-count fix from `dev/corpus-intelligence` (71edce3). It accepts `rows` or `expected_rows` and rejects a manifest where the two conflict. Move the check for that field into `gate()` so a bad manifest fails before the 19.6-million-row pass, not after it. The first failed attempt in the 8 December execution record (bhw83fqdx) hit exactly this.
- Tests, which Change control requires for any rights change: in `tests/test_corpus_intelligence.py`, the gate refuses when `analysis_approved` is missing or false, accepts `analysis_approved: true` with publication false, and still refuses on a missing reviewer or a malformed digest. The written manifest records `publication_approved: false`.
- Contract: 01_corpus step 1 drops `aggregate_publication_approved: true` from the required fields and drops the note about the mismatch.
- The 8 December manifest, which most likely sets `aggregate_publication_approved: true`, is for the owner to correct.
- Migration impact: none on learner data or releases. Existing `build/corpus/` outputs stay as they are.

**C. Re-run through the Node path** (`subtitle_source.py prepare`, then `npm run corpus:analyze`), which already gates on analysis approval alone. No Python change is needed. But the Node analyzer is a separate implementation, so its counts cannot be compared directly with the 8 December outputs. The Python gate also keeps its conflict, and two analyzers stay in use.

## What D39 does not change

- The scope of D38: outputs stay local in `build/corpus/` (gitignored), with no subtitle text in Git, the app or lessons, and no published statistics or redistributed text.
- The chain-of-title caveat in the source register.
- The source, revision, hash, shard inventory, dictionary and row-count checks.
- The rule that no agent creates, edits or sets a flag in the manifest.

## Decision

The owner approved option B on 2026-12-15. The change:

- `pipelines/corpus_intelligence.py`: `gate()` requires `analysis_approved: true` and keeps every other check. A new `manifest_rows()` reads the row count from `expected_rows` or `rows`, rejects a missing, non-positive or conflicting value, and runs inside `gate()`, before the first pass. `corpus_manifest.json` gains `publication_approved`, which is `true` only when the manifest sets `aggregate_publication_approved: true`. The output status is unchanged.
- `tests/test_corpus_intelligence.py`: the gate runs on analysis approval alone, still refuses when `analysis_approved` is missing, false, `"true"` or `1`, and still enforces the review, digest, source, shard and row-count checks. `manifest_rows()` has its own cases. An end-to-end run on a three-row Parquet confirms `publication_approved: false`; it skips unless `requirements-corpus.txt` is installed. Putting the old two-flag gate back, hard-coding the publication flag, or dropping the row check from `gate()` each fails a test.
- `pipelines/01_corpus/CONTEXT.md`: step 1 lists the new required fields, and the check adds item 6, which confirms `publication_approved` in the run's manifest.

Still open:

- The gate has not been run on the full corpus. That needs the owner's local manifest, dictionary and Parquet.
- The owner decides whether to correct the 8 December local manifest.
- Any future publication or export step must check `publication_approved` before anything leaves `build/corpus/`.
