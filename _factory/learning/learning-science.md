# Learning science and evidence policy

Version 1.0 | 2026-12-04 | Implementation baseline

## Mechanisms
| Mechanism | Design use | Limitation |
|---|---|---|
| Retrieval practice | Attempt before answer; later unaided recall | Recognition multiple choice is weaker evidence than free recall |
| Spacing | FSRS per eligible retrieval card | Does not schedule entire language ability |
| Contextual variation | Same construction in changed contexts | Near duplicates do not establish independent transfer |
| Scaffolding | Progressive hints, then remove them | Assisted performance is not independent evidence |
| Corrective feedback | Contrast meaning, sound or structure after response | Do not infer cognitive cause from one error |
| Interleaving | Mix suitable modalities and constructions | Not automatically beneficial for every task |
| Comprehensible input | Select material with supported vocabulary and grammar | Token coverage is not comprehension |

## Evidence model
Separate lexical meaning recognition (text/audio), retrieval (typed meaning or pronunciation as appropriate), grammar contrast, guided construction, reading/listening comprehension and delayed independent tasks. No composite proficiency score without validation. Audio-generated tasks measure performance on those recordings, not native spontaneous speech. Four-option guessing has a 25% chance under uniform guessing; do not treat one correct as mastery.

## Research anchors for implementation, not proof of Pīn
- Roediger & Karpicke (2006), test-enhanced learning, https://doi.org/10.1111/j.1467-9280.2006.01693.x
- Cepeda et al. (2006), distributed practice review, https://doi.org/10.1037/0033-2909.132.3.354
- Ryan & Deci (2000), self-determination theory, https://doi.org/10.1037/0003-066X.55.1.68
- FSRS documentation: https://github.com/open-spaced-repetition/free-spaced-repetition-scheduler

These are broad methodological anchors; a Mandarin-specific literature and measurement review remains a release research task. Never claim that adopting a mechanism alone establishes better learning.

## Baseline comparison
Eventually compare adaptive selection with fixed, frequency-informed contextual practice plus the same retrieval scheduler, equal time and content exposure. Use delayed unseen family tests; report missingness and uncertainty. See [evaluation](../../docs/16_EVALUATION_PROTOCOL.md).

## 2026-12 learning audit (implemented)
See [learning-audit-2026-12.md](learning-audit-2026-12.md). Implemented in code:
- **Attempt before help (C1):** learner-requested cues appear only after the learner chooses Not sure; word-by-word glosses and cues that state the answer are withheld (`cueLevels`). "Show the answer" records a neutral Not sure, never correct-with-help.
- **Answers after a completed check (C2):** shown openly once the check is complete; nothing during the check; nothing for incomplete checks.
- **Use, not only recognition (C3):** 33 English → Chinese choose-the-sentence items and 18 guided builds (`study-additions.ts`, draft, native review pending).
- **Listening placeholders (C4):** 46 practice recordings (voices A/B) hidden until approved via `npm run audio:approve`.
- **Two-day rule (C5):** My Chinese shows "On your own" only after unhinted correct answers on two separate local days. Display only.
- **When-plan (C6):** optional implementation-intention cue stored with the weekly plan, shown on Today.
- **Not sure** is rated Again by the scheduler (owner decision, 2026-12-11) and stays visually neutral.
