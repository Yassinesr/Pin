# Learning and interface update · December 13, 2026

## Learner flow

Choose the hardest familiar everyday sentence or take the short check. Pinyin can follow the level or be explicitly enabled or disabled. A skipped placement item no longer lowers the estimate. The optional sentence-building task tests a separate skill. It accepts the stored word orders. Other natural word orders can be missed, so this is only an initial suggestion.

Today groups secondary practice and level controls below the daily mix. The mix takes recent context and word practice errors into account, keeps the existing daily word ceilings and FSRS recognition scheduling, and penalizes recently repeated exercise families. The choice of sound environment determines whether listening and speaking can appear.

After recognizing a practice word independently, choose Try from memory in review or use the word practice card on Today. A round uses at most five distinct familiar words. It can ask for written recall, listening dictation when a local clip exists, a sentence gap when an indexed example exists, or a spoken self-check. The engine tries a different sentence from the introduction. Typed answers target the specific studied Chinese spelling. Other translations may be valid. Hints and replays are distinguished from independent matches.

## Evidence boundaries

The word map is reconstructed from eligible recognition events and up to 2,000 recent retrieval records. Unseen words and independent tests do not supply production evidence. Speech self-ratings and recognition are separate from exact text matches. The My Chinese milestone counts distinct words with unaided written recall after at least 24 hours. It measures practice behavior. It cannot establish real-world comprehension, clinical accuracy or learning efficacy.

Additional retrieval scheduling uses provisional intervals. Misses return after six hours, hints after twelve, and independent matches after a day. Later matches expand the interval up to 45 days. Slower answers increase intervals more gradually. These are heuristics to evaluate with learners. No calibrated probability of forgetting is displayed. For a controlled pilot, compare unaided recall on unseen contexts at one and seven days and report coverage, help use and dropout by initial level.

## Presentation and verification

The interface retains the approved ink, paper and amber palette. Numbered onboarding examples, a segmented mix preview, word study cards and the skill history work in light and dark themes. Movement responds to reduced-motion preferences.

Run npm run test:all, then tests/real_origin_onboarding.py and tests/transfer_ui.py with CHROMIUM_PATH set to the browser. The private build also supports tests/placement_voice.py, tests/speaking.py and tests/context_ui.py. The hosted speech backend, physical-device verification and human assessment gates remain tracked in [Phase 2](PHASE_2.md).
