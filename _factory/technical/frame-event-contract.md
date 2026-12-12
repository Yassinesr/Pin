# Pīn redesign: frame-to-event contract (draft 2)

Draft 2 (2026-12-11): owner accepted decisions 1, 2 and 8 as recommended. Decision 6 is answered by the learning audit (`learning-audit.md`): show answers after a completed check.

Scope: the 28 frames in Figma file `iTsYUPgaVwpzwuyvzEnD4J` (page "Daily Training").
Source of truth for behaviour: `apps/web/main.ts` (click handler) and `packages/learning-engine/session.ts`, `index.ts`, `scheduler.ts`, `preferences.ts`.

**Rule: a control with no row here is not built.** A row marked **DECIDE** is blocked until the owner picks an option.

Column key:
- **Event**: what is appended to `run.events` (append-only, never edited).
- **Evidence**: whether it can appear in `eligibleObservations` (feeds My Chinese and adaptive choice).
- **FSRS**: rating passed to the scheduler (`retrievalRating`).
- **Test**: an existing test, or `NEW:` for one to add.

---

## 0. Definitions (from code, unless marked DECIDE)

| Term | Definition | Source |
|---|---|---|
| On your own | `outcome==='correct' && hintLevel===0` | `journeys.ts:144 unaided` |
| With help | `outcome==='correct' && hintLevel>0` | derived |
| Counts as evidence | practice event: always (except skipped or technical failure, and not first attempt). Check event: only if the whole check completed validly. Engine first-look event: only if the first look completed with written (and audio when pair-eligible) | `session.ts:37 eligibleObservations` |
| FSRS rating | practice + first attempt + zero hints only. Correct → Good. Incorrect **or Not sure** → Again. Anything else → no rating | `index.ts:21` |
| Week | Monday 00:00 to Monday 00:00, **device local time** | `preferences.ts:10 weekly` |
| Practice day | a date in `completedPracticeDates`. Added on `finish` only if ≥1 practice answer was not skipped | `session.ts:173` |
| Situation | **DECIDED.** Distinct `item.context.scene` among a target's *eligible practice* events. Items with no `context` do not count. Copy says "seen in N situations", never "can use" | `content.ts ContextMeta` |
| Hint | sentence-level only in practice. `reveal` throws outside the practice stage, so checks cannot show hints | `session.ts:139` |

**Owner-rule conflict, DECIDED (a):** "Not sure is neutral" holds visually (grey, not red). For scheduling it is rated **Again**, which is the same as wrong. Options:
- (a) keep it, and document "neutral in display, not in scheduling";
- (b) give no rating, so the item is not rescheduled.

Decided: (a). An honest "I don't know" brings the item back sooner. Not sure stays visually neutral (grey). Document in `_factory/learning/fsrs-acceptance.md` when implemented.

---

## 1. Today (frames 11:2 first run, 11:25 check-in ready, 11:56 paused, 14:136 dark)

| Control | Action | Engine call | Event | Evidence | FSRS | Test |
|---|---|---|---|---|---|---|
| Start (primary), first run | `start` | none. Opens the sample (`sampleOpen`) when `!sampleSeen` | none | no | no | `ui_smoke.py` |
| Start (primary), later | `start` | `start(...)` → stage `first_look` or `practice` | none | no | no | `session.test.mjs` |
| Resume (paused) | `resume` | none (UI flag) | none | no | no | NEW: ui resume keeps cursor |
| Begin check-in (secondary) | `begin-check` | `startCheck(...)` | none | no | no | `assessment_behavior.test.mjs` |
| Not now (text) | `decline-check` | `deferCheck` | none. Sets `checkDeferredOn` | no | no | `assessment_behavior.test.mjs` |
| "Start a different practice" (11:56) | **not in code** | **DECIDE**: remove from the frame (recommended), or route through `abandon` with confirm | — | — | — | — |
| Weekly count "N days this week" | read only | `weekly(s,now)` | — | — | — | `policy.test.mjs` |

Copy fix: "6 short questions" must equal `run.plan.length` at render time. Never hardcode it. If the sample comes first, it is not counted (it is not part of the run). NEW: test that the count text equals the plan length.

## 2. Sample ("First look · not scored", 17:202)

**Naming clash.** The Figma "First look" is the app's *sample* (UI-only state, `sampleSeen`). The engine's `first_look` stage is a different thing: a placement probe whose answers **can** count as evidence. Rename the Figma frame to **"Try one · not saved"** so the two are never confused.

| Control | Action | Engine call | Event | Evidence | FSRS | Test |
|---|---|---|---|---|---|---|
| Option A–D | (select) | local `sampleChoice` | none | no | no | `ui_smoke.py` |
| Not sure | (select) | local | none | no | no | — |
| Confirm | `sample-confirm` | none | none | no | no | — |
| Show hint | `sample-reveal` | none. Hint level is at most 3 | none | no | no | NEW: sample hints are sentence-level |
| Continue | `sample-next` | sets `sampleSeen`, then proposes a run | none | no | no | — |
| Skip sample | `sample-skip` | same as above | none | no | no | — |

