---
type: criterion
layer: vision
status: active
source: docs/35_GOVERNING_LEARNING_CRITERION.md
---

# Pīn's Governing Acceptance Criterion

**Does this make something the learner previously couldn't understand or use become genuinely accessible?**

Owner-mandated, 2026-12-06. This is the primary product and learning-value criterion for every Pīn decision, prompt, response, experiment, feature, content item, design, code change and review. It is not a marketing slogan or an optional metric.

## Decision rule

Start with an actual or explicitly hypothesized learner barrier. Specify the Chinese meaning, skill or practical communicative capability that should become accessible. Explain how the proposed change removes that barrier, and what observation would distinguish meaningful progress from mere exposure, completion or memorization. Prioritize real-life usefulness, reachable challenge, retained knowledge and transfer to new contexts. If no plausible learner-value link exists, defer or reject the proposal. Infrastructure, security, privacy, accessibility, correctness, licensing and reliability work may serve the criterion indirectly by protecting or enabling access; do not waive these safeguards.

## Required decision record

- **Previously inaccessible:** the specific barrier or capability
- **Newly accessible:** what the learner should be able to understand or use
- **Mechanism:** why this change should help this learner
- **Evidence:** independent observation, delayed retrieval or unfamiliar-context transfer where appropriate; distinguish hypotheses, engineering checks and measured learning
- **Safeguards and limitations:** uncertainty, support, readiness, privacy, content rights, review, accessibility and existing assessment rules

Use this framing in future Pīn discussions, prompts to coding/content agents, planning, implementation and acceptance reviews. Do not needlessly repeat the full sentence in every learner-facing screen. No false efficacy claims, no punitive progression, no fabricated mastery, no automatic approval. Preserve the 24 scored-item cap, explicit confirmation, neutral uncertainty, separate modalities and independent completed assessments, optional Reconstruct, and owner-managed audio generation. Respect all existing safety, legal and technical gates. If an older product priority conflicts, apply this criterion as the primary decision filter and document the reconciliation; never silently override evidence integrity or safeguards.

Changes to this criterion require explicit owner approval. Root AGENTS.md and repository instructions apply it to all authored files, including future additions. Do not alter third-party license texts, generated data or pinned historical artifacts merely to duplicate this statement.
