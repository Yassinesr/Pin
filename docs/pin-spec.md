# Pīn V0: Learning and Behavioral Design Specification

Version 0.4, draft, December 2026. For owner review. Not yet approved for implementation.

This specification covers V0, the engineering prototype of Pīn's learning engine. V0 implements the first training areas of the product vision in [`pin-vision.md`](pin-vision.md): word recall, sound recognition, sentence comprehension, guided construction and immediate transfer, built on three constructions. V0 is a complete daily session with little content, not a partial product. If this document and the vision conflict, the vision wins and this document is corrected.

## 0. How to use this document

- This document defines Pīn's educational logic. An implementing agent must not add exercise types, scoring rules, progress claims, rewards or user-facing copy that this document does not define. If something needed is missing, record it in `OPEN_QUESTIONS.md` and do not invent it.
- Markers:
  - **[DEFAULT]**: a starting value chosen for the prototype. It is not research-established. All such values live in one file, `app/src/config.ts`.
  - **[OWNER]**: a decision the owner must confirm.
  - **[NATIVE]**: must be reviewed by a native Mandarin speaker before use.
- Rule IDs (V-, T-, B-, O-) are referenced by tests and reviews.
- Simulations and tests check that the software follows this document. They do not show that Pīn teaches anyone anything.

## 1. Scope

**Central question for V0:** can Pīn help learners understand spoken Chinese made of language they already recognize in writing?

**Audience:** adults who finished an introductory Mandarin course (about legacy HSK 1–2) and recognize familiar Chinese in writing better than by ear. The placement result (§8.1) decides suitability, not certificates.

**Screens:** three tabs (Today, Explore and My Chinese), plus a session screen (practice, placement or check) and Settings, which is reached from My Chinese.

**In scope:**
- The content in §3
- Exercises E0–E6, the understanding reveal, immediate transfer and the session review
- A baseline policy, kept for later comparison (§7.9)
- Placement, practice sessions and periodic checks
- The My Chinese screen, and focus sessions in the Explore tab (§7.8)
- Local storage, offline use, export and import

**Out of scope for this version:**
- Accounts and cloud sync
- Notifications
- Streaks, XP, badges and leaderboards
- Speech recognition and pronunciation scoring
- Handwriting
- A reading library or a full HSK course
- Generating text or audio at runtime. Audio is generated at build time only (§3.6).
- A research holdout bank
- Challenges and further constructions (V1)
- Dialogues and other connected speech longer than one sentence (V2)
- Imported vocabulary (V2; it needs a server to generate audio)
- Native-audio benchmarks (V3)
- Randomized evaluation. The event log must still record enough to add it later (§5.1, `focusAtTime`).

**Code and content locations:**
- The new app lives in `app/` and content in `content/`.
- The previous app in `dist/` is not modified. Its word list (`dist/spoken-words.js`, `window.SPOKEN_WORDS`) may be used as a source for drafting content.

## 2. Terms

| Term | Meaning |
| --- | --- |
| Word | One entry in the word list: one or more characters with one meaning sense. |
| Modality | `written` (characters only, no pinyin, no audio) or `spoken` (audio only). |
| Clip | One audio file of a word or sentence in one voice at one speed. |
| Voice | One synthetic voice: A, B or C. A and B are practice voices. C is the probe voice and is used only in probes. |
| Family | 3–4 sentences built around one contrast (time, negation or 了). |
| Bank | `practice` or `check`. Each family belongs to exactly one bank. |
| Probe | An unassisted question used as evidence. Probes are answered during placement, in a first look (§8.2) or in a check. No feedback is given until the probe set ends. |
| Matched pair | The written probe and the spoken probe for the same word. |
| Pair outcome | The result of one matched pair: `both`, `writtenOnly`, `spokenOnly` or `neither`. |
| Pair-eligible word | `isolatedItem` is true and `isolatedAudioAmbiguous` is false. |
| Focus word | A word selected for extra practice (§7.2). |
| Unassisted answer | An answer with at most 2 plays, no slow audio, no pinyin shown, no text shown and no reveal used. |
| Construction | A sentence pattern, such as 没 + verb. Words and constructions are the nodes of the knowledge model. |

## 3. Content

### 3.1 Files

```
content/
  manifest.json    { "schemaVersion": 1, "contentVersion": "2026.12.0" }
  voices.json
  words.json
  constructions.json
  demo.json        (sample-challenge sentences, outside all banks)
  families.json    (families, each containing its sentences)
  clips.json
  audio/<clipId>.m4a
  review/          (CSV files for native review)
```

IDs are stable and never reused. To remove an item, set its status to `retired`.

### 3.2 Types

