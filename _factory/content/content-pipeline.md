# Content production and validation

Version 1.0 | 2026-12-04 | Implementation baseline

## Pipeline
Rights-cleared corpus → candidate lexicon → sense and construction drafts → sentence/dialogue drafts → automated checks → native reviewer → partition assignment → audio generation/review → manifest and release. Machine-generated drafts never directly published. Training/check/research families separated before exposure; near duplicates grouped. Check distractor variants are reserved too. Native reviewer must evaluate entire task, answer options, context and naturalness.

## Validation catalog
V01 IDs unique; V02 refs resolve; V03 NFC/token offsets roundtrip; V04 senses and pronunciations reviewed; V05 pinyin numeric grammar/ü normalization; V06 homophone exclusion across accepted variants; V07 choices distinct and approved, including the word_meaning category (plausible, semantically distinct lexical distractors; reject ambiguity and valid alternate answers); V08 family split disjoint; V09 required audio metadata approved; V10 context-dependent items flagged; V11 accepted construction alternatives; V12 required rights provenance; V13 clip duration/format/checksum; V14 audio transcript and review match exact version; V15 no draft in production; V16 dependencies exist in downloadable pack; V17 deterministic release hashes. Each validator has a negative fixture. Additional rules may be added with IDs, not silently redefined.

## CSV reviewer workflow
`review_id, entity_id, version, hanzi, context, meaning, pronunciation, candidate_answers, reviewer, status, reason, reviewed_at`. Export drafts, reviewer approves/rejects/requests revision; import only if entity/version and checksum match. Revisions return to draft, invalidate affected assets, revalidate. Separate audio-review CSV. Retain audit trail. Private reviewer contacts stored separately.

## Initial scope
80–100 original hand-selected candidate words for engineering, independently reviewed without waiting for corpus clearance; ~500 for first coherent learning experience depending on rights, review and coverage. Include sufficient grammar, training families, new-context families and reserved checks; default 40 check sentence families with one recorded target each and text-only distractors, not forty sentences spread across ten families. Exhaustion explicit. No mandatory corpus-size claim. Original old app content may be audited but no dependency on old dataset.

The initial 80 draft candidates in `content/starter_candidates.tsv` are not ranked, not approved and not a release bank. Add sense/eligibility/partition metadata and review before use outside development. External corpus acquisition remains independently gated.

## Expanded draft bank
See [30](starter-content-engine.md): authored contexts, candidate senses, explicit token offsets and support references, grammar/tile variants, reserved checks, draft audio roles and deterministic review exports. Structural checks do not establish linguistic or near-duplicate approval. Approval import and release activation remain pending.

## Current limitations (from handover, moved from the 02_content contract)

- **Content bottleneck:** 8 practical-v2 variants insufficient for all-level adaptive experience
- **No dynamic generation:** All content hand-authored; LLM generation is draft-only, never runtime
- **Audio pending:** Owner generates; agent prepares specs only
- **Corpus integration incomplete:** Utility rankings are provisional fixtures until corpus analysis passes its gate
