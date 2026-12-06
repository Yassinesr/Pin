# Product requirements

Version 1.0 | 2026-12-04 | Implementation baseline

## Release boundaries
| Capability | First complete experience | Expansion |
|---|---|---|
| Guest onboarding | Sample challenge, optional study goals, optional resumable placement | More placement forms |
| Accounts | Local guest profile, no account or cloud requirement | Optional email auth/sync, social login and native store requirements |
| Today | One recommended session; resume, stop, extra practice | Recommendations for broader content |
| Learn | Introduce unknown high-utility words; retrieve, listen, comprehend, contrast, construct, transfer | Free production with appropriate feedback |
| Explore | Small entry points to available practice | Full Language Lab, Immersion, Challenges |
| My Chinese | Evidence counts, vocabulary search, history, backup | Richer coverage and content reports |
| Audio | Reviewed, versioned ElevenLabs assets | Authentic external benchmarks, more voices |
| Offline | Installed app shell plus downloaded session packs | Larger downloadable library |

## Requirements
- PR-01: learner can start a sample challenge without an account. No signup gate.
- PR-02: optional resumable placement targets 20 matched eligible words by default across bounded sets of no more than 12 pairs (24 scored responses); each pair includes written and audio prompts. Placement-block UX remains pending implementation. User may defer it; recommendation must state insufficient evidence, not guess ability.
- PR-03: recommended session balances reviews, opportunities, introductions and contextual application; log first attempt, hints, retries, item versions and task mode.
- PR-04: explicit no-answer option, no timer penalty, correct explanation after ordinary practice; probe feedback withheld until both modalities and set completed.
- PR-05: new-context application must use different sentence families where feasible; reserved assessment never enters practice.
- PR-06: user can stop and resume exact state offline. Additional practice optional and bounded.
- PR-07: local data export/import and deletion first; authenticated deletion, guest-data migration confirmation and account namespaces when optional cloud sync is introduced.
- PR-08: coverage stats only after corpus snapshot approved; always label corpus, unit, segmentation and denominator. No external frequency-list import in production.
- PR-09: public release rejects unreviewed content and unapproved audio. Unavailable items omitted; never treat playback failure as error.
- PR-10: accessibility: keyboard navigation, screen reader status, focus restoration, no color-only meaning, reduce motion, usable at 320 CSS px, 44px touch targets as design target.

## Non-goals now
Subscriptions, live AI tutor, automatic speech grading, handwriting engine, mandatory social features, full native app store launch, high-stakes proficiency claims, user-generated content in shared checks.

## Core acceptance
First complete experience supports a novice-to-Pīn learner through attempt, feedback, transfer, later reassessment and resume. Engineering release gates in [roadmap](development-roadmap.md); educational gate remains open until authorized trials.

PR-11: Restore first look, Finish now, explicit not_sure outcome, reserved probe voice C and V0 copy rules. See [reconciliation](../_archive/milestones/22_V0_RECONCILIATION.md). Starter content review is independent of corpus analysis.

PR-12: Owner-approved 2026-12-05: maximum 24 scored responses per session; matched probes separated by four intervening prompts where feasible; incomplete/invalid independent sets quarantined from results and adaptation. See 26.

## Owner-approved expansion (32)
No entry-level restriction: absolute beginners through experienced learners use one adaptive frontier, not separate fixed courses. Character-first inventory does not require mastering all characters before word/context use. Difficulty depends on evidence for character forms, words/senses, constructions, listening and transfer. Optional Reconstruct is recognition-focused encoding, superseding the earlier handwriting-engine non-goal only for this mechanism. Existing constraints and release gates remain.