```ts
type ReviewStatus = 'draft' | 'approved' | 'rejected' | 'retired';
interface Review { status: ReviewStatus; reviewer?: string; date?: string; notes?: string }

interface Voice {
  id: 'A' | 'B' | 'C';
  role: 'practice' | 'probe';    // A and B: practice; C: probe
  provider: 'elevenlabs' | 'native';
  providerVoiceId: string;
  description: string;           // e.g. "female, standard Mandarin, neutral delivery"
  license: { plan: string; commercial: boolean; checkedOn: string; notes?: string };
}

interface Word {
  id: string;                    // "w-kafei"
  hanzi: string;                 // "咖啡"
  pinyin: string;                // tone marks, one space between syllables: "kā fēi"
  pinyinNumeric: string;         // "ka1 fei1"; neutral tone = 5; ü written as v
  pinyinAccepted: string[];      // extra accepted numeric forms, such as neutral-tone variants [NATIVE]
  glosses: string[];             // glosses[0] is the option text
  pos: 'noun' | 'verb' | 'adj' | 'adv' | 'measure' | 'pronoun' | 'number' | 'time' | 'particle' | 'other';
  frequencyRank: number;
  isolatedItem: boolean;         // may be asked alone in E1–E3. Particles: false [NATIVE]
  isolatedAudioAmbiguous: boolean; // a common word has the same syllables and tones, e.g. 他/她/它, 在/再 [NATIVE]
  hsk?: { version: '2.0' | '3.0'; level: string };
  review: Review;
}

type Time = 'past' | 'present' | 'future' | 'none';
type Polarity = 'affirmative' | 'negative';
type Aspect = 'le_completed' | 'le_change' | 'none';

interface Sentence {
  id: string;
  hanzi: string;                 // includes final punctuation
  tokens: { text: string; wordId?: string }[];  // every non-punctuation token has a wordId
  pinyin: string;
  translation: string;           // English; used as option text
  features: { time: Time; polarity: Polarity; aspect: Aspect };
  constructionIds: string[];     // at least one
  acceptedOrders: string[];      // other grammatical orders of the same tokens, in Hanzi, e.g. 昨天我没去学校。 [NATIVE]
  recorded: boolean;             // false for check-bank variants that only supply distractors
  review: Review;
}

interface Family {
  id: string;
  bank: 'practice' | 'check';
  contrast: 'time' | 'negation' | 'le';
  stimulusIds: string[];         // sentences that may be shown; check bank: exactly 1
  sentences: Sentence[];         // 3–4
  note: string;                  // one-line explanation shown in practice feedback [NATIVE]
  review: Review;
}

interface Construction {
  id: string;                    // "c-mei-past-negation"
  label: string;                 // shown to learners: "没 + verb: didn't do something"
  pattern: string;               // "Subject + (time) + 没 + verb (+ object)"
  requiresWords: string[];       // words the pattern itself uses, e.g. 没
  requiresConstructions: string[];
  note: string;                  // short explanation shown at the third reveal step [NATIVE]
  review: Review;
}

interface Clip {
  id: string;
  target: { type: 'word' | 'sentence'; id: string };
  voice: 'A' | 'B' | 'C';
  speed: 'natural' | 'slow';
  file: string;
  durationMs: number;
  loudnessLufs: number;
  transcript: string;            // the Hanzi the clip must say
  generation?: {                 // present on synthetic clips
    model: string;               // e.g. "eleven_v4"
    inputText: string;           // text sent to the API; may differ from transcript to fix a reading [NATIVE]
    settings: Record<string, number | string | boolean>;
    inputHash: string;           // hash of model + voice + inputText + settings
    generatedAt: string;
    plan: string;
  };
  screening?: { asrText: string; asrMatch: boolean; flags: string[] };
  review: Review;
}
```

Illustrative check family [NATIVE]:

| Role | Sentence | Translation | Differs from the stimulus in |
| --- | --- | --- | --- |
| Stimulus (recorded) | 我昨天没去学校。 | I didn't go to school yesterday. | n/a |
| Variant | 我昨天去学校了。 | I went to school yesterday. | polarity |
| Variant | 我明天不去学校。 | I'm not going to school tomorrow. | time |
| Variant | 我今天没去学校。 | I didn't go to school today. | time |

### 3.3 Content targets [DEFAULT] [OWNER]

| Asset | Count |
| --- | --- |
| Words | 80, of which about 60 are pair-eligible |
| Practice families | 20, each with 3 recorded sentences (60 sentences) |
| Check families | 40, each with 1 recorded stimulus and 2–3 text-only variants |
| Constructions | 3: time reference, negation with 没 and 不, selected uses of 了 |
| Voices | 3: A and B for practice, C for probes only |
| Natural clips | 400: words 80 × 3 (A, B, C), practice sentences 60 × 2 (A, B), check stimuli 40 × 1 (C) |
| Slow clips | 120: practice sentences 60 × 2 (A, B) at speed 0.8 [DEFAULT]. None for words or probes. |
| Total | 520 clips |

**Why check families have one recorded stimulus:** a learner sees each check family once (§8.3). With 40 families, each learner can get about 40 check sentences in total. Variants that are only used as distractors don't need recordings.

**Word list [OWNER]:** draft the list from `dist/spoken-words.js`, keeping words that can build sentences for the three contrast types. The owner approves the list.

**Audio format:**
- AAC-LC `.m4a`, mono, 64 kbps, loudness-normalized.
- Leading and trailing silence trimmed to 150 ms.
- Generation and review follow §3.6.

**Natural speed** means ordinary conversational pace, with the reductions and neutral tones of everyday speech. It must not be slowed down or over-articulated. The reviewer rejects clips that sound read aloud or robotic [NATIVE].

### 3.4 Validator

`npm run content:validate` exits with an error if any V rule fails. Warnings are printed but don't fail the run.

