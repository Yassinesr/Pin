# Everyday learning in Pīn

[Council fixes and checks](COUNCIL_FIXES.md) covers clarification, review intent, readings, scene variety, mobile practice, playback and download recovery.

[Adaptive conversations](ADAPTIVE_CONVERSATIONS.md) shows how an answer changes the closing question in all 60 scenes, with a café walkthrough and verification steps.

[Reply practice and return visits](REPLY_PRACTICE.md) covers the new input, optional recording, local voice and per-question review on top of the three-question experience below.

## What changed

A learner who understands a question in print can still freeze when someone asks it aloud. Today now starts with one situation. The learner hears or reads the question, tries a reply, works on relevant language and gets another chance to respond. My Chinese keeps their own examples alongside the original conversation.

| Before | After |
| --- | --- |
| ![Previous Today](phone-before-today.png) | ![One objective on Today](390-today.png) |
| ![Previous Explore](phone-before-explore.png) | ![Explore by intent](390-explore.png) |

| Reply aloud | Compare | Return and save | Revisit |
| --- | --- | --- | --- |
| ![Optional speaking](393-reply.png) | ![Sample exchange](390-compare.png) | ![End of session](390-ending.png) | ![My Chinese](390-journal.png) |

These are Chromium screenshots with synthetic learner data. The previous Explore capture shows the full scrollable page.

## Three-question conversations

[Product review, walkthrough and verification boundaries](REVIEW.md)

After the first reply, **Keep talking** offers two optional follow-ups in every situation. Learners can also go straight to practice. The final question changes wording after a completed comparison on a previous completed visit. On reload the question, open support and comparison state stay fixed. The signed-out sample uses memory only and can be reopened from sign-in.

- `packages/learning-engine/continuations.ts` holds draft questions, meanings and example answers. Keep the scene ID and round stable. Alternate final prompts share the same communicative intent. Use an exact recording key or show text. Personal text never becomes a playback key.
- `apps/web/follow-up.ts` keeps examples and saved versions hidden until comparison. `apps/web/topics.ts` lets learners choose one or more of the eight groups during setup or in Settings. Selected groups influence new recommendations after explicit choices, unfinished activities, due words and listening retries.
- Schema 1 adds optional `preferences.topics`, `Entry.continuation` and `Personal.second` and `Personal.third` fields. These travel in the existing snapshot. Blank edits remove an individual personal reply. Deleting the personal record preserves visit and scheduling history. No new authentication, cloud table or recording service is required.
- The opening exchange supplies the scored practice. Follow-up help and the selected closing guide optional recall. See the [audit fixes and verification](AUDIT_FIXES.md). Comparing extra replies does not create new graded events, establish speaking ability or change first-listen evidence.

## Ownership and flow

- `packages/learning-engine/scene-library.ts` owns the 60 existing situations in eight topics. Preserve IDs across reorderings. Each entry holds the exact recording keys, the situation and intent, a difficulty band, a reusable pattern, chunk boundaries, a writing character, candidate terms and a sample reply.
- `scene-plan.ts` resolves whole terms to practice IDs. For example, the café maps to 糖, 不用 and 谢谢. Searching all words containing 糖 would introduce unrelated senses. The missing sugar exercise and exact question reconstructions are additive draft practice content. They never enter a check. Exact quotation tasks accept the recorded word order. Learners can freely phrase the ungraded reply.
- `session.ts` uses the existing word pace, eligible history, due cards, session limits, explicit confirmation, interruption handling and FSRS replay. A scene starts with one related item and reserves space for overdue words before optional additions. `scenePolicy` bounds new practice, review count and total length. A familiar encounter can take just one reconstruction. When listening needs support, the planner reserves the question reconstruction even in a two-item session with overdue words. The exercise replays the question and records a written response. Optional writing uses the existing stroke guide and parent response.
- `encounters.ts` links the encounter to its practice run and selects the next recommendation. A chosen situation or pending activity wins. Due word cards, listening support, related situations and level guide later choices. This uses the existing scheduler. If no linked word is due, Today can revisit a previously supported question on a later local practice day. The latest successful playback takes precedence over older listening attempts. A silent or offline visit pauses that suggestion for the day without erasing earlier listening needs.
- `apps/web/scene-actions.ts` and `encounter.ts` handle playback, progressive help, personal examples, real-life challenges and completion. Playback uses the exact reviewed index and falls back to reading. A signed-out sample runs entirely in memory. In a local build a guest has a persistent local profile. Hosted accounts retain the existing sign-in and sync path.
- `tests/scene-plan.test.mjs`, `tests/encounters.test.mjs` and `tests/encounters.browser.cjs` cover the course, persistence and browser paths.

