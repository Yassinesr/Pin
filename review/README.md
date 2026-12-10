# Pīn — native review pack

Source commit: `6a657bdc68571929caa1499d7503e46e83dcb682`.

Open `native-review.html` in a browser. The pack is completely offline, including review content. Reviewers select their role, enter a reviewer name/date, inspect source, check criteria, and mark decisions. Export all decisions regularly; import that JSON to resume. The CSV is a convenient bulk-review alternative; preserve IDs and hashes and return the edited file. Never treat a reviewer role selection as proof of reviewer credentials. Only real native linguistic review can authorize an attestation. All approvals remain subject to dependency and release validation.

## Inventory

- 1 · Practical expansion: 221 (83 sense, 39 grammar, 69 context, 10 dialogue, 15 task, 5 journey)
- 2 · Existing app content: 105 (69 item, 18 intro, 5 vocabulary, 1 sample, 12 journey)
- 3 · Starter bank: 332 (80 sense, 12 support, 12 construction, 228 item)
- 4 · Context reference bank: 122 (50 sense, 18 grammar, 51 context, 3 dialogue)
- 5 · Refined reference bank: 119 (50 sense, 18 grammar, 48 context, 3 dialogue)

Total: 899 records. Practical queue: 221 canonical hash-bound entities. Starter compiler entries have original entity digests. Existing runtime entries use review-only snapshot hashes. The runtime and refined context reference banks may overlap with other candidates; they are not new unique vocabulary. Historical fixture/expanded predecessors excluded. Audio benchmark, recordings and rights are deferred; no generated audio is provided.

Review order: Practical expansion (senses, grammar, contexts, dialogues, tasks, journeys), existing active app, starter candidates, then reference banks. The pack contains correct answers to reserved independent checks; for authorized reviewers only. No approval is prefilled, no source content is rewritten, no application code or main branch is changed.

The optional native practical attestation export uses the existing `npm run content:practical -- --reviews <path>` contract. It includes only explicit native-role approved/rejected decisions. Revisions and editor decisions are preserved in the all-decisions export and require correction/re-review. This command validates records, not release eligibility.
