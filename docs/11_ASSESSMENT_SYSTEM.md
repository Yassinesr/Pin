# Assessment system

Version 1.0 | 2026-12-04 | Implementation baseline

## Placement and periodic checks
Optional resumable 20 matched eligible words (40 responses), default; no time pressure or proficiency certification. Defer placement to try practice; mark insufficient observations. Select matched E1/E2 with same four reviewed glosses and deterministic counterbalanced order, separate each pair by at least 3 intervening prompts where feasible. Do not provide correctness, hint, transcript or related practice until full set ends. Record incomplete pairs separately; only completed pairs enter counts. Candidate target suitability uses exact observed counts, not arbitrary proficiency labels.

Periodic check default: >=6 days and >=3 completed practice sessions since prior check; optional, declining never blocks. Prefer unexposed sentence families and recordings, reserve once per learner for novelty. Track content exposure even when unanswered; a shown item cannot later count as unseen. Repeated lexical probes labelled repeated. Context-required particles/homophones exempt isolated eligibility, but sentence token coverage still tracked. If no eligible sentence families, omit sentence block and state exhaustion.

## Reporting
Show correct/attempted and dates by comparable modality and task; no percent with n<20 (default). Pair outcomes both/written-only/spoken-only/neither. Do not infer diagnosis or improvement from a raw modality gap. Do not subtract training and check scores as a gain; different difficulty and regression to mean matter. Immediate new-context response labelled immediate application; delayed unseen-family score labelled as observed, not causal. Count partial and unavailable attempts separately. Report recording novelty and assistance status. Never present coverage as comprehension.

## Future research
Independent research holdout sealed from normal product checks; test families, speaker and prompt versions recorded. Native authentic benchmark desirable; no synthetic-vs-native equivalence assumed. For comparative claims use equal-time baseline, randomized allocation, delayed evaluation, uncertainty and missingness. See 16.

## Partial checks (proposed production rule; implemented in the UI prototype)
Persist committed responses and exposures immediately. Pause preserves the run; explicit early exit marks it abandoned. In-progress, abandoned or invalidated checks do not enter assessment scores or adaptive/FSRS updates; no feedback before eligible completion. Never relabel exposed content unseen. See [UI addendum](20_UI_DECISION_ADDENDUM.md). Existing complete-pair and partition rules remain.

## First look and distinct uncertainty
Restore archived §8.2: first scored isolated target appearance is a probe. Pair eligible: matched written/audio; otherwise isolated written only. Up to six unmeasured words at start of relevant session, complete required probe evidence before practice; no feedback until set complete. Use voice C for audio probes. Report not_sure separately; do not conflate it with incorrect or omitted responses. Finish now pauses all probe sets; explicit end remains separate. New incomplete-set policy remains provisional, not silently replaced with archived 24h rule.
