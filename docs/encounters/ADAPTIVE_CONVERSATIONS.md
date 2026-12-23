# How a reply changes the conversation

A learner says they are staying at the café. The barista asks whether they want to sit inside or outside. If they order takeaway, the barista asks whether they need anything else. Both choices are reasonable. Each creates a different opportunity to practice.

| Compare and choose | Respond to the new question | Recall the same idea later |
| --- | --- | --- |
| ![The learner types 我在这儿喝，谢谢。 and For here is selected.](390-choice.png) | ![The barista asks about seating, with the question transcript open.](390-seating.png) | ![An early review with different wording, after revealing the reply.](390-seating-return.png) |

## Try it

1. Start **Order coffee**. Respond to the opening question and choose **Keep talking**.
2. For 在这儿喝还是带走？ try 我在这儿喝，谢谢。 Compare the reply. Pīn selects **For here**. Switch to **To go** to follow the other path, or keep the selection.
3. Open **How these replies differ** for a language tip. Choose **Next question**. If the question plays by ear, choose **Read the question** to see the text. **Give me a reply idea** offers an English cue.
4. Compare, write an optional personal reply and choose **Review tomorrow**. Try the question again without the model, or open **My Chinese** to revisit it. Early practice leaves the due date unchanged.

| Situation | Learner response | Resulting question |
| --- | --- | --- |
| Café | 在这儿喝。 · For here. | 想坐里面还是外面？ · Inside or outside? |
| Delivery | 我不在家。 · I’m away. | 那可以放门口吗？ · May I leave it at the door? |
| Exercise | 我常游泳。 · I often swim. | 你一般去哪儿游泳？ · Where do you usually swim? |
| Invitation | 今晚没空。 · I’m busy tonight. | 那明天中午呢？ · How about tomorrow at noon? |

## Adaptation and limits

Each of the 60 scenes has two possible paths after question two. Each path has a closing and a reworded version for later practice. A small local matcher recognizes complete authored alternatives, including common polite endings. It ignores spaces, character width and common punctuation. It never routes on a keyword within an unknown sentence. For unfamiliar typed replies both choices start unselected. Choose either example to continue. Blank or spoken attempts keep a switchable first example without transcription. The selection is a suggestion and carries no grade.

A learner who asks for help gets an optional English cue. After comparison, the scene’s explanation opens automatically if help was used. A retry hides the example and clears temporary text and clips. Retrying the second question allows a new choice. Retrying the third keeps the selected situation. The first practice feedback can include [optional recall prompts](AUDIT_FIXES.md) based on help and the chosen closing.

The second question has one review slot. The two distinct closing questions each have their own saved reply, review date and wording history. Progress can contain the chosen path and explicitly saved writing. Unsaved text and clips are excluded. Existing profiles default to their original path. The activity leaves assessed answers, listening evidence and FSRS observations separate. No audio files or recording index entries changed.

## Verification and remaining evidence

Run from the repository root with dependencies installed. See the [browser setup](CONTEXT.md) for Playwright and Chromium.

```sh
npm run test:all
node tests/reply-quality.mjs --require-all
node tests/reply-holdout.cjs
node tests/encounters.browser.cjs branching deeper listening a11y storage upgrade 320 375 390 393 430 768 1440
```

Local checks passed for 224 Node tests, nine reply behaviors and four browser scenario checks. The all-scene test checks both paths and their review references. The café walkthrough covers keyboard switching, typed and manual answers, the existing seating recording, quiet mode, retry, reload, saved writing and review. The hosted fixture also passed with external requests blocked.

The draft language still needs fluent review. To assess learning, observe whether a learner can answer an unfamiliar version of the follow-up after a delay, before reading the transcript or example. Record support use and accept appropriate alternatives. The automated walkthrough establishes that the interaction works. It cannot establish comprehension, pronunciation or transfer.
