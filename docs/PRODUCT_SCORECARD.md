# Pīn product scorecard

22 December 2026 · [Delivery roadmap](../_factory/technical/development-roadmap.md#delivery-sequence) · [Current walkthrough](encounters/CONTEXT.md) · [Reply practice](https://github.com/Yassinesr/Pin/blob/6468b6fb6c912d4f89a38b59bfd91f64b6eeb05f/docs/encounters/REPLY_PRACTICE.md) · [Three-question walkthrough](https://github.com/Yassinesr/Pin/blob/763b1eaeb4dbcba373b8dcbb84632623b0401344/docs/encounters/REVIEW.md)

| Version | Product rating | What a learner can do |
| --- | ---: | --- |
| Earlier review before the unified redesign | 7.3/10 | Practice individual skills and sample a scene. The daily mix could lose the original objective. |
| [Current main](https://github.com/Yassinesr/Pin/commit/3362e7561b5446b690669dad50cd3b144a2ab1fc) and observed live experience | **7.9/10** | Start with a situation, strengthen related language, return to the exchange and keep useful expressions. |
| [PR #22](https://github.com/Yassinesr/Pin/pull/22) at `763b1ea`, awaiting review | **8.2/10** | Choose topics, continue for two more questions and recall personal replies when the wording changes. |
| [PR #24](https://github.com/Yassinesr/Pin/pull/24) at `6468b6f`, built on #22 | **8.4/10** | Try a typed or recorded reply, compare privately and revisit an individual question when due. |

**Recommendation.** Keep the 60 situations. The new review queue helps learners retrieve an answer after a delay. The highest priority is to verify whether they can hear an unfamiliar speaker and answer appropriately on their own phones.

## Where the experience succeeds and breaks

![Today with one learning objective](encounters/390-today.png)

A learner hears 要加糖吗？ and recognizes the question about sugar. Pīn can offer help, let the learner try 不用了，谢谢。 and bring them back to the question after practice. Tomorrow, it can distinguish choosing the topic on the first listen from choosing it with the transcript. That is a concrete improvement over practicing unrelated words.

In #22 the next question is 在这儿喝还是带走？ The follow-up needs text because there is no indexed recording. With #24, learners on a compatible device can tap to hear a local Mandarin voice. They can try 在这儿喝，谢谢。 before revealing a takeaway example, then request a later attempt. A learner can still finish entirely in writing. Listening comprehension needs a separate check.

## Full scorecard

Scores reflect product design and observed functionality on a ten-point scale. A 5 means the task is possible with substantial friction, an 8 means a coherent experience with known gaps, and a 10 would require consistently strong performance across realistic conditions. Weights emphasize getting through conversations. Multiply each score by its percentage, sum and round once to one decimal. The earlier 7.3 is a historical judgment from a different rubric. Treat it as context only.

| Area | Weight | Live | PR #22 | PR #24 | Basis and remaining gap |
| --- | ---: | ---: | ---: | ---: | --- |
| Today and session continuity | 8% | 8.4 | 8.5 | 8.8 | Today offers due replies separately and keeps active lessons first. Learners can request another chance without repeating the lesson. |
| Onboarding and placement | 4% | 8.0 | 8.5 | 8.5 | Familiar sentences, an optional level check and pinyin preferences give several ways in. Topic selection adds relevance. Validate the first recommendation with unfamiliar learners. |
| Explore and navigation | 5% | 8.0 | 8.0 | 8.0 | Search and intent groups make focused practice accessible. Guided conversations, Studio and speaking practice still overlap. |
| Visual design | 5% | 8.7 | 8.8 | 8.8 | The illustrated scenes, Chinese type and ink-and-amber palette are distinctive. The new reply comparison clearly separates model and personal lines. |
| Mobile usability and accessibility | 5% | 8.1 | 8.2 | 8.3 | A 320 px Chromium check with 125% text covered a long answer, delayed playback failure and keyboard dismissal. Physical keyboards and VoiceOver remain untested. |
| Everyday conversations | 8% | 7.4 | 8.7 | 9.0 | Two follow-ups accept an attempt before comparison. The last question changes on review, but the dialogue still follows a script. |
| Listening | 7% | 8.0 | 7.9 | 8.2 | The 60 opening exchanges have indexed audio. An optional local Mandarin voice can read unrecorded lines on compatible devices. Availability and pronunciation still vary. |
| Speaking and conversation studio | 7% | 7.2 | 7.4 | 8.3 | Learners can record, replay, delete and compare a 20-second sample. No recognition or independent judgment of intelligibility is available in this flow. |
| Vocabulary and dictionary | 5% | 8.3 | 8.3 | 8.3 | Whole-term links, lookup and recall are useful. Twelve scenes have just one resolved recognition target. Check the intended sense before adding more. |
| Reading, grammar and sentence building | 5% | 8.0 | 8.0 | 8.0 | Reconstructing the original question ties reading to a goal. Exact word order is useful for quotation but restrictive for open production. |
| Character writing | 4% | 7.9 | 7.9 | 7.9 | All 60 designated writing characters have guides. In a fresh supported simulation 38 scenes offered tracing. Preserve optional practice and test whether writing helps later reading. |
| Adaptation and review scheduling | 6% | 8.6 | 8.6 | 8.9 | Question reviews use a one-, three- and seven-day schedule alongside the existing FSRS word plan. A learner has to flag the hard question manually. |
| Delayed recall and transfer | 5% | 7.4 | 7.8 | 8.5 | The browser exercise reached day 16 and included an interval reset. Changed wording encourages recall, but the learner has seen the situation before. |
| My Chinese and progress | 5% | 7.8 | 8.4 | 8.8 | My Chinese opens queued questions early or when due. Saved replies remain hidden until comparison. Retrieval from a large collection is still untested. |
| Personalization | 4% | 6.6 | 8.2 | 8.6 | Eight selectable topics, editable answers and explicit question selection let a learner shape what comes back. A saved line may still need a human check for fit. |
| Assessment integrity | 4% | 9.0 | 9.0 | 9.0 | Confirmation, support tracking, modality separation and exclusion of incomplete probes are strengths. Independent audio evidence and human outcomes remain limited. |
| Offline use and backups | 3% | 8.5 | 8.5 | 8.5 | Chromium covered interrupted practice, stale writes, offline shell replacement and backup round trips. Unheard clips need connectivity. Test archived device backups. |
| Motivation and real-life use | 4% | 7.4 | 7.9 | 8.2 | A learner can return to one useful exchange with a personal reply. Real-world use is still self-reported. |
| Performance and startup | 3% | 7.5 | 7.5 | 7.5 | The bundled course supports offline practice. The roughly 10.7 MB local script still warrants cold-start tests on slower phones. File size alone cannot predict time to first interaction. |
| Account journey and sync | 3% | 7.0 | 7.2 | 7.2 | Sign-in, recovery and conflict controls exist. The candidate restores a route to the sample. Cross-device behavior and recovery still need live acceptance. |
| **Weighted product rating** | **100%** | **7.9** | **8.2** | **8.4** | **Readiness and learning outcomes are evaluated separately.** |

## Who benefits most

| Learner | Best fit | Most important unresolved question |
| --- | --- | --- |
| Beginner | Illustrated context, pinyin, quiet mode and optional help | Can they recognize the question next time without reading it? |
| Learner who reads better than they listen | Audio-first openings and targeted reconstruction | Can they follow a new speaker when the question changes? |
| Learner preparing for daily life | Practical topics, saved examples and optional real-world challenges | Does a personally meaningful reply come to mind outside practice? |
| Advanced speaker | Studio, deliberate retrieval and harder scenarios | Can the conversation handle an unexpected reply? Only 3 of 60 everyday scenes are in the highest band. |

## Evidence, scope and uncertainties

- **Live sample.** A fresh Chromium profile played the café question and reply, showed the transcript and pinyin, and reached sign-in. Reload returned to sign-in. The public script still contained the unified listening flow and lacked the candidate's additional questions and sample shortcut. The signed-in portion of the live service was not exercised.
- **Code and content.** The scene mapping resolves 1, 2, 3 and 4 word targets for 12, 25, 22 and 1 scenes respectively. The fresh supported simulation used default preferences, no history and a new mix per scene. The current draft course has 5,672 items including 94 draft audio sentence exercises. The independent approval registry is empty. The separate scene recording index supports playback.
- **Audio.** All 120 original line positions map to 118 files. The candidate adds 120 questions, 120 model replies and 60 alternate closings. Exact matches cover 61, 61 and 2 respectively. That leaves 176 unmatched positions and 175 distinct text keys. All 86 matched follow-up files returned audio headers. Only sampled clips were played. These counts do not certify pronunciation or licensing.
- **Engineering.** The recorded local runs passed 211 tests for the unified version and 215 for the candidate. Chromium covered seven screen sizes and a simulated nine-day return. The candidate's hosted fixture used placeholder settings with external calls blocked. One local network buffer error cleared on rerun. The remote preview reported `BRANCH_LIMIT_EXCEEDED`. No GitHub Actions run was reported for the candidate at review time.
- **Reply practice.** [PR #24 walkthrough](https://github.com/Yassinesr/Pin/blob/6468b6fb6c912d4f89a38b59bfd91f64b6eeb05f/docs/encounters/REPLY_PRACTICE.md). All 215 Node tests, nine reply checks, four browser checks, the hosted fixture and the seven-width Chromium run passed locally. A simulated day 16 return included a reset and successful retirement. The microphone and device voices were simulated. [Amplify reported a branch limit](https://github.com/Yassinesr/Pin/pull/24#issuecomment-7945194151). No Actions run was visible at review time.
- **Unrated.** No numeric claim is made for measured fluency, retention, security, legal compliance, production uptime, speech recognition accuracy or commercial demand. Physical iPhone acceptance, authenticated multi-device verification, fluent review and authorized learner testing are still needed.

## What would justify 9.5

The same 20 weights give 7.905 for the live baseline, 8.194 for #22 and 8.432 for #24. Even giving listening and speaking perfect scores would add only 0.245 to the last figure. A 9.5 requires broader improvement. Reassess every row using observed behavior, including the slower phone experience, depth of language practice and account continuity. Keep the results below separate from the weighted design judgment.

1. **Listening.** Verify that people who needed text can recognize a new question by ear. Report unseen prompts, speaker changes, first attempts and support separately.
2. **Speaking.** Use independent Mandarin raters to judge whether another person could understand an appropriate reply. Accept natural alternatives. Keep self-reports separate.
3. **Personal relevance.** With consent, observe a learner finding and reusing an earlier reply after a delay. Check whether topic preferences help without starving due reviews.
4. **Reliability.** Demonstrate that an interrupted conversation survives offline use, switching devices, a conflicting edit and an upgrade. Reassess against the same weights after recording evidence.
