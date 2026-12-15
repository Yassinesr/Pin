# Offline Mandarin audio review

Use Python 3.12, ffmpeg and ffprobe on PATH, vosk 0.3.45, pypinyin and the unpacked vosk-model-small-cn-0.22 model. Keep private-audio outside public deployments. Use one writer per workspace. Retain and back up the paid folder and MP3s between runs.

1. Build and run node scripts/mandarin-pack.mjs to create the current queue.
2. Run python scripts/mandarin_batch.py plan 10 100 > plan.json using UTF-8. The planner selects punctuated Mandarin sentences only. Keep words, ambiguous readings and numbers separate. Preserve this exact plan with each run.
3. Submit each batch once in order, joining spoken strings with a newline. Save the returned generation metadata with id, model and prompt as run.json. For batch zero save the master as masters/0.mp3. Immediately run python scripts/mandarin_batch.py receipt plan.json 0 masters/0.mp3 run.json. Before submitting another job reconcile interrupted requests against generation history. A receipt only protects jobs recorded locally.
4. Run python scripts/mandarin_align.py plan.json /path/to/vosk-model-small-cn-0.22 masters. The tool checks master identity, matches recognized syllables to prompts and checks pauses. It emits 80 kbps mono private candidates. Similarity ignores tones. Wrong readings and boundary errors remain possible. Review held clips against the master and correct or regenerate them individually. A hold excludes a file from staging.
5. Run python scripts/mandarin_batch.py stage masters/0.review. Only aligned candidates with passing checks are staged. The legacy silence-only split command produces diagnostic clips only.
6. Listen to each candidate with its intended text. Check tone, polyphonic readings, natural cadence and both ends. Follow mandarin-audio.md for individual approvals. Never copy an entire candidate list into approved.json.

Run python tests/mandarin_batch_test.py for offline regression checks.
