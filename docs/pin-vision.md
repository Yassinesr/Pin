# Pīn: Product Vision

Version 1.2, locked on 4 December 2026 and amended the same day (see the change log). The diagrams are in [`pin-flowcharts.md`](pin-flowcharts.md).

This document is the reference for what Pīn is. Changing anything in it requires an explicit decision, recorded in the change log at the end. The detailed rules for the first build are in [`pin-spec.md`](pin-spec.md).

## 1. The product

| | |
| --- | --- |
| Name | Pīn. The spelling and the link to 拼 still need a native speaker's review. |
| Promise | Make the Chinese you know usable. |
| Category | An adaptive Mandarin comprehension and transfer trainer. |
| Audience | Learners who have studied Chinese, roughly past an introductory course (legacy HSK 1–2 and up), and feel their study isn't turning into understanding. Placement decides suitability, not certificates. |
| Role | The app learners use when studying Chinese isn't translating into understanding Chinese. |

**What Pīn is not:**
- A beginner course or a pinyin course
- A full HSK curriculum
- A speaking tutor
- A streak-driven game

## 2. The problem: five training areas

Pīn trains five gaps between what a learner has studied and what they can use. These are training areas, not diagnoses. Pīn reports what happened ("missed by ear 4 times out of 10"). It never names a cause or makes claims about the learner's mind.

| Area | In the learner's words | What Pīn trains with | First available |
| --- | --- | --- | --- |
| Word recall | "I studied this word, but I keep forgetting what it means." | Retrieval from text and audio, spaced review | V0 |
| Sound recognition | "I know the characters, but I can't recognize the word when someone says it." | Written-versus-spoken comparisons, listening items, dictation, tone contrasts | V0 |
| Sentence comprehension | "I understand the words but not the sentence." | Sentence meaning in text and audio, built on contrast families | V0 (3 contrasts) |
| Construction | "I understand it when I read it but can't build something similar." | Building a sentence from tiles, swapping one part of a pattern | V0 (guided), V1 (more patterns) |
| Contextual transfer | "I understand familiar exercises but not when the context changes." | The same pattern in a sentence not seen before, new voices and speeds, dialogues | V0 (unseen sentences and voices), V2 (dialogues) |

## 3. Learning method

Each step:

- **Challenge:** a short comprehension task with familiar language.
- **Investigate:** a follow-up item that changes one thing. For example, the same word written then spoken, or the same sentence with one feature changed. The result guides practice. It never becomes a label.
- **Train:** targeted practice in the area where the learner missed.
- **Transfer:** the same language in a sentence, voice or context the learner hasn't seen.
- **Retain:** spaced retrieval over time.

**The understanding reveal** is the main interaction inside a session:
1. The learner meets a sentence and tries to understand it.
2. Before answering, they can uncover help one step at a time: pinyin, then word meanings, then the pattern.
3. They then apply the same pattern to a sentence they haven't seen.

Every reveal is logged as help, so an answer given after a reveal counts as practice, not evidence. That uncovering meaning this way is more satisfying than plain right-or-wrong feedback is a hypothesis.

**The session review** comes at the end of a session, like reviewing a finished game. Pīn revisits the two or three misses most worth a second look: it replays the audio, shows the sentence and highlights what changed the meaning. It isn't scored.

**The knowledge model** is Pīn's structured record of what each learner has shown they know. It is not an AI model, and it doesn't claim to know what is in the learner's head.
- **Nodes:** words and constructions, meaning patterns such as 没 + verb or 虽然…但是…. Each construction lists the words and constructions it requires.
- **Items:** sentences, and later dialogues and stories. Each lists the nodes it uses.
- **Evidence:** stored per node and per modality (written or spoken), taken from answer events.
- **Selection:**
  - An item is eligible once its prerequisites are known.
  - Sessions combine known nodes with one weak spot. For example: spoken sentences with 没, built only from words the learner recognizes in writing.
- **Rules:** explicit and deterministic. There is no calibrated cognitive model.

## 4. Experience

**Navigation:** three tabs, **Today**, **Explore** and **My Chinese**.

The mature product offers five learning experiences. They map onto the three tabs rather than adding tabs:

| Learning experience | Tab | From |
| --- | --- | --- |
| Daily Training: one personal session combining memory, comprehension and application | Today | V0 |
| Language Lab: words, listening, sentence patterns, construction, tones | Explore | V0 |
| Challenges: unfamiliar sentences without help. These use their own material, never the check material. | Explore | V1 |
| Immersion: stories, conversations and listening built from words the learner knows | Explore | V2 |
| My Chinese: what was studied, what was shown, what to practice next | My Chinese | V0 |

**Today:**
- One primary button, "Start training", with the estimated minutes and "days this week".
- No module menu on Today. Learners get indecisive, so the default path never asks them to choose.