Fix required: 4 options plus Not sure (the frame has 3; the code renders `q.options` plus Not sure, so the content supplies the 4th).

## 3. Question (11:87 before, 11:125 chosen, 11:164 hint open, 14:205 dark)

| Control | Action | Engine call | Event | Evidence | FSRS | Test |
|---|---|---|---|---|---|---|
| Option / Not sure | (select) | `draft(s, i \| 'not_sure')` | none (draft only) | no | no | `session.test.mjs` |
| Confirm (disabled until selected) | `confirm` | `confirm(...)` | **1 event**, `hintLevel=run.hint` | practice: yes | see §0 | `session.test.mjs`, `fsrs.test.mjs` |
| Show sentence hint | `reveal` | `reveal` → `run.hint++` | none (raises `hintLevel` on the next event) | — | turns off FSRS for this item | `ui_assessment.py` |
| Pause | `pause` | none. Returns to Today, run kept | none | no | no | NEW |
| Finish now (practice) | `finish` | `finish` → stage `review`, `early=true` | none | already-saved answers keep their status | — | `session.test.mjs` |

**No undo after Confirm** (event IDs are append-only; `append` throws on collision). Mitigation: select-then-confirm. Copy must not promise a change of answer.

## 4. Feedback (12:46 correct, 12:84 not this time, 12:124 not sure, 14:167 dark)

| Control | Action | Engine call | Event | Evidence | FSRS | Test |
|---|---|---|---|---|---|---|
| Continue | `next` | `next` → advance / adapt | none | — | — | `session.test.mjs` |
| Finish now | `finish` | `finish` | none | — | — | — |
| "✓ Correct, with 1 hint" | read only | `event.hintLevel` | — | counts as "with help" | no rating | NEW: label matches `hintLevel` |
| "Noted next to this word in My Chinese" | **DECIDE**: name the word (`targetId` → hanzi), e.g. "Noted next to 先 in My Chinese" | — | — | — | — | NEW |

## 5. Listening (12:201) and build sentence (12:240)

| Control | Action | Engine call | Event | Evidence | FSRS | Test |
|---|---|---|---|---|---|---|
| Play / Replay | `play` | `playbackComplete` (sets `heard`, `replays++`) | none (`replayCount` is stored on the next event) | — | — | `ui_assessment.py` |
| Confirm (audio) | `confirm` | throws unless `heard` | 1 event | yes | see §0 | — |
| Can't listen now | `skip` | `confirm(...,'skipped')` | 1 event, outcome `skipped` | **no** | no | `session.test.mjs` |
| Audio file missing offline | — | must call `confirm(...,'technical_failure')`, never `skipped` | 1 event | no | no | NEW: offline audio → technical_failure |
| Place / remove tile | `tile-add-i` / `tile-remove-i` | `draftTiles` | **none** | no | no | `ui_practical_expansion.py` |
| Not sure (tiles) | `tile-unsure` | `draft('not_sure')` | none | no | no | — |
| Confirm (tiles) | `confirm` | `confirm` | 1 event | yes | see §0 | — |

In a **check** or engine first look, a skipped or failed item ends the probe early with `checkComplete=false`. None of its answers count. The screen must say so: "This check-in will end here. Nothing is marked against you."

## 6. Practice review (13:109)

| Control | Action | Engine call | Event | Evidence | FSRS | Test |
|---|---|---|---|---|---|---|
| Done (primary) | `close` | `closeReview` → run moves to history | none | — | — | `session.test.mjs` |
| Days-per-week chips | `weekly-save` | `changePreferences({weeklyPlan})` | none | no | no | `policy.test.mjs` |
| Not now (weekly) | `weekly-skip` | `changePreferences({asked:true})` | none | no | no | — |
| "Try writing" | `reconstruct-start-*` | reconstruct state (separate history) | reconstruct event | **never** in `eligibleObservations` | no | `reconstruct.test.mjs` |
| "You practised 先, in N situations" | read only | §0 Situation | — | — | — | NEW: N = distinct scenes, never more than the events |

**Fixes:**
- One primary (Done). Weekly chips: **no chip preselected, none amber until tapped**; "5 (suggested)" becomes plain text below the chips.
- "Try writing" becomes a text link, or moves to My Chinese.
- Show the weekly question only when `!prefs.asked` (it already is).

## 7. Check-in (13:135 question, 13:166 done)

| Control | Action | Engine call | Event | Evidence | FSRS | Test |
|---|---|---|---|---|---|---|
| Option / Not sure / Confirm | as §3 | `confirm` (stage `check`) | 1 event | **only if the whole check completes** | **never** (mode ≠ practice) | `assessment_behavior.test.mjs` |
| Show hint | — | **must not render**; `reveal` throws in a check | — | — | — | NEW: no hint control in check DOM |
| Feedback after each item | — | **must not render** | — | — | — | NEW |
| Finish now (check) | `finish` | engine no-op; UI returns to Today, run kept | none | not yet | — | `ui_assessment.py` |
| End check-in (Today, while paused) | `abandon` | `abandonProbe` + `deferCheck`, with confirm dialog | none. Run moves to history with `checkComplete=false` | **no** | no | `assessment_behavior.test.mjs` |