- **V1** IDs are unique across all files.
- **V2** `schemaVersion` matches the app.
- **V3** Each word's `pinyinNumeric` has one syllable per character. Exceptions are a warning and need a review note.
- **V4** Every numeric syllable is valid pinyin: letters plus `v` for ü, and a tone digit from 1 to 5.
- **V5** A sentence's token texts join exactly into its `hanzi`. Every non-punctuation token has a `wordId` that exists.
- **V6** Every family has 3–4 sentences. A check family has exactly one stimulus. In a practice family, every recorded sentence is a stimulus.
- **V7** In a check family, every other sentence differs from the stimulus in exactly one feature. In a practice family, every two sentences differ in at least one feature.
- **V8** Translations within a family are distinct after normalizing case, whitespace and punctuation.
- **V9** Every word and every recorded sentence has the approved clips that §3.3 lists for its voices and speeds. Each clip's transcript equals its target's `hanzi`, ignoring punctuation.
- **V10** No check-bank sentence's sequence of word IDs is identical to a practice-bank sentence's, or within edit distance 1 of it.
- **V11** Words in the list that share a `pinyinNumeric` must all have `isolatedAudioAmbiguous: true`.
- **V12** Every `particle` has `isolatedItem: false`.
- **V13** Each clip's duration is between 300 and 8,000 ms [DEFAULT], its loudness is −20 ± 3 LUFS [DEFAULT], and its file exists.
- **V14** Every voice has `license.commercial: true`. Every synthetic clip has a complete `generation` record.
- **V15** A release build loads only `approved` items. A dev build may load `draft` items and then shows a "DRAFT CONTENT" banner.
- **V16 (warning)** A word appears in no practice sentence.
- **V17 (warning)** A check stimulus is longer than 12 characters [DEFAULT].
- **V18** No voice C clip targets a practice-bank sentence, and no voice A or B clip targets a check-bank stimulus. Voice C word clips exist but are played only in probes (T-24).
- **V19** Every sentence has at least one `constructionId`, and each one exists.
- **V20** Every entry in `acceptedOrders` uses exactly the same tokens as its sentence.
- **V21** The prerequisites between constructions contain no cycles.

### 3.5 Review workflow

1. Agents draft content with status `draft`.
2. The validator passes.
3. `npm run content:review-export` writes one CSV per file, with columns for ID, Hanzi, pinyin, translation, features, note, status and reviewer notes.
4. A native reviewer fills in the status and notes.
5. `npm run content:review-import` applies the review, then the validator runs again.
6. Audio is generated only after the text is approved (§3.6).

### 3.6 Audio generation and review

**Generation:**
- Audio is generated at build time only, by `npm run audio:generate`. The app never calls a speech API.
- The API key comes from the `ELEVENLABS_API_KEY` environment variable. It is never committed and never included in the app (T-23).
- Input is approved words and sentences only. For each clip §3.3 requires, the script sends `generation.inputText` (normally the Hanzi), the voice's `providerVoiceId`, the chosen model and the settings.
- Slow clips use the provider's speed setting: 0.8 [DEFAULT].

**Caching:**
- Each output file is named by its `inputHash`. If that file already exists, it isn't generated again.
- Changing the text, voice, model or settings creates a new hash and a new clip, with status `draft`.

**Post-processing:** convert to the audio format in §3.3, trim silence and normalize loudness.

**Automated screening** (`npm run audio:screen`), with results stored in `clip.screening`:
- Speech recognition runs on each clip, using any offline Mandarin model. `asrMatch` is true when its text equals the transcript, ignoring punctuation. A mismatch adds a flag but doesn't reject the clip, because speech recognizers make their own errors.
- Duration or loudness outside the V13 limits adds a flag.
- These always add a flag:
  - a word containing a polyphonic character, from the list in `content/review/polyphones.txt` [NATIVE]
  - neutral tones
  - 一 or 不
  - two third tones in a row
  - erhua
  - single-syllable words

**Native review** (`npm run audio:review`):
- A local page, separate from the app, lists clips with flagged ones first.
- It plays each clip with its Hanzi and pinyin and records approve or reject, with a note.
- Every clip needs a decision before release.

**Fixing a wrong reading:**
- Change `inputText`, for example by adding context or substituting a character that has the intended reading.
- Regenerate and review again. The `transcript` stays the same.
- Record the reason in the review notes.

**Choosing the model** [OWNER, O-10]:
1. Before generating the full set, generate the same 60-item test set with each candidate model and voice: 20 single words including polyphonic characters and neutral tones, 20 sentences with 一, 不 or third-tone pairs, and 20 contrast sentences.
2. The reviewer counts errors per clip and rates naturalness from 1 to 5.
3. The lowest error rate wins. Naturalness breaks ties.

## 4. Exercises

**Rules for all exercises:**
- Option order and item order come from the seeded random generator (§13).
- Every multiple-choice item has a **Not sure** option, always last. Choosing it counts as incorrect and is logged as `notSure`.
- No timer is shown. Response time is logged.
- Probes give no feedback until the probe set ends (§8.4). Practice gives feedback right after each answer.

**E0 Connect (not scored)**
- Shows the Hanzi, pinyin and `glosses[0]`.
- Plays voice A's natural clip automatically, with a replay button.
- Logged as an exposure event.

**E1 Written word → meaning**
- Stimulus: Hanzi only.
- Options: the target's `glosses[0]` plus 3 distractor words' `glosses[0]`.
- Distractors:
  - must be `isolatedItem` words
  - must have the same `pos` when at least 3 such words exist
  - must share no gloss with the target (after normalization)
  - must all have distinct option texts
- Eligible words: `isolatedItem`.

**E2 Spoken word → meaning**
- Stimulus: a word clip. No characters and no pinyin.
- Options: built as in E1. Additionally, no distractor may have the same `pinyinNumeric` as the target. Same syllables with a different tone are allowed, such as 买/卖.
- Eligible words: pair-eligible only.
- Plays:
  - The clip plays once automatically.
  - Probes allow one replay and no slow audio.
  - Practice allows unlimited replays and slow audio if a slow clip exists. Both are logged.

**E3a Pinyin dictation**
- Stimulus: a word clip.
- Input: one box per syllable, with the syllable count shown. Each box takes letters plus a tone choice: 1, 2, 3, 4 or neutral.
- Accepted spellings for ü: `v`, `ü` and `u:`. After j, q, x and y, `u` is accepted.
- Accepted tones:
  - the citation tones in `pinyinNumeric`
  - the forms in `pinyinAccepted`
  - surface tones that the validator generates automatically for third-tone sandhi (3 → 2 before a third tone) and for tone changes on 一 and 不
- Scoring:
  - Each syllable is scored for its spelling and its tone separately.
  - The item is correct only if every syllable's spelling and tone are correct.
