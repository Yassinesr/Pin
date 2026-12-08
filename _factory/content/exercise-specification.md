# Exercise specification

Version 1.0 | 2026-12-04 | Implementation baseline

## Contract
Every item: item_id, item_version, family_id, partition, target_ids, task_kind, prompt, accepted_answers, distractors, explanation, hint_steps, required_audio, review_status. All answer variants reviewed; choices randomized with seeded ordering. Not sure always available. Progressive hints may precede sentence-level practice responses only, never word-level recognition or independent checks. All scored responses use selection followed by explicit confirmation; only confirmation commits the event. Scored attempt once; retries reference it.

| ID | Exercise | Response and evidence |
|---|---|---|
| E0 | Introduction | Reveal word/sense + audio; no scored evidence |
| E1 | Text → meaning | 4 semantically distinct choices; written recognition |
| E2 | Audio → meaning | Same 4 glosses as matched E1; no Hanzi/pinyin leakage; audio recognition |
| E3a | Audio → pinyin | Accept reviewed canonical and sandhi variants, tone numbers/marks and ü input variants; phonological transcription |
| E3b | Audio/context → Hanzi | Only disambiguated meaning/context, accept approved variants; no pure listening inference |
| E4 | Text sentence meaning | Meaning choices with plausible contrasts; reading evidence |
| E5 | Audio sentence meaning | Hide transcript during first response; listening evidence; count replay |
| E6 | Grammar contrast | Compare constructions in context; no unsupported universal rule |
| E7 | Guided construction | Tiles or typed constrained response, one plausible reviewed decoy tile for guided tile construction, multiple approved valid orders; guided construction not speaking |
| E8 | Changed context | New sentence family same relevant construction; immediate application, not retention |
| E9 | Passage/dialogue | Questions requiring meaning across turns; source and transcript reviewed |

## Progressive reveal (signature)
Show real Chinese or audio. Hint 1: target words; hint 2: construction; hint 3: full meaning/transcript. Record highest hint before answer, do not undo on collapse. Feedback gives concise explanation and one next action. For audio failure offer retry, skip or explicitly separate text practice; no listening score. For homophones require contextual discrimination; isolated particles excluded from E2/E3b.

## Examples (draft, review before release)
`我昨天没去学校。` → I didn't go to school yesterday. Contrast with `我昨天去了学校。` New context: `他今天没去医院。` Guided construction prompt accepts `我今天没去医院` and `今天我没去医院` where suitable. Avoid labelling `不` always invalid for past events; context matters. For `你好`, canonical and sandhi pinyin accepted where intended; `不是` similarly. Validate meanings and all distractors with reviewer.

## Confirmed response semantics
Not sure is recorded as not_sure, not incorrect, with neutral feedback and a correct-answer explanation. Four choices plus Not sure. Use explicit confirmation and distinct outcome counts. First-look and other probes never reveal correctness before full set completion.
