# Behavioral design

Version 1.0 | 2026-12-04 | Implementation baseline

## Three timescales
Micro: encounter meaningful Chinese → attempt → get informative feedback or reveal → try again independently. Session: familiar warmup → manageable challenge → useful practice → changed context → natural stopping point. Long term: new high-utility language → broader contexts → increasing independence → meaningful next goal.

## Interaction policy
- No modal interrupting a normal answer except an actual safety/data decision. Introduce one affordance at a time. Use native controls where possible.
- Signature interaction: Pīn Reveal. Start with actual Chinese; optionally reveal word meanings, then structure, then full meaning. Assistance use is recorded and never erased by a later correct response.
- Curiosity is the question being resolved, not a variable reward mechanic. Use modest motion only for a meaningful reveal or feedback, obey reduced motion.
- Show weekly days of meaningful practice as count, not a streak debt. No notifications in V0. Weekly plan follows B-2 and B-3. Absence triggers short refresher, not punishment.
- After repeated errors, offer explanation and easier practice or stop; do not demand retries until correct. No automatic downgrade after one wrong answer.

## Proposed defaults (unvalidated)
10-minute recommended session, max 24 scored items plus bounded retries; after two guard activations end early; optional weekly plan 3–7 days, default 5 preselected, user-editable. A day counts if one scored unassisted or assisted practice attempt occurs; distinguish from completed sessions. No fake percentages, comparative claims or celebration for guessed answers.

## Metrics before opinions
Track start-to-first-response time, task completion, abandon by step, hint use, successful resume, independent transfer, return after interruption, accessibility defects, optional satisfaction feedback. Compare against earlier UI; no retention claim until real consented data. Do not optimize engagement at cost of learning, or implement punitive streaks.

## Restored V0 rules
See [B-1–B-8 and copy contract](../_archive/milestones/22_V0_RECONCILIATION.md). Distinguish incorrect and not_sure outcomes, with neutral uncertainty feedback; Finish now completes meaningful practice and pauses probes. Restore first look at start of relevant practice and focus sessions.

## Assessment behavior
Apply the same autonomy, competence and clarity principles to independent assessments. An eligible check-in is optional, explains its actual effort and purpose, and can be declined without starting another activity. Defer invitations for the rest of the local day; manual entry remains available. No timers, grades, rankings or pressure. Give neutral task-specific observations and optional explanations only after eligible completion. See [27](behavioral-assessment.md).

## Optional character reconstruction
Owner agreed to prototype guided tracing followed by unaided blank-grid drawing and contextual association. See 31. No requirement to trace for normal practice; no handwriting grading, no changes to word recognition or independent check evidence. Two traces plus optional third is an unvalidated engineering protocol.