**Pause and Finish now in a check are the same action in code.** Show only one control, labelled **"Pause"**. Keep "Finish now" for practice, where it really ends the session. This is a change to the Figma frame 13:135 (it currently says "Finish now").

**Resume across a content release:** the slot pins `itemId@itemVersion`. If that version is missing, `item()` throws "Pinned item unavailable". **DECIDE**: catch it and end the check neutrally (recommended), the same as a technical failure.

**After the check (13:166):** show counts only (answered, Not sure, skipped). No right or wrong per item, no score. **DECIDED by audit**: after a *completed* check, show each item with the right answer and a one-line reason (delayed feedback). Never during the check, and never after an ended or incomplete check (nothing scored). See audit finding 3.

## 8. Trace (13:182), Compare (13:204), My Chinese (13:227)

| Control | Data | Rule | Test |
|---|---|---|---|
| "2 on your own, 1 with help" | `eligibleObservations` filtered by target. "On your own" and "with help" as in §0 | counts **eligible events**, never exposures | `evidence_projection.test.mjs` |
| Writing practice line | reconstruct history | separate row labelled "Writing practice". Never added to the counts above | NEW |
| Trace / Compare items | read only | no event | — |

## 9. Explore (13:268) and Settings (13:303)

| Control | Action | Engine call | Event | Test |
|---|---|---|---|---|
| Session length "Let Pīn decide" | `study-time-save` | `changePreferences({studyMinutes:null})`. Copy: "based on how your recent answers went" | none | `policy.test.mjs` |
| Dark theme | `theme` | `changePreferences({theme})` | none | `ui_semantics.py` |
| Save a backup | `export` | `exportBackup` → `pin-local-backup.json` | none | `ui_smoke.py` |
| Restore a backup | **no UI yet** | `importBackup` already exists in `local-storage/backup.ts` (validates the snapshot). Needs a file picker plus a confirm dialog ("This replaces the progress on this phone") | none. Replaces the snapshot | NEW |
| Delete my progress on this phone | `clear` | confirm → `initial(r)` | none. Wipes history | `ui_smoke.py` |
| "Immersion not available" | — | hide it (Outsider) | — | — |
| Explore cards | — | **DECIDE** per card. No row means not built | — | — |

---

### Additional states in the integrated build

| Frames | Action and stored result | Verification |
|---|---|---|
| Not sure selected (25:161, 27:179) | Selecting saves a draft. A hint clears the choice for a supported attempt. Show the answer commits neutral uncertainty once. Only eligible first attempts without hints can be scheduled. | study_support.test.mjs, ui_identity.py |
| Choose the Chinese (26:184, 27:223) | The same draft and confirmation controls use the current option order. Only confirmation records a response. This measures recognition of a fitting reply. | study_support.test.mjs, ui_adaptive_completion.py |
| Plan open (34:217) | Opening the plan has no storage effect. Save writes the weekly frequency and optional cue to preferences. Skip dismisses the invitation. Neither creates learning evidence or changes retrieval scheduling. | ui_adaptive_completion.py, study_support.test.mjs |

## 10. Cross-cutting checks (each becomes a test)

1. Exactly one amber primary per screen. NEW: DOM assertion that it is the only `.primary` among visible controls.
2. Finish now (practice) or Pause (check) is reachable on every run screen. NEW.
3. No hint or feedback element exists while `stage==='check'`. NEW.
4. Not sure is never styled `good` or `bad` before Confirm. NEW.
5. Every displayed number traces to `eligibleObservations`, `weekly()` or `run.plan`. NEW: a fixture with zero events shows no counts.
6. Item and run caps: at most 24 scored items. Existing `CAP`.
7. Chinese text: `lang="zh-Hans"` on every hanzi node, with pinyin in `lang="zh-Latn-pinyin"`. NEW `ui_semantics.py` check.
8. Offline: service worker caches the CJK font subset used by the release, and audio is fetched or failure is detected before Confirm. NEW.
9. Layout: no overflow at 320/390/768/1440 in both themes, with real release strings (the longest stimulus and option). Existing `UI_COLOR_CONTRAST.json` plus a NEW real-content run.

## 11. Open decisions (owner)

1. ~~Not sure scheduling~~ **Decided: (a) rated Again.**
2. ~~Situation~~ **Decided: distinct `context.scene` among eligible practice events.**
3. "Start a different practice": remove (recommended).
4. Check control label: "Pause" only (recommended).
5. Pinned item missing on resume: end neutrally (recommended).
6. ~~After the check~~ **Decided: per-item review with answers after a completed check.**
7. Restore a backup: wire the UI to the existing `importBackup` (recommended).
8. ~~Learner-test pass condition~~ **Decided:** 3 of 5 learners, the next day, choose the correct 先 sentence **without a hint** in a new situation, and say in their own words what it means.
