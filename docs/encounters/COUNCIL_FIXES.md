# Follow-up fixes for Pīn

A learner may understand the opening, need help with the next question and later want to answer aloud. The learner should be able to ask for clarification, choose an intended reply and practice it again without losing that choice or receiving credit for an unobserved skill.

## What changed

| Area | Behavior and check |
| --- | --- |
| Conversation Studio | At First words in the café, try 请说慢一点。 and 你能再说一遍吗？ The question plays more slowly. The reply count stays at zero. A second request shows a starter. Two real replies still fit. A mixed request and answer stays a reply. |
| My Chinese | On the second café question choose 在这儿喝, queue it, leave and review without typing. Both examples appear after comparison. A recognized typed answer displays its matching example. This also works on old backups without storing an extra intent or private attempt. The third question retains its own path. |
| Readings | Opening phrases use their supplied reading in later questions, drills and reviews. The catalog now covers the 27 distinct follow-up lines containing 儿 with explicit readings. Examples include 哪儿 and 这儿. The readings are draft content pending fluent review. |
| Today | After consecutive difficulty or repeated practice, recommend a different situation near the starting band. Avoid the last three scenes and prefer a related situation when possible. The previous scene remains available. An explicitly chosen scene or an interrupted activity still wins. Due words remain in the mix under the existing time and task limits. |
| Practice layout | When recall is available, “Try your replies” moves focus to the first comparison. Continue follows the drills in the page instead of floating over them. Tested at 320, 390 and 1440 pixels. |
| Listening | Keep exact reviewed recordings first. Offer labeled local Mandarin speech on supported devices, including slow questions, both ambiguous examples, new drills and review. Late voice discovery preserves the learner’s text. Quiet mode stays silent. Device speech never earns unaided listening credit. |
| Hosted startup | A failed module download gets one retry. Compressed data fetches have a timeout and a retry. Repeated failure offers manual recovery. The standalone build still embeds the course. A simulated script reset, truncated pack, permanent script failure and offline reload were tested locally. |

## Reproduce

Run the following after installing dependencies. Browser checks require Playwright and Chromium.

```sh
npm run test:all
npm run test:audit
node tests/reply-quality.mjs --require-all
node tests/reply-holdout.cjs
node tests/encounters.browser.cjs branching deeper listening storage a11y upgrade 320 375 390 393 430 768 1440
node scripts/scene-recording-queue.mjs > recording-queue.csv
python -X utf8 tests/cloud_release.py
```

For hosted checks, build the [local fixture](AUDIT_FIXES.md) first. Run `node tests/audit-regressions.cjs hosted` and `node tests/encounters.browser.cjs hosted`. No real keys are required.

## Verification limits

The all-unsure simulation covered 12 visits per profile and interval. Both new and complex profiles reached 11 different scenes at four-minute and daily intervals. The first scene appeared twice. Simulations establish routing and preservation of the review schedule. Delayed transfer to an unfamiliar question still requires learner evidence.

The recording queue is read-only. It lists missing authored lines once and ranks the 51 lines that individually complete the question audio for 52 first-visit paths first. Without a local Mandarin voice, missing clips remain text practice. Only 19 of the 120 paths have all three recorded questions. The owner manages recording and approval. No new recordings were generated. The live service and real devices require separate verification after deployment.
