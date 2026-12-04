# Pīn: Product Vision

Version 1.0, locked on 4 December 2026.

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
| Construction | "I understand it when I read it but can't build something similar." | Ordering tiles, choosing the correct sentence, swapping one part of a pattern | V1 |
| Contextual transfer | "I understand familiar exercises but not when the context changes." | Unseen sentences, new voices and speeds, dialogues | V1 (sentences and voices), V2 (dialogues) |

## 3. Learning method

Each step:

- **Challenge:** a short comprehension task with familiar language.
- **Investigate:** a follow-up item that changes one thing. For example, the same word written then spoken, or the same sentence with one feature changed. The result guides practice. It never becomes a label.
- **Train:** targeted practice in the area where the learner missed.
- **Transfer:** the same language in a sentence, voice or context the learner hasn't seen.
- **Retain:** spaced retrieval over time.

## 4. Experience

**Navigation:** three tabs, **Today**, **Train** and **My Chinese**.

**Today:**
- One primary button, "Start training", with the estimated minutes and "days this week".
- No module menu on Today. Learners get indecisive, so the default path never asks them to choose.

**Train:**
- Optional focus areas: Vocabulary, Listening, Sentence Lab and Comprehension. Each runs the same engine with a focus.
- Only areas that exist in the current version are shown.
- Using Train is never required.

**My Chinese:**
- Shows what was observed, always with denominators, such as "In writing: 20 of 25 · By ear: 14 of 25".
- No skill bars, levels or scores.
- No percentages below 20 observations.

**Default session:**

| Part | Time from V1 | Content |
| --- | --- | --- |
| Warm-up | 1 min | Familiar items. The session starts with success. |
| Challenge | 2 min | Comprehension in writing or by ear |
| Targeted training | 3 min | Words, listening or grammar contrasts |
| Application | 3 min | Construction or understanding in context |
| Closure | 1 min | What was practiced, and what comes next |

From V1, a session takes about 10 minutes, and the split between parts adapts to the learner's answers. V0 sessions are shorter (about 6 minutes) because the construction and context exercises don't exist yet.

**Behavior rules:**
- **Adopted:** one recommended activity, short sessions, a weekly plan the learner sets, resuming exactly where they left off, and no penalty after a break.
- **Checks:** short and separate from practice, offered periodically and easy to postpone.
- **Rejected:** streaks, XP, badges, leaderboards, red weakness dashboards, timers during practice, and words like "mastered", "fluent" or "level".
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
   - A native speaker then listens to every clip before release.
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
| V0 Engineering prototype | 80 words, 3 contrasts | Storage, exercise generation, the audio pipeline, practice selection and check integrity | All spec gates G1–G5 pass |
| V1 First learning product | 300–500 words | Construction, transfer to unseen sentences, at least 3 voices, the full 10-minute session, every clip reviewed | To be specified after V0 |
| V2 Expanded trainer | 1,000+ words | Dialogues, imported words with on-demand audio, accounts and sync, richer reading and listening | To be specified |
| V3 Independent comprehension | Licensed native material | External benchmarks on native audio | To be specified |

These targets are planning choices, not research findings.

## 9. Known risks (accepted, not resolved)

- **Audio quality.** ElevenLabs' Mandarin quality hasn't been tested on Pīn's material. Its documentation describes pronunciation controls only for English, so fixing a wrongly read polyphonic character may require changing the input text, for example substituting a character with the intended reading.
- **Review workload.** Synthetic audio moves the cost from recording to listening. At V2 scale (about 7,800 clips, at roughly 15 seconds of careful listening each), that's about 30 hours of native review, plus reviewing the text.
- **Differentiation.** It is unproven. Literate Chinese, Du Chinese, SuperChinese and Baolingo each cover parts of this space.
- **Effectiveness.** It is unvalidated, and no learner trials are planned yet.
- **Willingness to pay.** It is unknown.

## 10. Change log

| Date | Version | Change |
| --- | --- | --- |
| 2026-12-04 | 1.0 | Vision locked. Written-versus-spoken recognition becomes the first module of the engine, not the whole product. ElevenLabs is adopted for audio. |