**Explore:**
- Language Lab focus areas (Vocabulary, Listening, Sentence Lab), plus Challenges from V1 and Immersion from V2. Each runs the same engine with a focus.
- Only areas that exist in the current version are shown.
- Using Explore is never required.

**My Chinese:**
- Also holds Settings: the weekly plan, plus import and export.
- Shows what was observed, always with denominators, such as "In writing: 20 of 25 · By ear: 14 of 25".
- No skill bars, levels or scores.
- No percentages below 20 observations.

**First run:** (1) what Pīn does, (2) one sample challenge, (3) placement, (4) the first session, (5) an optional weekly plan. Showing what Pīn does comes before asking for a commitment.
- The sample challenge uses a demo sentence outside all content banks, so it doesn't spoil later first looks.
- Vocabulary import joins this sequence in V2.
- There is no "choose your objectives" step until it is defined what the choice would change.

**Default session:**

| Part | Time | Content |
| --- | --- | --- |
| Warm-up | 1 min | Familiar items. The session starts with success. |
| Challenge | 2 min | Comprehension in writing or by ear |
| Targeted training | 3 min | Words, listening or grammar contrasts |
| Application | 3 min | Construction or understanding in context |
| Closure | 1 min | Session review, then one line on what comes next |

A session takes about 10 minutes, and the split between parts adapts to the learner's answers. V0 already has every part. It just has less content to draw on.

**Behavior rules:**
- **Adopted:**
  - one recommended activity, and short sessions
  - a weekly plan the learner sets
  - resuming exactly where they left off, and no penalty after a break
  - **Finish now**, always available. Stopping early saves and reviews what was done, so a learner short on time never has to pick a different activity.
- **Checks:** short and separate from practice, offered periodically and easy to postpone.
- **Rejected:** streaks, XP, badges, leaderboards, red weakness dashboards, timers during practice, and words like "mastered", "fluent" or "level".
- **Motivation works on three timescales:**
  - **Seconds:** every item gives feedback or a discovery.
  - **Minutes:** every session has a manageable challenge and a chance to apply something.
  - **Weeks and months:** richer material and harder tasks as the learner improves. This depends on real content growth in V1 and V2, not artificial difficulty.
- **The intended reward:** understanding something that previously didn't make sense. That this motivates learners is a hypothesis, not a fact.

## 5. Content and audio

**Content:**
- **One reusable, reviewed repository** of words, contrast families and constructions, sentences, and dialogues later.
- **Practice and check material are kept apart** by family, so a check never repeats or nearly repeats something practiced.
- **No unreviewed Chinese text reaches learners in a release.** Agents may draft content, but a native speaker approves it.

**Audio: synthetic voices by default, with these rules:**
1. **Source.** Text-to-speech audio is generated with ElevenLabs for words, sentences, dialogues and alternative speeds.
2. **Generated once, offline.** A build-time script generates audio, caching it by a hash of the text, model, voice and settings. Nothing is generated in the browser, and the API key never appears in the app or the repository.
3. **Screened, then reviewed.**
   - Automated screening runs first: speech recognition compared with the text, duration limits, and loudness.
   - **V0 and V1:** a native speaker listens to every clip before release.
   - **From V2, at a larger scale:** for example, about 96,000 clips would take roughly 400 hours to listen to.
     - Every check clip and every flagged clip is still reviewed.
     - Other practice clips are approved in batches. A random 5% sample of each batch is reviewed [DEFAULT]. The batch is released only if the sample's error rate is under 1% [DEFAULT]; otherwise the whole batch is reviewed.
     - From V1, learners can report a clip, which sends it back for review.
   - Polyphonic characters, neutral tones, the tone changes of 一 and 不, third-tone pairs, erhua and single-syllable words are always on the review list.
4. **Voices.**
   - At least three voices: two used in practice, one kept for checks only.
   - The app tells learners the voices are synthetic and reviewed by native speakers.
5. **Licensing.**
   - Generate audio only on a paid plan with commercial rights.
   - Don't ship output from models ElevenLabs labels beta or alpha. Its Beta Services terms forbid commercial use.
   - Check the terms of any Voice Library voice before use.
   - Record the model, voice, plan and date for every clip.
6. **Choosing the model.** Compare candidates on identical Chinese material before choosing a default:
   - Candidates: `eleven_v4`, `eleven_multilingual_v2` and `eleven_flash_v2_5`. `eleven_v3` is now a previous generation.
   - Test material: polyphonic characters, sandhi, neutral tones, single syllables, sentences and one dialogue.
   - Judge by the native reviewer's error rate per 100 clips and a naturalness rating.
7. **Imported vocabulary.**
   - Audio for words learners import is generated on demand by a server that holds the API key. It is cached and shared across learners.
   - It is used in practice only, labelled as unreviewed until approved, and never used in checks.
   - This needs the backend, so it arrives with accounts in V2.
