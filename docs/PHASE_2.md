# Speaking studio · 13 December 2026

## What learners can use

Explore → Conversation studio. Speaking mode also exposes the studio from Today and the end of practice. The original 16 two-turn conversations remain available as guided examples. The studio offers 250 starting questions across 25 settings, and two to seven turns across six levels. Question difficulty comes from its position in the setting. Manually selecting a prompt overrides the recommendation. The level controls expected length, follow-ups and speech rate.

The offline partner uses authored follow-ups and a small collection of intent rules. It responds to requests to repeat, questions about prices and times, changes in drink preferences and selected details from earlier turns. This is limited coverage. For example, a conversation about coffee can use a learner's drink, size, temperature and sugar preferences to decide what to ask next. Offline replies do not receive automated semantic grades. The hosted coach requires separate infrastructure and explicit opt-in per session.

A learner can replay, slow down, reveal text, reveal pinyin, ask for words, request a starter, then view an example. The last step uses a generic repair phrase for follow-ups. Self-ratings, number of unchanged spoken transcripts, assistance, level, turn count, prompt ID and time are saved for up to 400 conversations. Typed-only sessions cannot promote a level. The review after seven days is a repeat of the same prompt, not an independent language transfer measurement. The daily mix still uses the existing read/reply round.

## Reading assessment

The local recognizer estimates syllable sequence, likely initial/final differences, completeness and long pauses. Audio checks suppress feedback on silence, clipping or low recognition confidence. Reference pitch comparisons use normalized 16 kHz audio. Boundaries within multi-character recognition spans are estimates. The charts compare relative movement, not absolute voice pitch. Sandhi hints cover common two-third-tone sequences and 一 and 不. Neutral tone, longer sequences and regional pronunciation require review. A recognition mismatch is not proof of a phoneme error. No automatic pronunciation grades are saved.

## Private media

The 200 new question and reply clips and 47 fixed follow-ups use the synthetic model credited in resources/CREDITS.md. After building, use scripts/audio-order.mjs for the supplemental list starting at 15000, now ending at 17499. For the fixed follow-ups run scripts/voice-pack.py with the same model directory, offset 17500 and resources/course/follow.json. Then run node scripts/private-app.mjs. Browser speech is used for dynamic replies. Microphone input and local recognition depend on the browser. Recordings and confirmed text are not written to the progress snapshot.

## Hosted coach preview

services/template.yaml defines a separate SAM stack. Validate the template, verify the Amplify access token's issuer, audience and signing key discovery against the preview, then supply Issuer, Audience, SiteOrigin and an enabled regional Bedrock foundation ModelId supporting Converse. The Lambda authorizer uses the pinned Amplify signing-key endpoint. It must reject unsigned, expired and foreign tokens. Set PIN_COACH_URL to the deployed CoachUrl in the hosted build only. No secrets belong in the bundle. The private HTML build excludes the network coach. Check regional data handling, model invocation logging, retention and budget alarms before enabling real learner traffic.

An opted-in session sends the confirmed text and previous turns, level and prompt ID. The Lambda uses a DynamoDB limit of 60 calls per subject per UTC day and a 240-token output limit. It does not intentionally log prompts. The browser falls back to guided practice on timeout or invalid replies. Validate authentication, quota enforcement, provider responses, sync conflicts, account deletion and denial recovery on a staging deployment. No deployment or live-provider benchmark has been performed.

## Verification and release gates

- Run npm run test:all and python -B tests/coach_service.py. The latter uses a model fixture.
- With the private pack and CHROMIUM_PATH configured, run tests/dialogue_ui.py, tests/speaking.py and tests/placement_voice.py. These use browser simulation and prerecorded inputs.
- Run the same scenarios on physical iOS and Android phones. Include permission denial, background interruption, Bluetooth, offline use, sign-out and account sync. Target 99% successful recordings across supported devices.
- Use consented speech from varied speakers, quiet and noisy environments, minimal pairs, neutral tones and connected speech. Hold speakers out of calibration. Compare local analysis with a Mandarin pronunciation provider and compare conversation providers on unseen replies, corrections, refusals and topic changes. Use two independent fluent raters. Review disagreements and abstentions separately.
- Run python scripts/score-speech.py with JSON Lines on stdin. Each line has provider, task, group, rater_a, rater_b, decision and ms. Tasks are pronunciation, recording, reply or context. True means acceptable. Null decision means abstention. No personal identifiers or transcripts are required.
- Proposed gates are 90% pronunciation agreement, at most 5% false penalties, 95% acceptance of valid alternatives, 95% context retention at five turns and median response latency below two seconds. Inspect coverage, false acceptances, subgroup outcomes and confidence intervals before interpreting these metrics. No human accuracy or efficacy targets have been verified.
