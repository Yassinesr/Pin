# V0 reconciliation — core first

2026-12-04. Source: [archived V0 specification](https://github.com/Yassinesr/Pin/blob/8317a63d8f9433cb9db5b9f66cefcb7a444a33af/docs/pin-spec.md), sections 7.3, 8.2, 8.4, 11, 14. Restore omitted behavioral constraints without restoring legacy implementation or conflicting product scope. This checkpoint follows the owner's review; specific new defaults remain provisional where noted. This document supersedes conflicting sequencing, copy and early-finish details in prior specifications.

## Response semantics
`outcome` is authoritative: correct, incorrect, not_sure, skipped, technical_failure. Neutral uncertainty is a committed response, not a wrong selected answer; green correct row, neutral response/feedback, separate count. Numerator correct only; denominator includes uncertainty among valid committed observations, excludes skips/failures. Keep assistance separate. Eligible independent retrieval uncertainty may map to FSRS Again without relabeling it; no forced guessing. No correctness feedback during unfinished probes. In the HTML demo normalize legacy events from stored choice/skipped and retain IDs; correct is null for not_sure/skipped. Production events remain append-only with versioned migration adapters. Pointer confirmation preserves focus and live announcements without an amber feedback ring; keyboard confirmation retains visible focus.

## Restored archived behavior rules (source wording)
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

## Reconciliation of retained rules and conflicts
- B-1–B-8 are requirements for V0. B-2's weekly plan default of 5 and options 3–7 are restored as engineering defaults; no notifications in V0 (B-4). Show the positive weekly summary only when a chosen plan was met. The approved green confirmation label is retained; neutral uncertainty copy is "Here's the answer". The forbidden-word scan applies to learner-visible copy, not source identifiers or developer documentation.
- B-8: finish practice with a review of confirmed answers, count a meaningful early finish as a completed session, preserve all events, no unconfirmed answer committed. If no meaningful response exists, exit without inventing completion (conservative implementation choice, owner can revise). During placement, first looks and checks, Finish now pauses. Explicit abandonment is a separate action; no incomplete-check results. The demo offers a summary, not the full production review planner.
- First look: up to six unmeasured isolated words at start of each applicable practice/focus session. Pair-eligible words require matched E1/E2; other isolated words E1 only. No practice on target before required completed probe evidence. Context-only items require an explicitly reviewed contextual eligibility path. No feedback/hints during set, same four glosses independently shuffled; balanced order. First-run unscored sample challenge is allowed without placement. Probe responses count toward the session cap. If no appropriate eligible probe available, defer target.
- Voice A/B practice only, C probe only, including placement/first look/periodic checks, E2/E5; no ordinary practice playback of C. E0 voice A. Native review and licensed assets still required; this controls speaker exposure, not evidence of authentic speech generalization. No fallback to practice voices for scored probes. Counterbalance order separately.
- Archived 36 is **36 scored items plus retries**, not 36 total items. Current 24 scored cap is retained until explicit owner resolution; no increase. Original separation default was 4 intervening items for five or more pairs, current 3 is a separate default discrepancy; retain 3 pending reconciliation while maximizing separation. Archived 24h expiry allowed completed pairs from interrupted sets; newer full-set quarantine policy is retained provisionally, not silently reverted.
- Handpicked 80 starter candidates are original draft content, not a frequency list or measured ranking. Approve senses, examples, audio eligibility and family splits independently of corpus rights. No automatic release of drafts. Corpus pipeline remains optional for local slice, necessary only for corpus-derived claims/expansion.
- Core first: no cloud/account dependency for initial local playable experience; hosting, auth/sync and corpus acquisition can proceed independently. Local reviewed audio assets needed for complete listening experience, not for text-only engineering harness.

## Implementation checkpoint
The HTML prototype has neutral Not sure, separate counts, keyboard-specific feedback outline and Finish now/pause. New TypeScript primitives cover classification, summary, append/idempotency, retrieval-rating eligibility, first-look eligibility and voice separation. The minimal browser harness under apps/web is a development scaffold (plain DOM, no React/Vite installation, no production design replacement). It has one draft item and in-memory state. It is not a full planner, FSRS integration, IndexedDB adapter or audio player. The existing approved HTML is the visual reference. Compile with TypeScript 5.8.3; six unit tests passed on Node 22.16.0. Eight targeted browser flows passed with storage shim; real reload, full accessibility and audio remain unverified here. The old UI test report is historical. No deployment, credentials, external corpus acquisition or billable generation.

## Next gates
Build versioned content and local storage schema, implement deterministic first-look/session planning and review, add reviewed starter items and local reviewed audio, run offline/real-origin/assistive-technology tests. Cloud is optional until the independent local experience is stable. No claim of learner efficacy.
