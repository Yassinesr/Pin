# Pīn development roadmap and release gates

Updated 22 December 2026 · [Product scorecard](../../docs/PRODUCT_SCORECARD.md) · [Release gates](#release-gates) · [Learning criterion](../../docs/35_GOVERNING_LEARNING_CRITERION.md)

## Delivery sequence

**Next decision.** Verify [PR #22](https://github.com/Yassinesr/Pin/pull/22) and its dependent [PR #24](https://github.com/Yassinesr/Pin/pull/24) on a hosted preview and review the Mandarin before promotion. The second draft adds a private attempt and a scheduled return to one difficult question. Keep the 60 situations stable while closing the listening and reliability gaps.

| Scope on 22 December 2026 | Status | Evidence |
| --- | --- | --- |
| [Unified experience, PR #21](https://github.com/Yassinesr/Pin/pull/21) | Merged into main at `3362e75` | One objective on Today, 60 scenes in eight topics, linked practice, due reviews, optional writing and My Chinese. The signed-out café flow was observed on [production](https://pin.amplify.app/apps/web/). |
| [Three-question conversations, PR #22](https://github.com/Yassinesr/Pin/pull/22) | Draft at `763b1ea` | Two optional follow-ups per scene, 60 alternate closings, topic preferences, editable replies and access to the sample from sign-in. Local build passed 215 tests. Remote preview reported `BRANCH_LIMIT_EXCEEDED`. |
| [Reply practice, PR #24](https://github.com/Yassinesr/Pin/pull/24) | Draft at `6468b6f` on #22 | [Walkthrough](https://github.com/Yassinesr/Pin/blob/6468b6fb6c912d4f89a38b59bfd91f64b6eeb05f/docs/encounters/REPLY_PRACTICE.md). Local checks passed. [Remote preview](https://github.com/Yassinesr/Pin/pull/24#issuecomment-7945194151) reached the same branch limit. |
| [Product scorecard](../../docs/PRODUCT_SCORECARD.md) | Live **7.9/10** · #22 **8.2/10** · #24 **8.4/10** | The 20-area review distinguishes product quality, release checks and learner outcomes. Prior completion estimates are historical. |

### 1. Verify the candidate and protect progress

**First priority · release engineering and QA · L3, C0, C1**

A returning learner needs the same place, answers and personal replies after a device or connection change.

- Resolve Amplify preview capacity through the project owner. Record a working preview URL and commit. Investigate the missing GitHub Actions result and retain the test report for that exact revision. Follow the [cloud release runbook](../../docs/CLOUD_RELEASE.md).
- Test two isolated accounts on two devices using synthetic data. Exercise sign-in, recovery, guest import, offline work, reconnection, conflict resolution, account switching and deletion of a test account. Reopen an archived backup after an upgrade.
- Test iPhone Safari and Android with the keyboard open, enlarged text, accessibility controls, interrupted audio, denied microphone access and a cold start. Record device, browser and observed time to first usable prompt. Include the 320 px layout and reduced motion in regression testing.

**Exit evidence.** A dated device matrix includes the tested revision, preserved history, stable answer order, successful restore, isolated accounts and exactly one saved event per confirmed answer. Resolve any data loss, cross-account exposure or blocked practice before promotion.

### 2. Review the language and close the audio gaps

**Start alongside step 1 · content reviewer and audio owner · L1, L4**

The opening question is recorded. Many follow-ups still require reading in #22, including the café question about staying or taking the order away. In #24 a compatible local voice can read a missing line on request. This fallback leaves the recording inventory unchanged.

| Material | Exact recording matches | Unmatched line positions |
| --- | ---: | ---: |
| Original questions and replies | 120 / 120 | 0 |
| Additional questions | 61 / 120 | 59 |
| Additional example replies | 61 / 120 | 59 |
| Alternate closing questions | 2 / 60 | 58 |

- Review the 60 complete scripts with a fluent Mandarin reviewer. Track meaning, pinyin, tone, register, plausible alternatives and whether each saved reply fits both closings. Revise or withhold unsuitable lines.
- Reconcile the 175 distinct unmatched text keys before generating audio. Check possible punctuation-only reuse for 右转。 and 有空。 against the actual clips. Preserve exact approved keys. The **117 unmatched questions** come first, then the remaining replies.
- Start with one complete conversation per topic. Confirm the first question, both follow-ups and the alternate closing play in context. Cover replay, slower audio, quiet mode, interrupted playback and offline fallback. Expand to remaining scenes in reviewed batches.

**Exit evidence.** Each promoted line has an editorial disposition and recording provenance or an explicit text-only fallback. Report coverage by question, reply and alternate. Keep reviewed practice playback separate from eligible assessment audio. Close L4 only after the matched listening, dictation, voice separation and review checks also pass.

### 3. Turn follow-ups into useful retrieval practice

**Partly implemented in #24 · learning engine, design and content · L2, L3**

Learners can now compare a typed or spoken attempt and request a review in one day. Remembering a due reply advances to three and seven days. A changed closing question tests recall of the same situation. The schedule and wording comparison leave graded history untouched. Local tests covered early practice, an interval reset, day 16 and removal. The next step is to connect the question to the right practice when help is needed.

A learner may recognize a sample answer yet struggle when someone asks the next question differently.

- Start with the café, taxi, delivery and classroom. Link a reviewed follow-up to an existing term or construction when the meaning matches. Distinguish a listening difficulty from a missing word. Preserve a short path for familiar material.
- Give learners a reason to use a saved reply in a compatible context. Keep the answer hidden until comparison. Allow editing and deletion. Preserve the original question, pending reviews and explicit confirmation.
- Review the 12 scenes with only one resolved word target and the three scenes in the highest difficulty band. Add depth where a repeated difficulty warrants it. Avoid inserting tracing without a relevant character need.

**Exit evidence.** Test beginning, experienced, quiet and listening-focused profiles over multiple days. Show relevant first practice, overdue review preservation, stable resume, and a later unfamiliar prompt. A reveal, typed personal example, self-rating or repeated question must never produce independent transfer credit.

### 4. Test whether the language carries over

**After content and device checks, with owner authorization · research · G-E**

Use the [evaluation protocol](evaluation-protocol.md). Establish eligibility, consent, withdrawal and stopping criteria before collecting learner data. Retain the agreed feasibility check for 先. At least three of five learners should choose the correct sentence unaided in a new situation the next day and explain its meaning.

For conversation practice, separately record whether the learner understood an unfamiliar speaker and produced a fitting reply before help. Compare next-day and seven-day attempts. Report the denominator, missing attempts, support and rater disagreements. Use two independent raters for intelligibility. A small pilot guides iteration and cannot establish efficacy.

**Exit evidence.** Publish an anonymized decision record covering what improved, what remained inaccessible and what to change before wider use. If no trial is authorized, leave G-E open.

### 5. Decide on broader release and expansion

**Release review · G6, X0, X1**

Review C0 and C1, content rights and approvals, privacy, security, accessibility, operational budget, rollback and open device issues. Confirm the exact deployed revision and verify recovery after rollout. Retain a guided experience when an optional coach is unavailable. Keep corpus rights and reproducible held-out coverage on their own track.

Defer broad scene expansion, new Lab or Immersion surfaces and automated pronunciation grades until the relevant evidence supports them. Revisit the scorecard with the same weights after a material release or learner study.

### Historical record

The [December 11–13 delivery record](https://github.com/Yassinesr/Pin/blob/3362e7561b5446b690669dad50cd3b144a2ab1fc/_factory/technical/development-roadmap.md#delivery-sequence) retains the 169-test baseline, Figma work and original launch plan. The 89% written-preview and 74% local-release figures used the December 12 rubric. They do not measure current launch readiness.

## Release gates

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

### Supporting documents

[Everyday UI](https://www.figma.com/design/iTsYUPgaVwpzwuyvzEnD4J) · [Practice expansion](../../docs/CONTEXT_PRACTICE.md) · [Speaking studio](../../docs/PHASE_2.md) · [Adaptive retrieval and placement](../../docs/PHASE_3_4.md) · [Speaking evaluation](../../docs/SPEAKING_RELEASE.md) · [Infrastructure](../../INFRASTRUCTURE_SETUP.md)

## Earlier checkpoints

These notes describe the original development state. The [delivery sequence](#delivery-sequence) above supersedes their work estimates and next steps.

### Local acceptance checkpoint — 2026-12-05
Actual FSRS integration and the specified local text regression/persistence tests passed on the owner's Windows machine (see [29](../learning/fsrs-acceptance.md)). L2 scheduling and L3 real-origin persistence/offline-shell subcriteria are now evidenced; this does not close every L2/L3 criterion or the L1 content-review, L4 audio/complete learning or G-E efficacy gates. Next prioritize original contextual starter-bank production, structured review and approved audio, preserving the approved design. The repository now tracks the npm lockfile.

### Starter bank draft checkpoint
L1 expanded draft bank and deterministic review export implemented; actual review remains open. L4 audio, context-only progression, matched listening/dictation and release integration remain open. See [30](../content/starter-content-engine.md).

### Adaptive corpus foundation
Owner approved beginner-through-experienced adaptive frontier and 3,000-character statistical inventory target. See docs/32_ADAPTIVE_CORPUS_FOUNDATION.md (repository root). Existing original starter remains a fixture. New aggregate-only local corpus CLI is permission-gated; no actual corpus counts or release approvals claimed. Preserve existing assessment/behavior and local data gates.

## Governing learning criterion (owner-mandated)

**Does this make something the learner previously couldn't understand or use become genuinely accessible?**

Apply this as the primary decision and acceptance filter for every Pīn change, prompt and response. Define the learner barrier, practical capability unlocked, mechanism, and evidence; retain safeguards and disclose uncertainty. See [Pīn governing criterion](https://github.com/Yassinesr/Pin/blob/main/docs/35_GOVERNING_LEARNING_CRITERION.md). This requirement applies even when older specifications use different priorities.

## Product direction — 2026-12-06
Real-life usability, not textbook proficiency: Pīn indirectly teaches Mandarin by helping the learner navigate a coherent everyday situation. One adaptive system from absolute beginner through experienced learners. The learner's practical goal determines the needed language and support, not an arbitrary lesson order or game mechanic. Encounter → discover/understand → guided practice where needed → fitting action/reply → delayed unfamiliar application. Skip unnecessary activities; distinguish a hypothesis about a barrier from observed evidence. The 3,000-character inventory is a statistical starting point, not a prerequisite or proficiency scale. No forced writing, no composite mastery, no independent-transfer claim from repeated or guided practice. Use original reviewed contextual material; subtitle data only for aggregate statistics. Owner handles audio generation. Preserve evidence eligibility, independent completed assessments, local storage, and explicit review gates. Current implementation and limitations: docs/34–39 and docs/40_MAIN_CONSOLIDATION.md.