- Eligible words: `isolatedItem`. Homophones are allowed, because only the sound is asked for.
- Practice feedback: the expected pinyin, which syllables and tones were right, and a replay.

**E3b Character dictation**
- Stimulus: a word clip.
- Input: pick the characters in order from 6 tiles [DEFAULT]: the target's characters plus distractor characters.
- Distractors, in priority order:
  1. characters from the word list with the same syllable but a different tone
  2. the same final with a different initial
  3. random characters from the list
- No tile may have the same syllable and tone as a target character.
- Scoring: the exact sequence.
- Eligible words: pair-eligible only.

E3a and E3b are logged as dictation. Neither counts as listening evidence, and neither affects pair outcomes (§5.3).

**E4 Written sentence → meaning**
- Stimulus: the sentence in Hanzi. In practice only, a "Show pinyin" button is available and logged as assistance.
- Options: the translations of every sentence in the family (3–4), plus Not sure.

**E5 Spoken sentence → meaning**
- Stimulus: a sentence clip. No text.
- Options: as in E4.
- Plays: as in E2. In practice, "Show text" (logged as assistance) and slow audio are also available.
- Voice:
  - Practice sentences use voice A or B, chosen by the seeded random generator.
  - Check sentences use voice C.
- Practice feedback:
  - the Hanzi, pinyin and translation
  - the stimulus tokens that are not shared by every sentence in the family, highlighted
  - the family's `note`

**The understanding reveal (E4 and E5, practice only)**
- Before answering, the learner can tap "Reveal" up to three times. Each tap adds one step:
  1. pinyin (for E5, the Hanzi too)
  2. each word's gloss
  3. the construction's `note`
- The deepest step reached is logged as `revealLevel` (0–3). Any reveal makes the answer assisted.
- The reveal is never available in probes.

**E6 Build the sentence (practice only)**
- Stimulus: the English translation of an eligible practice-bank sentence.
- Tiles:
  - the sentence's tokens without punctuation, shuffled
  - one distractor tile: a token that appears in a sibling sentence but not in this one, such as 不 instead of 没 or 今天 instead of 昨天. If there is none, no distractor is added.
- Scoring: correct when the order matches the sentence or one of its `acceptedOrders`, and the distractor isn't used.
- Eligible: practice-bank sentences that are eligible (§5.2), for a construction the learner has already answered at least one E4 or E5 item on.
- Feedback: the correct sentence, voice A's clip, and the construction's tokens highlighted.
- E6 never appears in probes and doesn't update scheduler cards.

## 5. Evidence

### 5.1 Event log

The log is an append-only IndexedDB store named `events`. Events are never edited. They are deleted only if the user resets everything.

```ts
interface AnswerEvent {
  type: 'answer';
  id: string;                    // UUID
  at: string;                    // ISO time
  schemaVersion: number;
  contentVersion: string;
  sessionId: string;
  sessionKind: 'placement' | 'practice' | 'check';
  exercise: 'E1' | 'E2' | 'E3a' | 'E3b' | 'E4' | 'E5' | 'E6';
  role: 'probe' | 'practice' | 'retry' | 'demo';
  wordId?: string;
  sentenceId?: string;
  familyId?: string;
  clipId?: string;
  pairId?: string;               // links the two probes of a matched pair
  options?: string[];
  chosen?: string;
  notSure: boolean;
  dictation?: {
    expected: string;
    given: string;
    perSyllable: { spellingOk: boolean; toneOk: boolean }[];
  };
  correct: boolean;
  assistance: { plays: number; slowPlays: number; pinyinShown: boolean; textShown: boolean; revealLevel: number };
  transfer: boolean;             // an immediate-transfer item (§7.3a)
  responseMs: number;            // from the end of the audio, or from display for written items
  focusAtTime: boolean;          // whether the word was a focus word when asked
}

interface ExposureEvent { type: 'exposure'; id: string; at: string; sessionId: string; wordId: string; clipId: string }
interface SessionEvent {
  type: 'session';
  id: string;
  at: string;
  sessionId: string;
  kind: 'placement' | 'practice' | 'check';
  action: 'start' | 'end' | 'abandon' | 'resume';
  policy: 'adaptive' | 'baseline';
}
interface SettingEvent { type: 'setting'; id: string; at: string; key: 'weeklyPlan'; value: number }
```

### 5.2 Derived state

Derived state is recomputed from the log. Caching is allowed.

**Per word:**
- `measured`: the word has at least one completed matched pair.
- `firstPair` and `latestPair`: the outcomes of its first and most recent matched pairs. `latestPairAt` is the date of the most recent one.
- `writtenKnown`: the latest unassisted first-attempt E1 answer (role `probe` or `practice`) is correct.
- `practiceDays[modality]`: the number of distinct local dates since `latestPairAt` with an unassisted, correct, role `practice` answer in that modality. Written means E1 and spoken means E2.

**Per check family:**
- `usedInCheck` becomes true once its stimulus has been shown in any check, including an abandoned one.

**Per construction and modality:**
- `constructionRecent[construction][modality]`: the unassisted first-attempt results of the last 6 [DEFAULT] practice answers on sentences containing the construction. Written means E4 and spoken means E5.
- Used only to select practice. Never shown as a result.

**Eligible sentence:** a sentence is eligible when every word in it with `isolatedItem: true` is `writtenKnown`. Only eligible sentences are used in E4, E5 and check sentence blocks. This makes check sentences measure the central question directly: spoken sentences made of words the learner recognizes in writing.

### 5.3 Evidence levels

| Level | Source | How the UI may present it |
| --- | --- | --- |
| Practice | role `practice` or `retry` | "Practiced". Never shown as a result. |
| Check result | role `probe` | Shown with its date and denominator. |
| Controlled improvement | none in this version | Not shown. |

