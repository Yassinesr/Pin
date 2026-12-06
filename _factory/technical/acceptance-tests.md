# Acceptance tests

Version 1.0 | 2026-12-04 | Implementation baseline

Each test is a requirement, not a reported passing result. Unit fixtures use synthetic content labelled as such.

| ID | Acceptance condition |
|---|---|
| T01 | Rights gate excludes sources without documented permission; no third-party ranked list dependency |
| T02 | Coverage fixture exact counts, tie ordering, unknown denominator, k_min and heldout independence |
| T03 | Corpus split groups duplicate document families; reruns reproduce snapshot hash |
| T04 | Every V01–V17 validator rejects its own negative fixture |
| T05 | Practice/check/research sentence families and reserved distractors never overlap |
| T06 | Removing retry events leaves independent evidence and FSRS unchanged |
| T07 | Matched pairs same four glosses, counterbalanced, four intervening prompts where feasible (maximize for smaller sets), no feedback before eligible set completion |
| T08 | Ineligible homophones/particles excluded; accepted pronunciation variants checked |
| T09 | Same state, seed, config and content reproduce session plan |
| T10 | No >24 scored items; repeated guard ends session; additional practice cannot consume holdout |
| T11 | Written-only and spoken-only observations select appropriate practice; no permanent label |
| T12 | Focus exits on 2 unassisted successes different days; re-enters via new probe |
| T13 | No percentage n<20; all stats denominators/dates; coverage never called comprehension |
| T14 | Check timing and decline follow policy; exhausted families omit block |
| T15 | Interrupted placement resumes exactly; entire incomplete/invalid sets excluded; no answer duplication |
| T16 | Playback failure unscored; previously heard recording never marked unheard |
| T17 | Pinyin sandhi/ü variants accepted; construction alternatives reviewed |
| T18 | Audio review/rights/version checksum fails closed; production rejects drafts |
| T19 | Full downloaded practice with network disabled; no browser TTS fallback in scored release task |
| T20 | Export/wipe/import reproduces derived state; invalid backup rejected atomically |
| T21 | Concurrent devices upload duplicates/out-of-order events; deterministic replay matches server |
| T22 | Clock skew and late events preserve event history; no silent overwrite |
| T23 | RLS cross-user reads/writes rejected; guest migration requires explicit consent |
| T24 | Account deletion removes private data per retention policy; local signout isolates account |
| T25 | 320/390/768/1440 layout no horizontal overflow, keyboard flow and focus restoration |
| T26 | One primary action per state; no fake learner statistics; reduced motion respected |
| T27 | Local first attempt persists across reload; retry cannot inflate progress counts |
| T28 | Content upgrade preserves historical versions and revocation handled safely |
| T29 | No client secrets in bundle, logs, git or network requests |
| T30 | Simulator flat/guess does not acquire invented improvement; learning simulator trends reported as synthetic only |
| T31 | Source corpus coverage result absent when corpus not approved |
| T32 | Production staging isolation and manual release gate verified |

## Simulators (test only)
Run 12 weeks × 5 practice days, seeded repetitions: uniform 4-choice guesser, flat written .8/audio .5, asym .95/.3, reverse .3/.95, noisy .5/.5, ceiling, floor, speaker-specific, interrupted, inattentive, learner improving audio .1 per relevant practice day capped .95. Validate policy, counts and invariants; do not interpret simulated improvement as efficacy.

## UI extensions
See [selected UI addendum](../../docs/20_UI_DECISION_ADDENDUM.md) for UI33–UI39. T10's 24 scored-item cap is owner-approved; the archived 36 scored-item alternative is superseded. Validate contrast for both themes, including control boundaries, visible focus and semantic feedback; report actual results separately from requirements.

## Restored and additional V0 acceptance requirements
- T33: not_sure remains separate in committed events, counts and feedback; neutral row and box, correct answer green only after practice/check completion. Legacy demo choice migration preserves IDs and correct=null for uncertainty/skips.
- T34: feedback focus and live announcement after both input modalities; amber feedback ring only with keyboard; verify screen reader and keyboard access on real device.
- T35: Finish now in practice produces review of confirmed responses and meaningful early completion; unconfirmed input creates no event. Finish now pauses probes; exact resume and no premature feedback.
- T36: B-1–B-8 and forbidden whole-word UI copy scan; no notifications in V0; optional weekly plan and positive-only previous-week summary.
- T37: first scored isolated target is appropriate probe; no target practice before eligible completed set; voice C never practice; A/B never scored audio probe; E0 uses A.
- T38: local core and authored reviewed starter pack run without cloud credentials or corpus data. Drafts cannot be released. Owner-approved maximum 24 scored responses per session.
These are requirements, not claims that all have passed. See 22 and tests/UI_SEMANTICS_RESULTS.json for targeted browser results.

## Approved policy extensions (2026-12-05)
- T39: exhaustive small/large first-look probe mixes maximize separation and meet four intervening prompts whenever feasible; check planner reserves complete pairs only and uses unexposed families.
- T40: skipped or technically failed check or first-look prompt invalidates the entire set; no results, adaptation, first-look evidence or new completed-check timestamp; retain raw events/exposure. Not sure is valid. Incomplete sets cannot contribute through a stale completion flag.
- T41: local dev workflow rebuilds and reloads successful generations, preserves previous successful assets on error and bypasses service workers. Actual browser live reload and storage verification remain required.
See [sprint verification](../learning/approved-policy-sprint.md); these requirements do not imply full assessment or release readiness.

## Behavioral assessment extensions
- T42: decline changes only preference, no run, events or exposures; same-day Today invitation suppressed, manual eligible Explore entry remains.
- T43: check intro shows actual candidate count, no timer; explicit Begin commits same plan. Selection alone does not record answers; pause resumes same item, no pre-completion feedback.
- T44: unavailable probe ends invalid set immediately, no subsequent exposure or eligible observations; neutral closure.
- T45: complete check displays separate task/modality denominators and uncertainty, optional answer review; no composite grade; partial check cannot display results.
See [27](../learning/behavioral-assessment.md) and tests/assessment_behavior.test.mjs, tests/ui_assessment.py. Browser storage is simulated; real-origin/audio gates remain.

## Governing learning criterion (owner-mandated)

**Does this make something the learner previously couldn't understand or use become genuinely accessible?**

Apply this as the primary decision and acceptance filter for every Pīn change, prompt and response. Define the learner barrier, practical capability unlocked, mechanism, and evidence; retain safeguards and disclose uncertainty. See [Pīn governing criterion](https://github.com/Yassinesr/Pin/blob/main/docs/35_GOVERNING_LEARNING_CRITERION.md). This requirement applies even when older specifications use different priorities.

## Integrated practical experience acceptance
Preserve old pinned sessions and backups; validate all new journey-policy states, guided hints, construction vs comprehension evidence and assessment exclusion. Run npm run test:all plus local browser and Python checks. Do not infer learning from simulations. No corpus-derived content without measured and reviewed input.
