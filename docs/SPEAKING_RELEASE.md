# Speaking and daily practice · December 12, 2026

[Phase 2 studio, hosted coach setup and validation](PHASE_2.md) · 13 December 2026

Use Today to choose Speaking, Listening (no microphone), or Quiet. Speaking adds an optional oral round after the written mix. Explore opens standalone practice. The microphone is requested only when recording. Recording requires a supported secure origin or compatible local browser. A learner can answer aloud without granting access.

Read aloud selects familiar material. Reply starts with audio and hides the text. Conversation uses two turns with a learner-selected branch. Speaking ratings record exercise ID, time, whether support was used and self-reported comfort. Up to 500 ratings travel with preferences. Audio and transcripts stay out of saved progress. Optional browser transcription is a separate, explicitly selected reading and may send speech to a browser vendor. It does not score tones. Check local voice availability and privacy settings on launch devices.

The private build uses the optional private-audio/conversation/manifest.json and 48 matching MP3s. The build checks transcripts and SHA-256 hashes. The repository excludes private media. Hosted speech uses available approved recordings and the device voice with a visible transcript fallback. Generated recordings require human listening review before promotion.

## Release checks still open

- Review each listening clip for speaker suitability, natural speed, tones and answer leakage. Review word senses, distractors and dialogue alternatives with Mandarin speakers.
- Run the paired-device account and sync checklist in INFRASTRUCTURE_SETUP.md against an isolated preview. Include interrupted microphone access, offline sign-out, deletion, re-authentication and conflict recovery.
- Compare recognition, sentence comprehension and novel spoken replies in separate baseline and follow-up sessions with consenting learners. Reuse the target words in different situations after one and seven days. Track each learner's attempts, support, dropouts and delayed unaided answers. Use two independent raters for intelligibility and relevance. Keep self-ratings separate. No human efficacy or pronunciation accuracy claims until results are reviewed.
- Before automatic grading, evaluate tone pairs, sandhi, accented speakers, background noise and valid alternative answers against the raters. Publish error analysis before enabling feedback or using scores to schedule reviews.