- Retries never change derived state or the scheduler.
- Dictation never changes pair outcomes.

## 6. Scheduler

- Uses `ts-fsrs` (MIT licence) with default parameters and `requestRetention` 0.9 [DEFAULT]. No parameter optimization in this version.
- Each word has one card per modality: a written card for `isolatedItem` words and a spoken card for pair-eligible words. Cards are created when the word's first probe is answered.
- **What updates cards:** only the first answer to a card in a session, and never a retry.
  - E1 updates the written card and E2 updates the spoken card.
  - E0, E3, E4, E5 and E6 don't update cards.
- **Ratings:**
  - correct and unassisted: Good
  - correct with assistance: Hard
  - incorrect or Not sure: Again
- Probe answers update cards after their probe set ends.
- **Never shown or used for progress:**
  - FSRS state is never used for "known", progress wording or My Chinese numbers.
  - The UI never shows due or overdue counts.

## 7. Practice session policy

`buildPracticeSession(derivedState, content, config, seed)` is a pure function. The same inputs always produce the same session.

### 7.1 Size and time

- 36 scored items [DEFAULT], about 8–10 minutes, plus E0 cards, retries and the session review.
- The time estimate on Today is the number of scored items × the learner's median response time over their last 100 answers, plus 5 seconds per E0 card, rounded to whole minutes. Before any data exists, 12 seconds per item is used [DEFAULT].

### 7.2 Focus words

**How words are picked:** up to 5 focus words [DEFAULT], in this priority order:
1. `latestPair` is `writtenOnly`. The weak modality is spoken.
2. `latestPair` is `neither`. Both modalities are weak.
3. `latestPair` is `spokenOnly`. The weak modality is written.

Within each group, the most recent `latestPairAt` comes first, then the lower `frequencyRank`.

**When a word leaves focus:** when every weak modality has `practiceDays` of 2 or more [DEFAULT]. It then gets ordinary scheduled review until a probe measures it again.

**What doesn't create focus:**
- Only probes create focus words.
- A miss in practice does not create focus. This keeps a single noisy answer from setting the agenda.

### 7.3 Building the item list

**1. First look**
- While unmeasured words exist, the session starts with a first-look probe block of up to 6 unmeasured words [DEFAULT], following §8.2 and §8.4.
- Probe items count toward the 36.

**2. Focus words**
- `writtenOnly`:
  - E0, if the word has no exposure event in the last 7 days
  - E2
  - one dictation: E3a and E3b alternate by session number, using E3a when E3b isn't eligible
  - one E5 with an eligible practice sentence containing the word, if one exists
- `neither`: E0, then E1, then E2.
- `spokenOnly`: E1, then one E4 with an eligible practice sentence containing the word, if one exists.

**3. Due cards**
- Due FSRS cards for other words, most overdue first, up to 10 [DEFAULT].

**4. Sentences**
- Fill up to 36 with eligible practice sentences.
- Use E5 and E4 in a 2:1 ratio.
- Prefer sentences containing words that were focus words in the last 14 days, then the sentences shown least recently.

**5. When there's too little**
- If fewer than 12 scored items can be built, the session is shorter.
- If none can be built, Today shows: "You've practiced everything available for now." It offers a check if one is eligible.

### 7.3a Session shape, construction focus and immediate transfer

**Shape.** Items are arranged in this order:
1. **Warm-up:** the first 3 items are the easiest available (§7.4).
2. **Challenge:** 1–2 sentence items (E4 or E5), with the reveal available.
3. **Targeted training:** focus words and the focus construction.
4. **Application:** E6 items and transfer items, placed in the last third of the session.
5. **Closure:** the session review (§7.3b).

**Construction focus:**
- A construction becomes the focus when both of these hold [DEFAULT]:
  - its spoken results in `constructionRecent` have at least 3 answers, with at least 2 incorrect
  - its written results have at least 3 answers, with at least 2 correct
- There is at most one focus construction per session.
- It adds 2 E5 items with that construction, using eligible practice sentences, then one E6.

**Immediate transfer:**
- A transfer item is triggered by:
  - an E4 or E5 answered incorrectly or with a reveal
  - any E6
- Within the next 2–4 items, Pīn asks one E4 or E5 with the same construction. It uses an eligible practice sentence this learner has never seen in any exercise.
- It is logged with `transfer: true`.
- If no unseen sentence exists, no transfer item is added. Check-bank sentences are never used.

### 7.3b Session review

After the last scored item:
- **What is shown:**
  - Up to 3 [DEFAULT] items from this session that were answered incorrectly on the first attempt.
  - Priority: E5, then E4, then E2, then the rest.
- **What each one shows:**
  - the audio replay
  - the Hanzi, pinyin and translation
  - the tokens that changed the meaning, highlighted
- **Not scored:** the review creates no answer events.
- **Then one line about the next session,** using only these templates:
  - "Next time: words you recognized in writing but missed by ear."
  - "Next time: spoken sentences with {construction label}."
  - "Next time: words that are due for review."
  - "Next time: new words."
- The template is chosen from the next session's first focus item.

### 7.4 Order

- The first 3 items are the easiest available: an E1 or E2 due card for a word whose `latestPair` is `both`. Otherwise, any E1.
- Two consecutive items never share a word or a family.
- A focus word's items are at least 2 items apart.
- E0 comes directly before that word's first scored item.

### 7.5 Retries

- An incorrect practice answer is asked once more, 3–5 items later, with role `retry`.
- Retries don't count toward the 36.
- Retries don't affect derived state or the scheduler.

### 7.6 Difficulty guard

- If 3 of the last 4 scored first answers are incorrect:
  - the next item is the easiest available (as in §7.4)
  - the current focus word's remaining E4 and E5 items are dropped
