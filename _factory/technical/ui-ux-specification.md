# Responsive UI/UX specification

Version 1.0 | 2026-12-04 | Implementation baseline

## Design direction
Modern, playful through interaction, not ornament. Use clean sans-serif, approved Ink & Amber accent with neutral surfaces, high contrast, whitespace, rounded functional controls, native interaction patterns. One signature: Pīn Reveal. Everyday layout, Guided Sheet vertical native radio rows and segmented progress; Night Focus as dark theme, not a separate layout. See [selected UI addendum](../../docs/20_UI_DECISION_ADDENDUM.md) and [tokens](../config/../../config/ui_tokens.json). No presentation-style hero slogans, decorative progress rings, grid of oversized cards, competing colors or fake stats. One primary action per screen/state. Icons paired with labels. Design tokens and accessible semantics shared across web/mobile.

## Screens
| Screen | Primary task | Secondary functions |
|---|---|---|
| Today | Start/resume one session | Session length, real completed practice count, factual session composition preview |
| Training | Select, then explicitly confirm current answer | Reveal, play audio, not sure, exit; one continue after feedback |
| Explore | Choose available practice | Listening, sentences, vocabulary, future immersion; no dead buttons |
| My Chinese | Inspect actual evidence | Search, filters, counts, dates, backup |
| Settings | Manage data/account | Preferences, download, deletion, opt-in sync |

Desktop sidebar with content max-width, no giant dashboard. Phone bottom navigation, safe area, full-width focused controls; training hides competing navigation where useful, preserves exit. Large touch targets, no horizontal scrolling at 320 CSS px. Keyboard shortcuts optional and documented. Use responsive breakpoints by content; no duplicate logic. Long text wraps, Chinese fonts system fallback. Motion limited to short reveal/feedback and respects `prefers-reduced-motion`.

## UI measurement (targets, not results)
One clear primary action per screen; first task reachable in one action from Today; correct/not sure/reveal/continue reachable with keyboard; no clipped elements at 320/390/768/1440; no placeholder stats; report local actual numerator/denominator. Measure time to first meaningful attempt, hint/abandon rate, session completion, resume, task errors and delayed learning. Compare against old prototype only when comparable measurements exist. Visual preferences do not establish usability.

## Prototype boundary
`Pin_UI_Modern.html` is a self-contained interactive design prototype with sample draft content and browser TTS fallback (not reviewed ElevenLabs), localStorage demo events, deterministic small sessions and responsive layout. No true adaptive backend, account, FSRS, corpus coverage or production offline guarantees. Its data is local illustrative practice only, not validated proficiency. Production must follow requirements in other docs.
 
## Interaction invariants
One Start/Resume action, no session-size picker. Four choices plus Not sure as an answer; selecting does not commit an event. Sentence-level reveal only. Separate check header and counter, no hints or correctness feedback until completion. Preserve focus during selection; live region for feedback, meaningful focus after transition. Use 44 CSS px target baseline; test at 320/390/768/1440. No real audio, browser persistence or assistive-technology claims based solely on shim tests.

## Color semantics — owner-approved
Paper/ink neutrals and yellow-amber accent are stable across exercises. Amber indicates selection, primary action, and focus (use dark amber on light surfaces), not correctness. Green indicates confirmed correct responses; red indicates confirmed incorrect responses. Use the matching low-chroma tonal surface and readable foreground token for each theme. Feedback must include an explicit text label, with icons where useful; hue alone never conveys state. Once confirmed, semantic status overrides selection tint. Independent checks remain neutral until completion. No global green theme or red error screens. Verify all contrast pairings and color-vision-independent interpretation.

## V0 restoration
Neutral Not sure feedback, green correct row, separate uncertainty counts; no red unless a committed incorrect choice. Programmatic focus and live announcements remain; amber feedback outline only for keyboard modality. Finish now reachable during every practice and probe state; meaningful practice ends with review, probe pauses. Enforce B-1–B-8 and forbidden-copy rules in 22.

## Assessment screens
Use the approved layout and palette with an optional check introduction, one primary Begin action, Not now, neutral progress and explicit confirmation. Finish now pauses. No feedback or hint area before eligible completion. Completed observations grouped by task/modality; optional answer review uses approved outcome colors. Incomplete sets end neutrally without results. See 27. Preserve mobile-first layout and keyboard/live status behavior.
