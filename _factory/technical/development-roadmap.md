# Development roadmap and gates — local core first

2026-12-04 | Updated after owner review. The locked product vision remains unchanged.

| Gate | Deliverable | Exit criteria |
|---|---|---|
| L0 | Local TypeScript core and development harness | Deterministic typed observations, confirm-only commits, local build/test, approved UI as reference |
| L1 | Original starter bank and schemas | 80–100 handpicked candidates reviewed; senses, eligibility, families, validation, no external corpus requirement |
| L2 | Local learning mechanism | First look, event reducer, deterministic session planner, retrieval scheduling, hints, transfer, review, local persistence, voice separation |
| L3 | First playable text experience | Guest→practice→finish/resume→independent text check; real-origin persistence, copy/accessibility and offline QA |
| L4 | First complete local experience | Reviewed local audio, listening and dictation, matched probes, delayed checks, export/import, technical and linguistic QA |
| G-E | Early evaluation | Human trials only when authorized; simulations/expert review otherwise, educational gate open |
| C0 | Optional cloud setup (parallel, not a local prerequisite) | Owner accounts, security, staging, connectivity, budget; no paid activation without approval |
| C1 | Optional cloud integration | Auth/sync, RLS, backup, device isolation, delivery, owner-approved staging after local core stable |
| X0 | Corpus-driven expansion (parallel investigation) | Documented rights, reproducible segmentation and heldout coverage; no coverage claims before actual analysis |
| X1 | Product expansion | More reviewed vocabulary, Lab, Immersion, Challenges; owner decision after evaluation |
| G6 | Release candidate | Approved content/audio, accessibility, privacy/security, deployment and store requirements as applicable |

The local text milestone is not the full listening experience. Native audio review and proper licenses remain required. No dependency on commercial subtitle rights for original starter content. Actual corpus coverage can inform expansion, not block local learning. No requirement to finish cloud setup before developing the core. No production release or efficacy claim from engineering tests.

Owner approved the maximum 24 scored items per session, four intervening prompts between matched probes where feasible, and whole-set exclusion for incomplete independent assessments. Preserve B-1–B-8, first look and reserved voice C; see [26](../learning/approved-policy-sprint.md).

## Local acceptance checkpoint — 2026-12-05
Actual FSRS integration and the specified local text regression/persistence tests passed on the owner's Windows machine (see [29](../learning/fsrs-acceptance.md)). L2 scheduling and L3 real-origin persistence/offline-shell subcriteria are now evidenced; this does not close every L2/L3 criterion or the L1 content-review, L4 audio/complete learning or G-E efficacy gates. Next prioritize original contextual starter-bank production, structured review and approved audio, preserving the approved design. The generated npm lockfile is still pending repository retention.

## Starter bank draft checkpoint
L1 expanded draft bank and deterministic review export implemented; actual review remains open. L4 audio, context-only progression, matched listening/dictation and release integration remain open. See [30](../content/starter-content-engine.md).

## Adaptive corpus foundation
Owner approved beginner-through-experienced adaptive frontier and 3,000-character statistical inventory target. See docs/32_ADAPTIVE_CORPUS_FOUNDATION.md (repository root). Existing original starter remains a fixture. New aggregate-only local corpus CLI is permission-gated; no actual corpus counts or release approvals claimed. Preserve existing assessment/behavior and local data gates.

## Governing learning criterion (owner-mandated)

**Does this make something the learner previously couldn't understand or use become genuinely accessible?**

Apply this as the primary decision and acceptance filter for every Pīn change, prompt and response. Define the learner barrier, practical capability unlocked, mechanism, and evidence; retain safeguards and disclose uncertainty. See [Pīn governing criterion](https://github.com/Yassinesr/Pin/blob/main/docs/35_GOVERNING_LEARNING_CRITERION.md). This requirement applies even when older specifications use different priorities.

## Current controlling direction — 2026-12-06
Real-life usability, not textbook proficiency: Pīn indirectly teaches Mandarin by helping the learner navigate a coherent everyday situation. One adaptive system from absolute beginner through experienced learners. The learner's practical goal determines the needed language and support, not an arbitrary lesson order or game mechanic. Encounter → discover/understand → guided practice where needed → fitting action/reply → delayed unfamiliar application. Skip unnecessary activities; distinguish a hypothesis about a barrier from observed evidence. The 3,000-character inventory is a statistical starting point, not a prerequisite or proficiency scale. No forced writing, no composite mastery, no independent-transfer claim from repeated or guided practice. Use original reviewed contextual material; subtitle data only for aggregate statistics. Owner handles audio generation. Preserve evidence eligibility, independent completed assessments, local storage, and explicit review gates. Current implementation and limitations: docs/34–39 and docs/40_MAIN_CONSOLIDATION.md.

### Next gates
1. **ICM reconciliation** ✅ — Contracts match executable paths, root-level working directories documented (commit 1297a70)
2. **Native runtime verification** ✅ — 78 core tests + 8 identity + 8 assessment + real-origin persistence/reconstruction browser tests pass. Both profiles load, identity design preserved, assessment policy enforced. See pipelines/03_runtime/output/check.md (commit 9859422)
3. **Corpus intelligence** — Source integrity, permissions and aggregate analysis; audit segmentation and inventory. See pipelines/01_corpus/CONTEXT.md (owner-gated: requires subtitle source or processing permission)
4. **Demand-driven context production** — Six-stage pipeline: runtime demand identification → production planning → frame authoring → linguistic review → release integration → adaptive resume. Staged implementation (12–19 days estimated). Design: _factory/content/demand-driven-production.md. Addresses exhausted journey variants and diversity gaps without breaking immutable evidence or review gates. Text-only; audio remains owner-managed.
5. Long-term continuity and delayed unfamiliar-context transfer; distinct character, lexical, grammatical and modality evidence. Owner-managed audio; no learner trials until authorized.