8. **Native recordings.**
   - Kept for external benchmarks from V3.
   - Any claim that learners understand real speakers requires results measured on native audio.

## 6. Measurement

These rules carry over from the specification and apply in every version:

- Answer events are append-only and never edited.
- Only unassisted first attempts count as evidence. Feedback right after an answer is practice, not a result.
- Checks use material and a voice the learner hasn't practiced with, and give no feedback until the check ends.
- Every number shows its denominator.
- Change over time always comes with a note that some of it would happen by chance or from other study.
- No claim that Pīn caused improvement until a controlled comparison exists.
- No formal cognitive diagnosis.
- **A baseline is built in.** Pīn ships with a simpler policy, spaced review plus randomly chosen eligible sentences, which can be switched on in the configuration. Once learners can be compared, the adaptive policy must beat this baseline, or it gets simplified.

**What "better" means.** Each target, how it would be measured, and whether that measurement needs learners:

| Target | How it is measured | Needs learners |
| --- | --- | --- |
| Lasting vocabulary | Delayed, unassisted retrieval | Yes |
| Listening | Familiar language understood in voices and sentences not practiced with | Yes |
| Grammar | Unfamiliar sentences with known patterns, interpreted correctly | Yes |
| Transfer | Results on reserved sentence families | Yes |
| Efficiency | Retained learning per minute, adaptive compared with baseline | Yes |
| Personalization | Adaptive compared with baseline | Yes |
| Sustainable practice | Practice days, and returns after breaks | Yes |
| Audio quality | Native reviewer's errors per 100 clips | No |
| Usability | Time from opening the app to the first answered item | No, a first estimate is possible without learners |

Most of these need learners, so until then they remain targets, not results.

## 7. Technology

**Now:**
- A local-first progressive web app: TypeScript, React, Vite, IndexedDB, `ts-fsrs` and a service worker.
- Works offline. Learners can export and import their data.
- ElevenLabs is used only at build time.

**From V2:**
- Accounts, sync, subscriptions and the audio server, built on Supabase.

## 8. Releases

| Version | Content | Adds | Done when |
| --- | --- | --- | --- |
| V0 First implementation | 80 words, 3 constructions | The complete daily session (vocabulary, listening, sentence comprehension, guided construction, immediate transfer, session review), the reveal, checks, the audio pipeline and the baseline policy | All spec gates G1–G5 pass |
| V1 First learning product | 300–500 words | More constructions, Challenges, a button to report a clip, every clip reviewed | To be specified after V0 |
| V2 Expanded trainer | 1,000+ words | Dialogues, imported words with on-demand audio, accounts and sync, richer reading and listening | To be specified |
| V3 Independent comprehension | Licensed native material | External benchmarks on native audio | To be specified |

These targets are planning choices, not research findings.

## 9. Known risks (accepted, not resolved)

- **Audio quality.** ElevenLabs' Mandarin quality hasn't been tested on Pīn's material. Its documentation describes pronunciation controls only for English, so fixing a wrongly read polyphonic character may require changing the input text, for example substituting a character with the intended reading.
- **Review workload.** Synthetic audio moves the cost from recording to listening.
  - Generation is cheap. At ElevenLabs' advertised API rates ($0.08 per 1,000 characters for v4, v3 and Multilingual v2; $0.04 for v4 Turbo and Flash), 96,000 clip variants at 3.15 million characters come to about $252 on v4.
  - Listening is the cost. About 7,800 clips at roughly 15 seconds each is about 30 hours of native review. 96,000 clips would be about 400 hours, which is why review switches to sampling from V2. Reviewing the text comes on top.
- **Differentiation.** It is unproven. Literate Chinese, Du Chinese, SuperChinese and Baolingo each cover parts of this space.
- **Effectiveness.** It is unvalidated, and no learner trials are planned yet.
- **Willingness to pay.** It is unknown.

## 10. Change log

| Date | Version | Change |
| --- | --- | --- |
| 2026-12-04 | 1.0 | Vision locked. Written-versus-spoken recognition becomes the first module of the engine, not the whole product. ElevenLabs is adopted for audio. |
| 2026-12-04 | 1.2 | From the owner's flowcharts: the second tab is renamed Explore, the first-run order is set, Finish now is added, and Settings moves under My Chinese. The flowcharts are added as `pin-flowcharts.md`, aligned with this document. |
| 2026-12-04 | 1.1 | The first implementation must show the mature product's identity, so V0 now includes guided construction, immediate transfer, the understanding reveal and the session review. Added: the knowledge model (words and constructions as nodes), five learning experiences mapped onto the three tabs, motivation on three timescales, a built-in baseline policy, measurable targets, and sampled audio review from V2. Rejected: narrowing Pīn to a listening companion because competitors exist. Outside market research is used for specific, checkable questions, not to reopen the vision. |
