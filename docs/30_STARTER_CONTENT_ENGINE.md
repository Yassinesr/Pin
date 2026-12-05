# Starter language content engine — 2026-12-05

Status: authored engineering draft; not approved or activated. Existing local-draft-3 data and FSRS implementation unchanged.

## Inventory
- entries: 80
- isolatedWrittenCandidates: 42
- contextOnlyOrDeferred: 38
- practiceSentences: 80
- checkSentences: 40
- grammar: 12
- construction: 12
- recognition: 84
- items: 228
- constructions: 12
- audioDrafts: 200
- reviewed: 0

80 original lexeme IDs, pinyin and introductory examples retained from starter_review.tsv. Each has a candidate sense, POS, contextual usage, advisory prerequisite hints and explicit out-of-bank support tokens. Every entry has one authored practice sentence and four English choices with meaning contrasts; three reveal steps. Forty separate authored check sentence families are reserved without hints (40 primary targets, not every entry individually checked). Twelve grammar and twelve guided tile variants share their corresponding practice family (not independent transfer). Candidate constructions link to additional distinct contextual families. Written recognition is limited to candidate entries with authored distractors; probe/practice word reuse is labelled repeated lexical exposure. All audio roles are pending: A introductions, B practice sentences, C checks. No recordings or reviewed isolated audio pairs. No corpus frequency or coverage claim.

## Build and review
- npm run content:build
- npm run test:content
- npm run test:core (adds four structural tests)

Generated under ignored build/content/: starter_bank_draft.json, starter_release_draft.json, starter_review_queue.csv (UTF-8 BOM, full payload and SHA256 per entity), starter_audio_manifest.json, starter_manifest.json. Draft-only compiler refuses approved status and --require-approved. Review queue export only; version-bound approval import and separate rights/asset verification remain to implement. Reviewer must inspect intended senses, naturalness, pinyin and sandhi, ambiguity, support-word burden, valid alternate orders, construction grouping and near-duplicate leakage. Exact sentence duplicate, introduction/check and grammar/tile/check overlaps rejected. Candidate prerequisite edges are advisory, not validated sequencing. Intro examples retained as authored drafts, not all segmented. Contextual token glosses reference candidate lexeme glosses, not reviewed contextual senses; support tokens explicit but not scored. No approved entities.

## Integration boundary
Runtime-shaped Release JSON deliberately not loaded by app. Current planner requires isolated first-look evidence and cannot yet introduce context-only targets appropriately; matched audio requires approved recordings and reviewed eligibility. Next implement bounded context-first pathway and explicit draft-profile opt-in; do not migrate existing IndexedDB or pretend audio playable. FSRS remains recognition-only. Dictation, passages/dialogues, full language graph, research partition, audio asset generation and approved release packaging not included.

## Verification
The actual buildBank function ran against the full authored source and six negative mutations in the repository-editing environment; all structural checks and negative rejections passed. Node CLI export, four Node test groups, runtime integration and native linguistic review have not been executed here. Owner can run commands above. No new dependencies, corpus acquisition, paid synthesis, cloud mutations or learning-data migration. Keep source and compiler together when reverting.

The Reconstruct candidate adds `starter_character_graph.json`, positional orthographic membership only. No inferred character definitions or linguistic approvals. See 31.
