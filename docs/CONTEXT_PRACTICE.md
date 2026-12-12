# Phase 1 practice expansion · 12 December 2026

Choose **Practice in context** on Today or at the end of a practice session. Start five turns, focus on a skill, or browse examples. My Chinese displays estimated practice levels. These are internal starting points for practice. Independent assessment remains separate.

| Area | Private build |
|---|---|
| Vocabulary | 5,055 distinct written recognition prompts in the practice bank. 4,247 of the 5,000 ranked entries match at least one segmented example. A match does not verify the intended dictionary sense. |
| Writing | 2,992 guided characters plus eight freehand models without stroke scoring. |
| Context | 15,000 attributed example pairs in four tiers estimated from length and character ranks. |
| Grammar | 1,101 recurring cloze frames with at least four occurrences each. Automatically inferred word classes need review. |
| Speaking | 150 single-turn situations with model replies across 15 settings alongside the existing 16 branching scenes. Replies in this exercise are self-rated. |
| Media | 17,300 supplemental clips plus 3,306 existing files in the private audio directory. Public builds use device speech for supplemental exercises when available. |

The selector favors the current skill band, estimated familiar vocabulary, delayed practice and converting understood sentences into production. It penalizes recent repeats. Six independent opportunities can change the estimate. Hints and latency affect confidence. Writing and speaking include learner reflections. The rolling context history holds 1,000 turns. A placement reset starts a fresh estimate. These heuristics still need calibration with learners.

## Verification and rebuilding

Run npm run test:all. With private media present, run node scripts/private-app.mjs and then python tests/context_ui.py. CHROMIUM_PATH can specify a Chromium executable. The browser test uses simulated audio input. Physical phone performance, microphone quality and end-to-end AWS sync remain unverified for this build.

Sources and licenses are in [CREDITS](../resources/CREDITS.md). The pinned sentence chunks, cuts, frames and authored situations are sufficient for normal builds. To regenerate the supplemental media in a fresh private-audio/phase1 directory, install sherpa-onnx, numpy and lameenc and extract vits-icefall-zh-aishell3 locally.

```sh
npm run build
node scripts/audio-order.mjs > /tmp/pin-supplement.json
python scripts/voice-pack.py /path/to/vits-icefall-zh-aishell3
python scripts/voice-pack.py /path/to/vits-icefall-zh-aishell3 15000 /tmp/pin-supplement.json
node scripts/private-app.mjs
```

Do not reorder the pinned rows without migrating saved exercise IDs and rebuilding the corresponding audio. The supplemental pack SHA-256 across MP3 bytes concatenated by ascending numeric ID for this delivery is d44b9378828b67963ba31c422b019dc6ce8170487448417fa5885b4dd14d1e52. Regeneration can produce different bytes. Check pronunciation, translation alignment, content suitability and distribution rights before releasing the new bank publicly.