- When the guard triggers a second time in a session, the session ends after the next item, with the normal ending screen.

### 7.7 Practice feedback

- Correct: "Right."
- Incorrect: "Here it is:" followed by the answer.
- Incorrect answers use a neutral color [DEFAULT]. No error sounds and no red crosses.

### 7.8 Explore tab: focus sessions

The Explore tab lists the focus areas available in V0. Choosing one builds a normal session (§7.1–§7.7) with a filter on item types. A focus session follows the same evidence rules as any other session, and the tab is never required.

| Focus | Items allowed |
| --- | --- |
| Vocabulary | E0, E1, E2 (focus words and due cards) |
| Listening | E0, E2, E3a, E3b, E5 |
| Sentence Lab | E4, E5, E6 |

- The first-look block (§7.3, step 1) still runs first in any focus session.
- If a filter leaves fewer than 6 scored items, the area shows "Not enough material for this focus yet."
- Comprehension, the vision's fourth focus area, isn't part of V0.

### 7.9 Baseline policy

- `buildBaselineSession(...)` is a simpler policy, kept so that the adaptive one can later be compared against it.
- **Same as adaptive:** first looks, probes, checks, the evidence rules and the exercise mix. The mix is due cards for E1 and E2; E5 and E4 in a 2:1 ratio; and one E6 per 12 items.
- **Not used:** focus words, construction focus and transfer items.
- **How items are chosen:** due cards, most overdue first, then eligible practice sentences at random.
- **Which policy runs:**
  - `config.policy` chooses it. The default is `adaptive`.
  - With `config.evaluationMode` on (off by default [DEFAULT]), each learner is assigned one policy at random on first run.
  - Every session event records the policy used.

## 8. Probes: placement, first looks and checks

### 8.0 Sample challenge (first run, before placement)

- **Purpose:** show what Pīn does before asking anything of the learner.
- **Content:** one sentence from `content/demo.json`. It is an E5 item with the reveal and the normal practice feedback. Demo sentences belong to no bank [NATIVE].
- **Logging:** answers are logged with role `demo`. Derived state and the scheduler ignore them.
- **Placement:** words that appear in the demo sentence are left out of placement.

### 8.1 Placement (first run, required)

- **Intro copy:** "First, a quick look at what you already know. About 3 minutes. You'll see the answers at the end."
- **Words:** 20 pair-eligible words [DEFAULT]. Split the pair-eligible words into 4 frequency quartiles and pick 5 at random from each.
- **Procedure:** §8.4.

**Suitability rules [DEFAULT]:**
- **Fewer than 8 of 20 correct in writing:**
  - Copy: "Many of these words are new to you. Pīn's current content assumes you've finished an introductory course. You can continue, and Pīn will teach these words first, or stop here."
  - Buttons: Continue, Stop.
- **18 or more of 20 `both`:**
  - Copy: "You already recognize most of these words in writing and by ear. Pīn's current content may be too easy for you."
  - Button: Continue anyway.
- **Otherwise:** show the comparison (§9, U-1).

After placement, the first practice session starts. The weekly plan question (B-2) comes at the end of that session.

### 8.2 First look

- A word's first scored appearance is always a probe.
- A pair-eligible word gets a matched pair.
- A word that is `isolatedItem` but not pair-eligible gets only an E1 probe.
- Other exercises for a word never appear before its first probe is complete.

### 8.3 Periodic check

**When it's offered:** all of these must hold [DEFAULT]:
- at least 6 days since the last check or placement
- at least 3 completed practice sessions since then
- at least 6 measured words available for the word block

Today then offers the check as the main activity ("Check-in: about 4 minutes. Answers come at the end."), with a secondary "Not today" that starts practice. Declining has no consequence. The check is offered again the next day.

**Content:**
1. **Word block:** up to 16 words [DEFAULT].
   - First, words that were focus words since their last pair (at most 10, most practice answers first).
   - Then measured words with the oldest `latestPairAt`, including `both` words.
2. **Sentence block:** up to 5 E5 items [DEFAULT].
   - Taken from check families with `usedInCheck` false whose stimulus is an eligible sentence.
   - Uses voice C.
   - Family order comes from the seeded random generator.

**When no check family is available,** the sentence block is skipped and My Chinese shows one of these:
- "All 40 check sentences have been used."
- "No check sentences use only words you recognize in writing yet."

### 8.4 Matched-pair procedure

- **Probes:** each word in the set gets one E1 probe and one E2 probe.
- **Counterbalancing:** randomly split the set into two halves. One half is asked written first, the other spoken first. The halves differ in size by at most 1.
- **Separation:** when the set has 5 or more words, at least 4 other items come between a word's two probes [DEFAULT]. With fewer words, maximize the separation.
- **Probe audio:**
  - E2 probes use voice C's natural clip. Voice C is never used in practice, so probe audio is always a voice the learner hasn't practiced with.
  - Word items in practice use voice A or B, chosen by the seeded random generator. E0 always uses voice A.
- **Same options:** a word's E1 and E2 probes use the same 4 glosses, shuffled independently. Then no single option stands out as repeated.
- **No feedback:** nothing is shown until the whole set is answered, not even right or wrong.
- **Result screen after the set:**
  - every word with its Hanzi, pinyin and gloss
  - a mark for "In writing" and one for "By ear"
  - a play button using voice A's clip

**Interruptions:**
- Within 24 hours, the set resumes at the same item.
- After 24 hours:
  - The set closes. Pairs with both answers count.
  - A single answer stays in the log but produces no pair outcome.
  - Check families that were shown stay marked as used.

## 9. My Chinese screen

Cards, in this order:

