# Listening recordings (owner-managed)

Pīn ships **placeholders** for 46 practice recordings: 20 sentences and 3 tone contrasts, each in voice A and voice B.
Questions stay hidden until their recording is approved, so the app works the same with or without them.

1. See what to record: `npm run audio:list` writes `content/audio/RECORDING_LIST.tsv` (recording ID, voice, transcript, file name).
2. Record each transcript in a natural voice. Use two different speakers for A and B. Several voices help learners hear tones (learning audit C4).
3. Save each file here as `<recordingId>.mp3` (`.m4a` or `.ogg` also work), e.g. `pin-listen-s1-practice-001-A.mp3`.
4. Run `npm run audio:approve`. It hashes every file it finds and writes `packages/learning-engine/audio-approved.generated.ts`.
   Only those recordings become available. Re-run it after replacing a file.
5. Run `npm run test:core`, then commit the audio files and the generated file together.

Voice C stays reserved for check-ins (independent material) and is not part of these placeholders.

## Private listening review

Extract the candidate ZIP into the ignored project folder `private-audio/`.
Open `Pin-Listening.html` directly to compare both speakers offline. Use the
message picker, switch speaker, slow playback and reveal the transcript with
“Not sure”. Record any mispronunciation, missing syllable, unnatural phrasing
or tone error against the A/B recording ID in `candidates.json`. Review both
takes of 我要水 separately. Keep raw and rejected clips outside apps/web.

To rebuild this review after updating content, run `npm run build` then
`node scripts/listening.mjs --listening-preview`. Run
`python tests/listening_preview.py` with Playwright Chromium installed.

After native review and commercial rights verification, copy only accepted
files to apps/web/audio before the owner approval step. Rebuild after
approval. Explore offers unscored listening for pairs with both voices
approved. Normal learning history and assessment are separate.
