# Development roadmap and gates — local core first

Updated 2026-12-13 · [Current delivery sequence](#delivery-sequence) · [Everyday UI](https://www.figma.com/design/iTsYUPgaVwpzwuyvzEnD4J)
[Phase 5 cloud deployment and validation](../../docs/CLOUD_RELEASE.md)

[Phases 3 and 4 · adaptive retrieval, placement and interface](../../docs/PHASE_3_4.md)

[Phase 2 speaking studio and outstanding release gates](../../docs/PHASE_2.md)

[Phase 1 practice expansion and verification](../../docs/CONTEXT_PRACTICE.md)


[Speaking release status and evaluation plan](../../docs/SPEAKING_RELEASE.md)

| Gate | Deliverable | Exit criteria |
|---|---|---|
| L0 | Local TypeScript core and development harness | Deterministic typed observations, confirm-only commits, local build/test, approved UI as reference |
| L1 | Original starter bank and schemas | 80–100 handpicked candidates reviewed; senses, eligibility, families, validation, no external corpus requirement |
| L2 | Local learning mechanism | First look, event reducer, deterministic session planner, retrieval scheduling, hints, transfer, review, local persistence, voice separation |
| L3 | First playable text experience | Guest→practice→finish/resume→independent text check; real-origin persistence, copy/accessibility and offline QA |
| L4 | First complete local experience | Reviewed local audio, listening and dictation, matched probes, delayed checks, export/import, technical and linguistic QA |
| G-E | Early evaluation | Human trials only when authorized; simulations/expert review otherwise, educational gate open |
| C0 | Cloud setup for public launch | Staging and production environments, database schema, configuration, connectivity and operating budget |
| C1 | Accounts, authentication and cloud persistence | Sign-up, sign-in, recovery, per-account access, cross-device resume, offline sync and validated import of local progress |
| X0 | Corpus-driven expansion (parallel investigation) | Documented rights, reproducible segmentation and heldout coverage; no coverage claims before actual analysis |
| X1 | Product expansion | More reviewed vocabulary, Lab, Immersion, Challenges; owner decision after evaluation |
| G6 | Release candidate | C0 and C1 verified, approved content and audio, accessibility, privacy and security, deployment and applicable store requirements |

The local text milestone is not the full listening experience. Native audio review and proper licenses remain required. No dependency on commercial subtitle rights for original starter content. Actual corpus coverage can inform expansion, not block local learning. Public launch requires accounts, authentication and cloud storage. Cloud work can proceed alongside local QA and audio production. No production release or efficacy claim from engineering tests.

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

## Delivery sequence

### Progress as of 2026-12-11

**The mobile written practice loop is integrated locally.** The next milestone is to verify the interface and saved progress on real devices. Local build `52da93d` on `codex/everyday-integrated` includes [PR #12](https://github.com/Yassinesr/Pin/pull/12) through `be6a599`, the current GitHub main revision. Publishing the combined branch awaits owner approval.

| Workstream | Status | Evidence |
|---|---|---|
| Guided onboarding and practice (L2–L3) | Integrated | Pinyin preferences, adaptive prompts, hints after uncertainty, corrections, independent checks and optional handwriting work together. Chromium covered both onboarding paths, 8 identity flows and 8 assessment flows. |
| Today and completion | Verified in Chromium | The first written preview matched the opening prompt. A three-day goal and cue survived reload. The expanded plan kept Done visible at 390 × 700. |
| Regression checks | 169 passed | `npm run test:all` passed 160 core, 4 context and 5 corpus tests. |
| Local persistence | Browser checks passed | Offline resume, interrupted handwriting, stale-tab rejection and backup round trips with and without the new preferences passed. Archived device backups still need testing. |
| Everyday UI | Partial visual verification | The earlier integration passed horizontal overflow checks across 18 states at 320, 390, 768 and 1440 px. The PR #12 follow-up rechecked the preview, review, expanded plan and weekly calendar at those widths. Full visual comparison remains open. |

### Progress audit · 2026-12-12

**74% toward the first complete local release.** The weighted subtotal for the written preview is **89%**. These are milestone completion estimates. No comparison group is available for a percentile rank. The audit used local revision `a71496f` with app code from `52da93d`. GitHub main remains at `be6a599`. Figma still has 28 mobile frames and two component groups.

| Workstream | Weight | Complete | Basis and remaining work |
|---|---:|---:|---|
| Adaptive written practice | 25% | 100% | The scoped loop covers choice, confirmation, hints, feedback, progression and independent written checks. |
| Onboarding, pinyin and handwriting | 15% | 100% | Browser checks cover both guided paths, pinyin preference, delayed Hanzi follow-up, and offline guided writing and recall. |
| Everyday UI and accessibility | 15% | 75% | Figma reference, app integration and responsive Chromium checks are in place. Matching-content review of all 28 frames, keyboard focus and enlarged text remain open. |
| Content and corpus | 15% | 60% | The active draft has 274 written practice items and 125 targets. Draft authoring, runtime integration and editorial dispositions are in place. Native sign-off and independent reproduction of segmentation and held-out coverage remain open. |
| Persistence and release verification | 15% | 75% | Build and regression checks, browser flows and real-origin persistence passed. Archived backups and physical-device testing remain open. |
| Listening and dictation | 10% | 25% | The recording scaffold has 46 audio entries and zero approved recordings. Reviewed playback, matched listening checks and dictation verification remain open. |
| Learner evaluation | 5% | 0% | The agreed next-day transfer test has no learner results yet. |

Multiply each workstream weight by its completion estimate and add the contributions. The written-preview subtotal uses adaptive practice, onboarding and handwriting, Everyday UI, and persistence, totaling 62.5 of 70 weighted points. Scores of 100% apply to the scoped implementation milestone.

**Rerun results.** All 169 automated tests passed. Chromium passed 8/8 identity and 8/8 assessment flows, adaptive and practical practice flows, guided onboarding, and real-origin reset, offline resume, stale-tab rejection and handwriting. The active catalog is still a draft.

### Next milestones in order

1. **Finish visual and accessibility review (L3).** Compare each of the 28 [Figma frames](https://www.figma.com/design/iTsYUPgaVwpzwuyvzEnD4J) with matching app content. Record differences in spacing, typography, contrast and control states. Test Night Focus, long Chinese prompts, enlarged text and keyboard navigation. Track control behavior in the [frame contract](frame-event-contract.md).
2. **Verify upgrades and release readiness (L3).** Restore archived device backups, resume a saved activity after a content update and confirm history, pinyin settings and weekly plans survive. Resolve the remaining owner decisions in the frame contract and review the integrated branch for release.
3. **Prepare the learner evaluation (G-E).** After authorization, check whether learners who encountered 先 can use it the next day. The agreed threshold is at least 3 of 5 learners choosing the correct sentence unaided in a new situation and explaining its meaning in their own words. This outcome is unmeasured.

### Parallel work and release gates

- **Content (L1, X0).** Native review is pending for 33 Chinese sentence-choice items and 18 guided builds. D38 authorizes local aggregate analysis. Verify segmentation and held-out character coverage before making claims. Use [demand-driven production](../content/demand-driven-production.md) to prioritize missing situations, review original examples and version releases while preserving learner history.
- **Audio (L4).** All 46 listening entries await owner-supplied recordings. Validate approvals, playback, voice separation, matched probes, dictation and unavailable-audio recovery before enabling eligible listening tasks.
- **Learning evaluation (G-E).** Once authorized, evaluate delayed unfamiliar use separately by modality and assistance. Report independent completed checks separately from practice.

### Public launch sequence

1. **Set up AWS Amplify Gen 3 and authenticated staging.** Use Amplify Auth for learner accounts, managed PostgreSQL and the Data API for per-account progress, and Amplify Hosting for the web app. Start with the local backend and a preview environment. Verify region availability, plan cost and connectivity from the intended launch markets, including mainland China if included. See the [AWS launch announcement](https://aws.amazon.com/about-aws/whats-new/2026/11/reintroducing-aws-amplify-for-web-apps/). Define what syncs first, including learning history, the saved session, pinyin preference and weekly plan. Keep the local data path usable for offline practice.
2. **Ship the account flow.** Implement sign-up, verification, sign-in, sign-out and account recovery. Enforce ownership with PostgreSQL row-level security. In preview, verify with two learner accounts that each can read and change only their own data. See [Amplify Auth](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth.html). Provide account export and deletion through Settings.
3. **Connect local practice to cloud storage.** Keep IndexedDB for offline practice. Import existing local progress once with confirmation. Sync evidence and preferences per account. Handle retries and interrupted connections without duplicating confirmed answers. Resolve competing session updates without silently overwriting progress.
4. **Verify the signed-in app on phones.** Test on two devices, including offline practice followed by reconnection, resuming on a second phone, switching accounts on a shared device, recovery, and restoring a backup. Verify cross-account isolation and deletion end to end. Run the Figma and accessibility pass alongside these checks.
5. **Finish content and run the private pilot.** Complete native review, audio integration and the agreed next-day transfer test. Use the authenticated staging build to exercise the same first-run and return experience learners will get at launch.
6. **Release the verified build.** Promote the staged version after release review. Confirm account creation, recovery, sync, deletion and feedback on the live build. Open access in waves and monitor sign-in and sync failures.

The 89% written-preview and 74% complete-local-release estimates use the December 12 local rubric. Public launch readiness also includes C0 and C1. The repository now includes the Gen 3 account UI, PostgreSQL migration and offline sync implementation. Live preview deployment, email delivery and cross-device acceptance against AWS remain open. See the [infrastructure runbook](../../INFRASTRUCTURE_SETUP.md).