**U-1 In writing and by ear.** Uses each measured word's `latestPair`.
- Counts per group: "Recognized both ways", "In writing only", "By ear only", "Not yet". Tapping a group lists its words with audio.
- Fractions: "In writing: a of N · By ear: b of N".
- "Based on N words, measured between [date] and [date]."

**U-2 Since the first measurement.**
- Shown only when at least 10 words have two pairs at least 7 days apart [DEFAULT].
- Example copy: "Of the 8 words you missed by ear the first time, 5 were recognized by ear at the latest check."
- This caveat always appears directly below it: "Some of this change would happen by chance or from other study. Pīn can't yet say how much of it is due to practice here."

**U-3 Spoken sentences you hadn't heard before.**
- "x of n understood" for each check, plus the running total.

**U-4 Practice days.**
- The last 8 weeks, showing days practiced against the weekly plan.
- No streak counts.

**Rules for numbers:**
- Every number has a visible denominator.
- Percentages appear only when n ≥ 20 [DEFAULT]. Otherwise only fractions are shown.
- No bars or gauges for skill levels.
- No red for weak areas.

## 10. Today screen

**One primary button.** It shows the first of these that applies:
1. Resume, for a session interrupted less than 24 hours ago
2. Placement, on first run
3. Check, if one is eligible and hasn't been declined today
4. Practice. The button reads "Start training".

**Also shown:**
- the estimated minutes
- "a of b days this week", where b is the weekly plan
- the U-1 summary line, once words have been measured

**After a session:**
- "Done for today."
- A secondary text button, "Practice more", starts another session under the same rules [OWNER, O-8]. There's no extra reward.

**After 7 or more days away:**
- Heading: "Welcome back."
- The first session is capped at 12 scored items [DEFAULT].
- It starts with 4 items from `both` words.

## 11. Behavior rules and copy

- **B-1** Today recommends one activity at a time. There is no menu of choices on Today.
- **B-2** Weekly plan. Asked once, at the end of the first practice session: "How many days a week do you want to practice?"
  - Options: 3, 4, 5, 6 or 7, with 5 preselected [DEFAULT].
  - It can be skipped with "Not now". Without a plan, Today shows "a days this week", and B-3 never appears.
  - Changeable in Settings.
  - A week runs Monday to Sunday in local time [OWNER, O-5].
- **B-3** On the first Today visit of a new week, show once: "You practiced on b days last week." Show it only if the plan was met. Show nothing otherwise.
- **B-4** No notifications in this version.
- **B-5** An interrupted session resumes at the exact item. Answered items are not asked again.
- **B-8** **Finish now** is always visible during practice.
  - It ends the session after the current item, runs the session review (§7.3b) on the items answered, and counts as a completed session.
  - In probe sets (placement, first looks and checks), the same button pauses instead, following the interruption rules in §8.4.
- **B-6** Copy:

| Moment | Use | Never |
| --- | --- | --- |
| Incorrect answer | "Here it is:" | "Wrong", "Failed", "Oops" |
| Check intro | "Check-in: about 4 minutes. Answers come at the end." | "Test", "Exam" |
| Missed by ear | "You recognized this in writing. By ear, it was missed this time." | "Your listening is poor" |
| Back after a break | "Welcome back." | Streak loss, overdue counts |
| My Chinese | "Recognized by ear at the latest check" | "Mastered", "Learned", "Fluent" |

- **B-7** Forbidden whole words in any UI string, case-insensitive: mastered, mastery, fluent, fluency, proficiency, proficient, streak, overdue, failed, fail, wrong, lost, level, score, XP, badge, test, exam.

## 12. Storage, offline use and data safety

- **Storage:** IndexedDB, via `idb`. Stores: `events`, `sessionState`, `settings`, `cache`.
- **Persistence:** on first run, call `navigator.storage.persist()`. If it isn't granted, Settings shows: "Your browser may clear Pīn's data. Export a backup, or install Pīn to your home screen."
- **Export:** downloads a JSON file: `{ format: "pin-backup", schemaVersion, exportedAt, events, settings }`.
- **Import:** validate the file, merge events by ID, then recompute derived state.
- **Migrations:** `schemaVersion` is an integer. There is one migration function per step, with test fixtures for every version.
- **Offline:** the service worker precaches the app shell, the content JSON and all audio. Audio is about 10 MB (520 clips × about 2.5 s × 64 kbps; an estimate).
- **Content updates:** events keep their `contentVersion`. Derived state ignores retired IDs.

## 13. Technical defaults [DEFAULT]

- TypeScript (strict), Vite, React, `idb`, `ts-fsrs`, `vite-plugin-pwa`, Vitest, Playwright.
- **Randomness:**
  - The per-learner seed is created on first run and stored.
  - The session seed is a hash of the learner seed and the session number.
  - All randomness uses it.
- **Code structure:**
  - Policy is written as pure functions: `derive(events, content)`, `buildPracticeSession(...)`, `buildProbeSet(...)`, `buildCheck(...)`.
  - UI components contain no policy logic.
- **Unreviewed and placeholder audio:**
  - Dev builds may use generated clips that haven't been reviewed, with a visible "UNREVIEWED AUDIO" banner.
  - Before any generated audio exists, dev builds may use the browser's speech synthesis, with a "PLACEHOLDER AUDIO" banner.
  - Release builds allow neither.

## 14. Simulated learners and acceptance tests

### 14.1 Simulated learners (test code only)

| ID | Behavior |
| --- | --- |
| SIM-guess | Picks uniformly among the options other than Not sure. Dictation answers are random. |
| SIM-flat | Fixed chance of a correct answer per word: written 0.8, spoken 0.5. Never changes. |
| SIM-noisy | 0.5 chance of a correct answer for everything. |
| SIM-asym | Written 0.95, spoken 0.3. Never changes. |
| SIM-learn | Starts like SIM-asym. Spoken accuracy rises by 0.1 for each practice day with an E2 for that word, up to 0.95. |

