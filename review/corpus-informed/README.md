# Corpus-informed editorial candidate

Base: `bf540a151716c462098ac81c48c7f54423cec6ba`. Original review source: `6a657bdc68571929caa1499d7503e46e83dcb682`.

All 95 flagged review identities have an explicit disposition in `dispositions.json`. This supersedes the earlier AI-only practical correction candidate. The draft sources and full versioned runtime replacements are review material, not a change to the active catalog. No corpus aggregates, raw subtitle text, or native approvals are committed.

## Candidate inventory and executed verification

| Bank | Inventory | Check |
|---|---|---|
| Practical | 83 senses, 29 grammar entries, 69 contexts, 10 dialogues, 15 tasks, 5 journeys | Canonical compiler/refiner and task compiler passed |
| Starter | 80 senses, 228 items, 40 independent checks, 14 support entries | Canonical buildBank passed; original check targets/families retained and exact leakage checks passed |
| Runtime reference | 51 contexts, 3 dialogues | Canonical compiler/refiner passed |
| Refined reference | 48 contexts, 3 dialogues | Canonical compiler/refiner passed |
| Existing app | 13 versioned replacement items and 3 introduction usage notes | Choice uniqueness, unchanged bank/family/target/stimulus and accepted orders checked |
| Six flagged journeys | 72 legacy route traces | Actual nextJourney logic; no repeated item within any trace |

Ten unreferenced grammar placeholders removed. Two practical task versions bumped (ask-price and ask-dish-price). Starter changes affect 28 compiled items including 10 check payloads through direct edits and changed gloss dependencies. The starter compiler still emits draft version 1, so those candidate items must not be imported into a live lineage without new versions. The check-bank inventory and family separation are preserved; this does not establish linguistic equivalence or assessment validity.

## Review and activation boundaries

- Retain context-dependent expressions and the reason-learning objective instead of rejecting valid language because of a preferred alternative. Corpus presence and absence do not prove a particular sense or register.
- Candidate content sources are under this directory, not the canonical active source paths. The generated practical module is a candidate copy. No active catalog, saved progress, or review status is changed.
- Some retained expressions still require native contextual review; e.g. the exact 读书 and 谁给你书 task wording. Author notes in frames and introduction usage notes are not yet rendered learner-facing fields. On activation, ensure journeyPrompt does not override the revised context-specific prompts.
- Full app build, TypeScript tests, browser tests and new canonical review hashes are pending activation. Do not overwrite old versioned definitions in an existing persisted catalog. Review and version all changed content, use an isolated draft lineage or validated migration, and obtain genuine native sign-off before any production release.
- No additional corpus processing is required for this editorial pass.


## Default draft integration (owner-authorized reset)

The current app default uses the corrected practical tasks and versioned runtime revisions in a fresh catalog lineage. The default store atomically replaces only recognized obsolete test snapshots, preserving monotonic revisions; unrelated stores are not erased. Explicit dev-only legacy profiles remain regression fixtures. Usage notes are shown during introductions and in the vocabulary library. The starter and reference banks are compiled for review, not added wholesale to the active learning catalog. Run `npm run content:corpus-informed` for the regenerated pending review queue and CSV, then `npm run test:all`, `python tests/ui_identity.py`, `python tests/ui_practical_expansion.py`, and `python tests/real_origin.py`. No native approval, production release, authentication, or cloud synchronization is implied.

Previous `?profile=expanded` and `?profile=v2` URLs now resolve to the corrected default instead of loading obsolete test evidence. Explicit `identity`, `legacy-expanded`, and `legacy-v2` profiles are development-only regression fixtures with separate regression stores; other old IndexedDB databases are not physically deleted. The reset of the default test snapshot takes place locally on opening the updated app, not remotely at push time.
