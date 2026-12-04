# ElevenLabs audio pipeline

Version 1.0 | 2026-12-04 | Implementation baseline

## Design
Offline batch generation, no client API key, no synthesis on ordinary play. Use eligible commercial plan and licensed stock voices or explicitly permitted voices; retain license evidence per generation batch. Do not assume every plan or voice grants distribution rights. Verify current official pricing/terms at purchase: https://elevenlabs.io/pricing/api and https://elevenlabs.io/pricing. No accounts created here.

## Benchmark first
50 Mandarin examples (draft engineering default) across tones, sandhi, polyphones, neutral tones, numbers, conversational sentence phrasing and dialogues. Generate candidates from currently supported Mandarin models/voices; blind native review of pronunciation, transcript fidelity and naturalness, binary critical defect + 1–5 rubric. Approve model/voice pair per task type, not universal naturalness claim. Full review of release clips; no automated score substitutes. Independent human recordings for external authentic-speech benchmarks when available.

## Job contract
`job_id, text_hash, content_id, content_version, model_id, voice_ids, settings, license_id, status, attempts, estimated_billable_chars, actual_usage, audio_sha256, review_id`. Idempotency by hash(model, voice, settings, text, version). Cap attempts default 3 then manual escalation. Avoid logging secrets. Retry backoff on transient API failures, budget ceiling before submitting batch, record actual usage. Keep accepted masters and delivery MP3/Opus where browser compatible; metadata duration, codec, sample rate, transcript, speech style, source, speaker/voice, recording ID and version.

## Assessments
Track unheard recording vs unseen item vs unfamiliar voice separately. Reserve voice A/B for practice and voice C exclusively for probes (placement, first look, checks), E0 uses A. No substitution of A/B for C. Counterbalance probe order separately; a reused check clip is repeated performance, not novel audio transfer. Reviewed synthetic checks describe synthetic recording performance only. No high-stakes tone grading. Never count TTS errors against learner. Use controlled recordings for lexical contrasts, conversational pace for listening, no artificial overarticulation presented as natural conversation.

## Delivery
Use approved local content-addressed files for the local slice; later upload to R2 with immutable cache headers and correct MIME/CORS/range support; publish manifest only after checksums and audio review pass. Serve via custom domain after access test, cache approved packs offline. Do not redistribute rejected/raw licensed material. Budget formula: billable characters × voice/take count × unit rate × regeneration allowance; human review and storage separate. Confirm actual plan limits; avoid hard-coded vendor pricing in code.