Each simulation runs 12 weeks, practicing 5 days a week and accepting every eligible check.

### 14.2 Acceptance tests

- **T-1 Leakage:**
  - Check-family sentences never appear in practice.
  - Practice families never appear in checks.
  - No check family is shown in two checks.
- **T-2 Retries:** removing every retry event from the log leaves derived state and FSRS cards unchanged.
- **T-3 Feedback:** in any probe set, no correctness and no practice item for a word appears before both of its probes are answered and the set has ended.
- **T-4 Matched pairs:** counterbalancing and separation follow §8.4.
- **T-5 Options:** a word's E1 and E2 probes use the same 4 glosses.
- **T-6 Homophones:**
  - No E2 or E3b item for a word that isn't pair-eligible.
  - No E2 distractor with the target's `pinyinNumeric`.
  - No E3b tile with the same syllable and tone as a target character.
- **T-7 First look:** every `isolatedItem` word's first answer event is a probe.
- **T-8 Determinism:** the same log, content and seed give an identical session plan.
- **T-9 Guard:**
  - In SIM-guess runs, every session where the guard triggered twice ends early.
  - No session exceeds 36 scored items plus retries.
- **T-10 Focus:** in SIM-asym runs after placement, at least 80% of focus slots go to `writtenOnly` words while any exist.
- **T-11 Leaving focus:**
  - A word leaves focus after unassisted correct practice in its weak modality on 2 different days.
  - It returns to focus only through a probe.
- **T-12 Numbers:**
  - No percentage is shown with n < 20.
  - Every number on My Chinese has a denominator.
- **T-13 Caveat:** U-2 never appears without its caveat, for every simulated learner type.
- **T-14 Copy:** no forbidden word from B-7 appears in the built UI strings.
- **T-15 Checks:**
  - Check eligibility follows §8.3.
  - Declining a check never blocks practice.
- **T-16 Running out:** once all check families are used, checks have no sentence block and My Chinese shows the matching text.
- **T-17 Resume:** closing the page mid-session and reopening it resumes the same item, with no duplicate events.
- **T-18 Backup:** export, then wipe, then import reproduces the derived state exactly.
- **T-19 Offline:** after the first load, with the network off, a full practice session plays every clip.
- **T-20 Validator:** every V rule has a test fixture that fails it.
- **T-21 Dictation:**
  - Sandhi forms are accepted. For 不是, both bu2 shi4 and bu4 shi4. For 你好, both ni2 hao3 and ni3 hao3.
  - ü input variants are accepted.
- **T-22 Placement:** the suitability messages switch exactly at the threshold boundaries: 7 and 8 written, 17 and 18 `both`.
- **T-23 API key:** the built app contains no API key and makes no requests to a speech-generation API.
- **T-24 Voices:**
  - Practice items never play a voice C clip.
  - E2 and E5 probes never play a voice A or B clip.
- **T-25 Building sentences:**
  - E6 accepts every entry in `acceptedOrders`. For example, 昨天我没去学校 is accepted for 我昨天没去学校.
  - E6 rejects any answer that uses the distractor tile.
- **T-26 Reveal:**
  - Any answer with `revealLevel` above 0 is assisted.
  - Assisted answers never set pair outcomes, never set `writtenKnown`, and never get a Good rating.
- **T-27 Transfer:**
  - Transfer items always use a sentence the learner has never seen.
  - They never use a check-bank sentence.
- **T-28 Session review:**
  - It shows at most 3 items, all first-attempt misses from the same session.
  - It creates no answer events.
- **T-29 Baseline:**
  - Both policies produce valid sessions for every simulated learner type.
  - Every session event records its policy.
- **T-30 Demo:**
  - Answers with role `demo` never change derived state or scheduler cards.
  - Demo words never appear in placement.
- **T-31 Finish now:**
  - In practice, it ends the session after the current item, shows the review and counts the session as completed.
  - In a probe set, it pauses, and the set resumes under §8.4.

## 15. Open decisions [OWNER]

- **O-1** The 80 words and the target level.
- **O-2** Resolved by the vision: three voices. A and B are for practice, C for probes.
- **O-3** Placement length: 20 words.
- **O-4** Check timing: at least 6 days and 3 practice sessions apart.
- **O-5** Which day the week starts.
- **O-6** The native reviewer: how to find them, and pay. They review the text and listen to every clip.
- **O-7** The name spelling (Pīn) and its link to 拼, once a native speaker has reviewed them.
- **O-8** Whether "Practice more" exists.
- **O-9** Resolved by the vision: imported words come in V2, with a server that generates audio on demand. That audio is used in practice only until reviewed, and never in checks.
- **O-10** The ElevenLabs model and the three voices, chosen by the test in §3.6, and the paid plan used for generation.

## 16. Build gates

- **G1 Content foundation**
  - Work: the types (§3.2), the validator, the review export and import, and draft content.
  - Done when: T-20 passes and O-1 is decided.
- **G2 Audio**
  - Work: the model test (§3.6, O-10), then generation, screening and native review of the clips in §3.3.
  - Done when: V9, V13, V14 and V18 pass.
- **G3 Mechanism**
  - Work: §4–§8 as pure functions, plus the simulated learners.
  - Done when: T-1 to T-11, T-15, T-16, T-21, T-22 and T-24 to T-31 pass.
  - This gate can start before G2, using placeholder or unreviewed audio.
- **G4 Product**
  - Work: §9–§12.
  - Done when: T-12 to T-14, T-17 to T-19 and T-23 pass.
- **G5 Release candidate**
  - Done when: every T test passes with approved content only, and no draft, unreviewed or placeholder banner is shown.
