# Pīn audit fixes

The 11 findings below were reproduced with synthetic learners in the draft app. The changes protect future practice. Existing progress stays intact, including older listening marks that lack playback evidence.

| Finding | What a learner can now do | Verification |
| --- | --- | --- |
| 1. Restore | Restore into an empty profile after leaving a scene. Recorded activity blocks restore even when it lives outside the course history. The app rechecks progress after reading the file and asks before replacing settings. | Browser tests cover context-only progress, reload, empty journals, two cancellations and a confirmed restore. |
| 2. Listening | Wait for playback to finish, use a transcript or skip. Transcript-only turns and skips produce no listening mark. A replay or transcript is help. | Six failed plays, a stale completion and one successful completion in Chromium. |
| 3. Microphone | Hide either Context or Studio to stop capture. A late permission grant is discarded. | Four simulated live and delayed-grant cases. |
| 4. Reply selection | Use 我不想带走 or 我想在店里喝 for the café seating path. For unfamiliar typed replies, choose a path explicitly. | Typed input, reload, retry, manual choice and backup round trip. |
| 5. Follow-up help | After the first practice answer, try the questions that needed help. The alternate path also gives a reworded closing. Expand each example after answering. | Both questions checked across 60 scenes and in the café at 320 pixels. These optional exercises leave the scored plan and FSRS schedule independent. |
| 6. Review | Start recall without seeing the saved line on a collapsed card. Expand the card to read it deliberately. | Saved café seating answer hidden until expansion. |
| 7. Studio | Ask for repetition without using an answer slot. A second request reveals a sentence starter. | Two requests followed by two real replies. Requests never enter coach history or the spoken count. |
| 8. Quiet mode | Finish a sentence without a playback control. | Simulated playback count stays at zero. |
| 9. Practice levels | Distinguish a starting estimate from a level based on practice. | Seven estimate labels after skipped placement. The labels follow the existing six-observation blocks and Studio's spoken decision rules. |
| 10. Vocabulary | Practice the entire question first when the key expression has no matching recognition card, subject to due reviews. Retrieve the expression from English before revealing it at the end. | All 25 missing whole-key cases checked. Ending drills also cover single-card scenes. No new assessed translations. |
| 11. Startup and Windows | Download compressed course files alongside a smaller hosted script, reload offline and stage Chinese filenames on Windows. | Local hosted fixture transferred 8,570,256 bytes for the script and three packs, down from 10,709,635 bytes in the previous single bundle. The standalone build still embeds data. The Windows archive check uses Python's UTF-8 tar reader. |

## Reproduce locally

Use Node 24 or newer, installed dependencies and Chromium with Playwright. Set `PIN_PLAYWRIGHT` and `CHROMIUM_PATH` if needed. Run the guest checks without cloud configuration.

```sh
npm run test:all
npm run test:audit
node tests/reply-quality.mjs --require-all
node tests/reply-holdout.cjs
node tests/encounters.browser.cjs branching deeper listening storage a11y upgrade 320 375 390 393 430 768 1440
python -X utf8 tests/cloud_release.py
```

For the local hosted fixture, use a placeholder origin and publishable value in a separate shell. No backend credentials or deployment are required.

```sh
AMPLIFY_BACKEND_URL=https://preview.example.org AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.preview npm run build:amplify
node tests/encounters.browser.cjs hosted
node tests/audit-regressions.cjs hosted
```

The byte count excludes the rest of the page, audio and background offline installation. Measure public startup separately after deployment. Real phones, live cloud behavior, fluent review of draft language and delayed learner performance remain unverified.
