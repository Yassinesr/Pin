# Governing criterion — read first

**Does this make something the learner previously couldn't understand or use become genuinely accessible?**

MANDATORY: This is the primary decision filter for all Pīn work and all future agent prompts and responses. Read docs/35_GOVERNING_LEARNING_CRITERION.md before proposing or changing anything. Every decision must identify the learner barrier, practical capability unlocked, mechanism, evidence and limitations. Reject or defer work without a defensible direct or enabling link; preserve safety, rights, review, accessibility, privacy and evidence integrity. Audio generation is owner-managed. These instructions apply recursively to every authored file.

# Coding-agent instructions

Read all docs and decision register before implementation. Do not change product vision, reuse external frequency lists, invent corpus results, claim educational efficacy or publish draft audio. Implement by gates in 17. Use fixture-only content until rights and review pass. Ask owner for service purchases/credentials via secure local setup, not chat. Keep business logic pure, tests deterministic, secrets server-side, UI accessible. Each PR lists changed decisions, tests run, known blockers and rollback plan. Do not deploy production automatically.

Core first: follow updated roadmap and 22. No cloud dependency or external corpus prerequisite for original starter content. Preserve distinct not_sure, B-1–B-8, first-look eligibility, reserved voice C and 24 cap until explicitly revised. Never promote draft content.

Identity regression gate: read docs/25_IDENTITY_RECONCILIATION.md before changing learning UX. Keep the unscored sample challenge, real planner-derived preview, three-stage Reveal, unscored contextual introductions, task-specific evidence and separate completed assessment observations. Never let abandoned/incomplete probes affect practice priorities or learner evidence; preserve exposures. Run tests/identity.test.mjs as part of npm run test:core and tests/ui_identity.py for interface changes. No vocabulary-only reduction of the product, no decorative redesign, no draft promotion. Real-origin and audio gates remain separate.

Owner-approved 2026-12-05 policy: CAP=24 scored items; matched probes require four intervening prompts where feasible (maximize for smaller sets); incomplete, abandoned or invalid assessment sets retain raw observations/exposures but do not yield assessment results, first-look evidence or adaptive updates. Not sure is a valid observation; skipped/technical failure is not. See docs/26_APPROVED_POLICY_SPRINT.md. Run tests/policy.test.mjs and tests/dev_server.py for changes to these rules or local workflow.

Assessment behavior gate: read docs/27_BEHAVIORAL_ASSESSMENT.md. Optional check-in with actual plan, explicit Begin, no auto-start after decline, day-long deferral, exact pause/resume, immediate neutral invalidation when an item is skipped/unavailable, grouped observations and optional answer review. Do not use grades, timers, pressure or composite ratings. Run tests/assessment_behavior.test.mjs and tests/ui_assessment.py. Preserve 24/four/exclude and current draft gates.

FSRS integration: keep evidence eligibility unchanged, use the pinned real library, deterministic policy and immutable event replay; do not change old active plans or claim a validated retention rate. Require Node >=24 and regression checks for any change. Owner-reported acceptance is recorded in 29; retain the owner-generated lockfile. The fixed-interval scheduler is a comparison and legacy active-run policy, not the new-run default. Do not infer full offline learning, audio or educational efficacy from the tested real-origin shell path.

Starter content gate: read docs/30_STARTER_CONTENT_ENGINE.md. Compile drafts with `npm run content:build`; run `npm run test:content`. Preserve IDs, explicit token/support references, family partitions and review hashes. No generated approvals, frequency claims, paid audio or automatic activation. Context-only progression and versioned storage integration required before adoption.

## Adaptive corpus foundation
Owner approved beginner-through-experienced adaptive frontier and 3,000-character statistical inventory target. See docs/32_ADAPTIVE_CORPUS_FOUNDATION.md (repository root). Existing original starter remains a fixture. New aggregate-only local corpus CLI is permission-gated; no actual corpus counts or release approvals claimed. Preserve existing assessment/behavior and local data gates.