## Evidence and upgrade contract

Schema 1 and the IndexedDB store remain unchanged. The additive fields are optional. Old profiles need no rewrite. The snapshot can now include a journal with an active encounter, completed visits and editable personal records. A scene run pins its source ID, target IDs, versioned plan and shuffled answer positions. Preferences can hold selected goals and the current situation. Keep the source IDs and mappings compatible when extending this catalog. Changes to these relationships require a versioned migration before removing any historical mapping.

`packages/local-storage/journal.ts` and `backup.ts` check scene references, visit chains, mode, progress, run links and personal field sizes. Local compare-and-swap, cloud version conflicts and backup integrity checks still apply. Closing a scene commits the visit and practice archive together. A partial run retains its submitted answers without credit for a completed conversation. Removing personal content leaves practice records intact.

The optional `replyHelp` flag records a transcript opened while preparing the reply. This preserves the support state at the time of the topic choice. A completed visit adds `completedAt`. The one-day comparison uses the time between finishing the earlier visit and starting the new one. Older visits without a completion time still load and cannot trigger this comparison. An interrupted visit that starts on Monday and finishes on Friday cannot count as a four-day delay for another attempt on Friday.

First topic selection, completed playback, slow playback, support use and the reply method are separate from the scored word or sentence response. A selected topic is evidence about that question. A remembered reply is self-reported. An outside attempt is a separate optional note. Personal text stays in the learner snapshot and its backups, including supported account sync, and is never submitted to a coach. No pronunciation grading, independent production score or fluency inference is derived from that text. Assessment and matched probes retain their original rules.

## Verification

1. Run `npm ci` and `npm run test:all` with Node 24 or later. This builds the browser bundle. For type checks alone use `node node_modules/typescript/bin/tsc -p tsconfig.json --noEmit` so the browser bundle stays intact.
2. With Playwright and Chromium available, run `node tests/encounters.browser.cjs deeper listening a11y upgrade storage 320 375 390 393 430 768 1440`. The optional `PIN_PLAYWRIGHT` and `CHROMIUM_PATH` variables select a locally installed package and binary. Screenshots go to `build/walkthrough`.
3. For a hosted fixture, set `AMPLIFY_BACKEND_URL` to `https://preview.example.org` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` to `hpk_v1.preview` only for the build process. Run `npm run build:amplify` then `node tests/encounters.browser.cjs hosted`. The smoke test blocks external browser requests. Rebuild normally before testing the guest flow again.

The 215 Node tests passed, including the context and corpus suites. Chromium exercised the café journey, answer persistence before confirmation, another situation, saved examples, theme changes, mode changes, browser navigation, 125% text, long Mandarin, reduced motion, keyboard input, playback failure and separate IndexedDB stores. The upgrade fixture replaced the worker and marked shell while an exchange was open, then reloaded offline. The two-date Chromium test opens the transcript, completes a listening reconstruction, checks the same-day variation, then returns nine days later. It verifies that requesting help after the topic choice preserves the first-listen result through reload and in My Chinese. The hosted fixture cached 40 shell resources. These checks exercise software behavior. They do not establish learning effectiveness.

## Delivery and limitations

The browser bundle measured 19,592,071 bytes before the unified redesign, 10,647,394 after that redesign and 10,670,650 with follow-ups. Shared content stays in the offline module and uses the browser’s gzip DecompressionStream API. The service worker caches up to 48 recently requested public voice files separately from the shell. Previously unheard clips need a connection. The public baseline bundle contained 3,607 unique indexed voice paths, including all 118 unique scene clips. Both café audio headers returned HTTP 200. The build checks local recording hashes. Full live media playback was sampled only.

Production uses the existing Amplify origin and publishable key, plus the existing optional coach configuration. No new service or infrastructure migration is required. Live multi-device account sync, physical iPhone Safari, native keyboard behavior, human language review and learner outcomes still need separate verification. The existing draft bank and device voice fallback in optional speech practice retain their prior review status.
