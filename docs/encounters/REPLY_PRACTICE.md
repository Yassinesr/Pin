# Reply practice in Pīn

**22 December 2026 · [Implementation](https://github.com/Yassinesr/Pin/commit/af9f456f2c8da5498b27432ae130ea9cfa7cc673) · [Walkthrough](CONTEXT.md)**

A taxi driver asks 赶时间吗？ Try saying or typing 我还有时间。 before seeing the example. If the closing question about where to get out feels difficult, choose **Review tomorrow**. Tomorrow a driver can ask 您想在哪个入口下？ The learner has another chance to retrieve 北门，谢谢。 before seeing it.

| First attempt | Later practice | Comparison |
| --- | --- | --- |
| ![Typing a reply with optional recording](390-try.png) | ![Reworded taxi question with the answer hidden](390-revisit.png) | ![Wording comparison and a device voice option](390-reveal.png) |

## What gets saved

| Learner action | Result |
| --- | --- |
| Type a reply | Temporary text survives help and comparison. Pause, leave, reload or move on to discard it. To keep it, open the personal editor and explicitly save. A previously saved line has priority in the editor. |
| Record a reply | Speaking mode only. Start by tapping Record. Replay, replace or delete a clip of up to 20 seconds. The clip lives in memory and is discarded on pause, backgrounding or leaving the question. No speech recognition or pronunciation grade. |
| Choose Review tomorrow | Save a scene, question number, timestamp and, where needed, wording variant and interval step. No attempt or recording is attached. My Chinese opens the queue at any time. Today shows due questions after the main recommendation. |
| Check recall | The second question repeats. The third uses the other closing. Early practice keeps the due date. When due, remembering advances the interval from one day to three, then seven, then retires the question. Asking to try again resets it to one day. Removal is available at any time. |

The queue and explicitly saved writing are part of progress, including backups and configured account sync. Removing a review preserves saved writing. None of these actions adds a scored observation or changes a word's FSRS schedule.

## Sound and feedback

An exact recording takes priority. If one is missing and the browser reports a compatible local Mandarin voice, a labeled button reads the course line on request. The written text remains available. Quiet mode suppresses sound. The browser tests simulate voices and a microphone. They cannot verify the quality of a device's speech.

The comparison ignores common punctuation, whitespace and width differences. It identifies matching wording and leaves other answers open. For example, 有时间 and 没有时间 are different, while either could make sense in the right situation.

## Verification

| Check | Before | After |
| --- | ---: | ---: |
| Reply behavior checks | 1 / 9 | 9 / 9 |
| Separate Chromium scenario | 0 / 4 | 4 / 4 |

All three implementation steps passed the TypeScript and regression checks. The last step addressed review findings about interrupted playback, tab changes and background sync. The browser scenario was inspected during development. Treat it as a regression check. The counts measure app behavior only.

Reproduce from the repository root with Node 24 and the dependencies installed. The last command needs Playwright and Chromium as described in the [browser walkthrough](CONTEXT.md).

```sh
npm run test:all
node tests/reply-quality.mjs --require-all
node tests/reply-holdout.cjs
```

Expect the browser scenario to print 4. Additional local Chromium checks simulated denied microphone access, a delayed grant after comparison, clip playback, deletion, failed question audio after typing, a 320 px viewport with 125% text, a 240-character reply, and a return through day 16 including an interval reset. The synthetic unsaved reply was absent from the IndexedDB snapshot and the graded history stayed unchanged.

## Release decision

Keep this build in review. A compatible device voice cannot close the 175 missing recording keys. Test the installed voices, microphone interruption and keyboard on physical phones. Verify signed-in recovery and conflicting edits across two devices. A fluent reviewer and an authorized learner study are still needed to judge naturalness, intelligibility and delayed transfer.
