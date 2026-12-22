# Pīn product review · 22 December 2026

This review covers [PR #22](https://github.com/Yassinesr/Pin/pull/22) at `763b1ea`. See [reply practice](REPLY_PRACTICE.md) for the later changes and test results.

**My design rating for this branch is 8.2/10.** The earlier 7.3/10 review preceded both the unified learning redesign and this follow-up. The scores reflect product judgment. Actual learner outcomes remain unmeasured.

Recognizing 糖 can help someone decline sugar. It offers little help when the barista immediately asks whether the order is for here or to go. Pīn now gives the learner time to respond to that question and one more before returning to the original exchange for practice. A shorter path goes directly to practice.

| Area | Earlier | This branch | What changed |
| --- | ---: | ---: | --- |
| Cohesion | 5.5 | 8.5 | Today, the opening question, scheduled practice and My Chinese share a situation. Follow-ups still rely on rehearsal. |
| Everyday scenes | 8.0 | 8.7 | All 60 situations go three questions deep. A later visit can change the final wording. The conversation follows a script. |
| My Chinese | 6.0 | 8.4 | Learners can save, retrieve and remove personal answers to individual questions. Larger collections need usability testing. |
| Listening | 7.5 | 7.9 | The original questions have recordings and support controls. Many new follow-ups are text only. |
| Speaking | 7.0 | 7.4 | Learners can reply before seeing an example. The app cannot verify what someone actually said during these turns. |
| Explore | 6.0 | 8.0 | Practice is grouped by intent. The scene browser supports English, pinyin and Chinese. Focused speaking options still overlap. |

## Walkthrough

| Choose topics | Think before looking | Compare a personal reply |
| --- | --- | --- |
| ![Optional topic choices](390-topics.png) | ![Second café question](390-follow.png) | ![A different personal answer](390-personal.png) |

The screenshots use synthetic replies in Chromium.

## Verification boundaries

**Live app.** On a fresh 390 × 844 Chromium profile I opened [Pīn](https://pin.amplify.app/apps/web/), played the café question, requested the transcript and pinyin, selected Sugar, compared the reply and played it. After continuing to sign-in, reload returned to sign-in without a visible way back to the sample. This branch adds that route. All 86 distinct recording paths used by the new material returned audio headers. Only the two café clips were played in this live walkthrough.

**Local build.** The browser suite covers seven screen sizes, keyboard and large text, interruption, offline upgrade, stale writes, profile isolation and a simulated return nine days later. I changed a travel recommendation to food, tried extra questions, restored a personal answer and removed it. The hosted fixture uses placeholder configuration and blocks external browser requests.

**Learning evidence.** Opening a comparison adds no score and changes no word schedule. A differently worded question offers a chance to use familiar language. Independent transfer still requires separate observation.

## Next priorities

1. Have a fluent Mandarin reviewer check the draft wording, pinyin, politeness and whether both closing prompts still allow a learner’s personal answer.
2. Record missing questions first using the owner-managed recording process. Of the 120 extra exchanges, 61 questions and 61 replies have exact recordings. Two of the 60 alternate closings have recordings.
3. Test iPhone Safari with a software keyboard, interrupted playback and conflicting edits on two signed-in devices. Confirm that the interrupted reply survives.
4. Ask learners to answer a different speaker’s offer several days later. Observe which replies they produce before seeing a model, which need help and which remain inaccessible. Keep self-reports separate from observed responses.
