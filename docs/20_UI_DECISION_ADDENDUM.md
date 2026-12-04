# Pīn — Selected UI and evidence-handling addendum

Status: Owner selected the Everyday layout, Guided Sheet response list and segmented progress, and Night Focus as a dark theme. This addendum captures the implementation consequences and proposed partial-check policy. It supersedes conflicting UI details in 08, 09, 11, 12, 15 and 18 once integrated. It does not change the product vision or increase V0 scope.

## 12 — UI/UX
- Mobile first: Today has one prominent Start/Resume action, followed by a factual session composition preview. No session-size picker. A paused run can be ended with a secondary action. Desktop retains the same focused training column and sidebar navigation.
- One visual layout and interaction architecture in light and dark themes; no per-exercise theme changes. Pīn Reveal is the signature interaction. No decorative heroes or fabricated proficiency metrics. Pīn is the working spelling; final naming clearance remains open.
- Recognition: use a vertically stacked radio group, four reviewed plausible alternatives plus Not sure. Not sure is an answer, not assistance. Select then confirm for all scored choices and construction tasks, including practice and checks. Selecting, changing or clearing a draft is not an attempt and cannot update evidence or scheduling. Only the explicit confirmation creates a unique immutable answer event. Disable resubmission after commitment.
- A segmented practice progress indicator counts completed items, not proficiency; check mode uses a distinct header and a compact Check X of Y counter. No hints, correctness colors, answer explanations or related practice during checks. Answers are released only after a completed check.
- Chinese text uses appropriate language tagging and larger readable type; target controls at least 44 CSS px for this prototype. No clipping at 320, 390, 768 and 1440 px; permit vertical scroll. Preserve focus during radio choice updates. Use native radio semantics, logical tab order, visible focus, live status announcements, focus on feedback and the next task heading. Restore focus to a meaningful remaining tile/control after adding or removing a tile. No mandatory gesture-only controls. Respect reduced motion. Actual assistive technology and real-device testing required before accessibility claims.
- Audio items: auto-play once when permitted on entry; provide manual play when blocked. Enable scoring only after completed playback. Skip audio is an unscored event, not an incorrect answer. Reviewed pre-generated recordings only for production; browser TTS is a demo fallback.

## 08 — Exercises; 09 — V07 distractor validation
- E1/E2 are recognition, not recall; use the same four glosses for matched items. Keep word-level hints disabled. Progressive reveal is only for sentence-level practice (including guided sentence construction where appropriate), never for checks.
- Extend V07 with an explicit `word_meaning` category: plausible competing meanings or contextually relevant lexical substitutions, semantically distinct from the correct response and from each other. Example: fruit vs vegetables in a sentence comprehension item. Review context for ambiguity; reject valid alternative answers disguised as distractors, absurd choices, duplicated meanings, and leakage from previews. Also retain other approved distractor categories such as time, negation, participant, and grammatical contrast. Require review and negative fixtures. Four choices do not imply a learner is guessing uniformly.
- Guided construction has one plausible decoy (e.g. 不 vs 没 in an appropriate context); accept all reviewed valid orderings. The prototype illustrates two valid orders, not unconstrained production. No new free-text Hanzi or pinyin recall exercise is added by this UI change.

## 11 — Partial check policy (proposed implementation rule)
- Create a check session ID on start; record every exposure and every committed response immediately with immutable event IDs, check ID, item/content version and position. An unconfirmed draft is not a response. Save position and draft independently; resume exact position without duplicate events.
- Statuses: `in_progress`, `complete`, `abandoned` (and `invalidated` for a failed eligibility/technical condition in production). A pause leaves the session in progress. Explicit end before completion marks it abandoned. Store submitted responses and exposures for audit and novelty protection. Do not release correctness feedback for an incomplete check.
- In-progress, abandoned and invalidated checks do not contribute to assessment scores or adaptive/FSRS updates; report count/status separately. Only eligible complete checks enter comparable results, with the existing complete-pair and partition rules. Completion finalization must be atomic/idempotent. A new attempt must use eligible unexposed families; a repeated demo check is illustrative only. Do not offer the same incomplete check as unseen later. Deletion remains subject to learner privacy/data retention policy.
- Finish now ends meaningful practice with review and counts as completed (early finish recorded separately); no unconfirmed response committed. In probes it pauses. See 22; supersedes earlier early-exit counting rule.

## 15 — Additional acceptance criteria
| ID | Test |
|---|---|
| UI33 | Selecting/changing radio, Not sure, or tiles creates no answer event; confirmation creates exactly one. |
| UI34 | Keyboard arrow navigation retains radio focus; feedback and new question are focusable and announced via status region. |
| UI35 | A partial check persists submitted answers across reload; pause/resume and abandonment preserve exposures; incomplete check scores remain excluded. |
| UI36 | Check header, counter, no hints and no correctness feedback until completion at all viewports. |
| UI37 | V07 word_meaning negative and positive fixtures reject ambiguity/duplicate choices and accept reviewed lexical contrasts. |
| UI38 | Both themes preserve layout, one primary action and target sizes; no horizontal overflow, test actual contrast and assistive technology. |
| UI39 | Audio unavailable or skipped creates no scored observation; successful playback enables response; real audio tests required. |

## Scope and test boundaries
Six-item sample session and two-item sample check only. The archived V0 specification specifies 36 scored items plus retries; the current baseline limits scored attempts to 24. Do not infer that these are equivalent or silently change the scored cap. Production session composition requires reconciliation with the full learning specification. The sample is not an implemented scheduler, validated content bank or formal assessment. Browser test results are functional checks, not learner outcomes. Real persistent storage and screen-reader output remain unverified in the current test environment.

## Owner approval — Ink & Amber
The selected light and dark palette is approved. Use paper #F8F7F3, ink #222328 and amber #FFC34B; dark canvas #191A20, foreground #F6F4EF. Amber is reserved for primary action and selection; dark amber #996000 supplies light-theme focus/boundaries. Correctness uses green, errors muted red, each with labels/icons (owner revision). Green and red are reserved for confirmed outcomes, not branding or pre-answer cues. Use tonal semantic backgrounds and preserve neutral check states until completion. Do not introduce theme switching by exercise. Design tokens are in `config/ui_tokens.json`. The partial-check policy is the prototype's behavior; production policy remains proposed until expressly approved. The 24 scored cap remains unchanged; the archived 36 scored-item alternative is unresolved.

## Response revision
Not sure neutral and distinct in storage, feedback and reporting. Use green for correct answer row, no red for uncertainty; independent checks stay neutral until eligible completion. Feedback focus remains with keyboard-only visible ring. See 22.
