# Adaptive learning engine

Version 1.0 | 2026-12-04 | Implementation baseline

## Deterministic baseline
Use lexicon utility, review due status, repeated observed opportunities, prerequisite/context fit and learner interest. Select after hard eligibility constraints. Proposed weights 30/25/25/15/5 normalized to [0,1]; uncalibrated defaults, stored in config. No need for ML at this stage. Include a simple baseline policy for comparison.

```text
buildSession(snapshot, release, settings, seed):
  if resumable: return frozen plan
  eligible = approved, available offline, partition=practice, task prerequisites met
  exclude blocked audio, ambiguous or recently repeated items unless intended review
  firstLook = required completed-set probes for up to 6 unmeasured isolated targets; defer ineligible targets
  warmup = select 2 familiar tasks
  review = due retrieval tasks, cap 8
  focus = observed opportunities, cap 6; avoid only weak tasks
  new = 1–3 high-utility senses if load allows
  apply = 2–4 contextual tasks using relevant constructions
  interleave deterministically, reserve closure, cap 24 scored items
  return plan with IDs, versions, seed, policy version
```

All quantities defaults; if candidate pool empty, choose fewer tasks rather than silently violate constraints. Time budget soft; no scoring by speed. Never force a backlog. If error cluster triggers twice (default 3 first-attempt misses in last 4), offer support and finish early; retries max one per item in ordinary practice. Extra practice respects caps and reserved bank. Investigate only where additional observation improves selection; limit one probe sequence per opportunity, avoid repeated interrogation. Strong written/weak audio gets listening; reverse gets text. Focus exits after two correct unassisted practices on distinct days; new probe can re-enter.

## FSRS adapter
Use pinned maintained TypeScript implementation. One card per eligible retrieval target × prompt/response direction; no shared rating across unrelated modalities. Default desired retention 0.90 (engineering default, tune only with evidence). Map correct unassisted first attempt to Good, incorrect/not sure to Again; Hard/Easy not inferred from speed. Assisted/retry/technical failure do not update card. Store scheduler version, parameters, card snapshot, event provenance. Rebuild on sync with canonical order; test offline merge. No FSRS for sentence transfer checks unless a distinct retrieval card is explicitly defined.

## APIs
`buildSession`, `nextItem`, `recordAnswer`, `getPracticeOpportunities`, `deriveLearnerState`, `scheduleRetrieval`, `buildCheck` pure core. UI consumes typed actions and displays result; storage and audio injected. Use frozen plan for resume; after content revocation invalidate safely with explanation.

## V0 constraints restored
First look precedes ordinary target practice; matched pair for eligible isolated target, written only otherwise, context-only eligibility separate. Required probes count toward 24 scored responses; do not consume practice/check families incorrectly. Preserve uncertainty distinctly in evidence; retain existing incorrect-response guard until a distinct uncertainty policy is approved. Finish now runs review of confirmed practice responses; pauses probes. No cloud service required for core logic. See 22.

## FSRS candidate integration
See [28](28_FSRS_CANDIDATE.md). The candidate pins ts-fsrs 6.0.1 and FSRS-7, retains the transparent comparison baseline, and replays existing eligible recognition events. The tested candidate is accepted for local development on main based on owner-reported results; see [29](29_FSRS_ACCEPTANCE.md). Desired retention is an uncalibrated engineering target, not a measured outcome.
