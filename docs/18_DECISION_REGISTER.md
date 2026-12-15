# Decision register

Version 1.0 | 2026-12-04 | Implementation baseline

| ID | Decision | Status |
|---|---|---|
| D01 | Greenfield, Make the Chinese you know usable | Approved |
| D02 | Compete through superior execution; don't reject overlap | Approved |
| D03 | Own corpus-derived coverage; no external frequency list | Approved, supersedes earlier SUBTLEX-led proposal |
| D04 | 99% target means defined corpus token coverage, not understanding all texts | Required accuracy constraint |
| D05 | Master inventory determined by measured coverage; 5,000 prior planning scale only | Proposed interpretation, owner verify |
| D06 | Vocabulary acquisition + transfer, adaptive not fixed order | Approved |
| D07 | ElevenLabs with QA, no live generation in ordinary lessons | Approved direction; model/voice/plan pending |
| D08 | Practice/check/research separation, append-only events, suitable FSRS cards | Retained design |
| D09 | Modern playful UI, useful first, one signature reveal, one primary action, real metrics | Approved principles and selected layout |
| D10 | Early learner evaluation after first complete experience | Approved; real trials deferred |
| D11 | React/Vite + Capacitor + Supabase + Cloudflare R2/static hosting | Proposed, owner confirmation pending |
| D12 | Guest-first and optional email auth/cloud sync | Proposed |
| D13 | Singapore backend region | Pending network tests and data obligations |
| D14 | Domain, trademark, project accounts, paid plans | Pending; no purchases or accounts created |
| D15 | Native reviewer and corpus rights | Blocking public content release |
| D16 | Placement optional, 20 pairs; check >=6 days/3 sessions; 10-min sessions | Defaults; resolve earlier contradictory required placement by guest-first policy |
| D17 | No automatic pronunciation grading, no diagnostic claims | Retained |
| D18 | Monetization and app-store memberships | Deferred |
| D19 | OpenSubtitles-en-zh-cn-20m first candidate for subtitle-based counts, independent of external ranked lists | Owner approved for local aggregate analysis (see D38); publication of statistics and text redistribution not approved |

| D20 | Everyday layout + Guided Sheet response list and segmented progress; same layout in dark theme | Owner approved |
| D21 | Ink & Amber palette, paper/ink surfaces, amber action, dark amber boundaries, green/red semantic feedback (owner revision) | Owner approved |
| D22 | Explicit confirmation for all scored responses; keyboard focus and separate independent check mode | Adopted from owner review |
| D23 | Incomplete, abandoned or invalid independent assessment sets retain responses/exposure but contribute no assessment result or adaptive update; no completed-pair exception | Owner approved 2026-12-05 |

| D24 | Local core first; accounts/cloud/corpus expansion independent of local starter bank | Adopted from owner review |
| D25 | Not sure distinct neutral outcome, separate counts and keyboard-only feedback outline | Adopted from owner review |
| D26 | Restore B-1–B-8, first look, reserved probe voice C | Adopted from owner review; defaults/conflicts in 22 |
| D27 | 24 maximum scored items per session, not 36; first-look responses count toward practice cap; unscored activities separate | Owner approved 2026-12-05 |
| D28 | Four intervening prompts between matched written/audio probes where feasible; maximize gap in small sets | Owner approved 2026-12-05 |

| D29 | Behaviorally aligned check-in: explicit invitation/Begin, voluntary decline, neutral immediate invalidation, task-specific observations and optional review | Implemented per owner direction; one-day deferral is an unvalidated engineering default |

| D30 | ts-fsrs 6.0.1 / FSRS-7, immutable eligible recognition replay, 0.90 desired retention, deterministic no-fuzz policy, old active-run version preserved | Implemented; owner-reported local acceptance passed; scheduler defaults uncalibrated, lockfile pending. See 29 |

| D33 | 3,000-character starting inventory, independent observed word-form ranking, original reviewed contexts; subtitles for aggregate statistics only | Owner approved direction, actual counts and permissions pending |
| D34 | One adaptive frontier from absolute beginners through experienced learners; optional Reconstruct; distinct evidence dimensions | Owner approved direction, outcomes unvalidated |
| D35 | Governing learning criterion in doc 35 controls all decisions | Owner mandated |
| D36 | Real-life practical journeys over fixed lessons and gamification | Owner approved direction; current draft practical-v2, see 36–39 |
| D37 | Author alternative situations, guided reply building, support without inferred mastery; avoid exhausted loops | Implemented development policy; review and native acceptance pending |
| D38 | Full OpenSubtitles-en-zh-cn-20m aggregate run (19,628,420 rows, revision 41f084d8) accepted as input for Pīn's own in-house corpus | Owner approved 2026-12-07, confirmed 2026-12-08. Owner's basis: public dataset, no personal identifiers, used only as aggregate statistics to inform original in-house content. Aggregate outputs stay local (build/corpus/, gitignored); no subtitle text in Git, app or lessons. Publishing statistics or redistributing text is not covered. The source register's chain-of-title caveat remains on record. Execution record retained in the corpus workstream; local verification artifacts are not release assets |
| D39 | Corpus analysis gate split: pipelines/corpus_intelligence.py runs on documented analysis approval alone and writes local, not-release-approved outputs to build/corpus/; aggregate publication approval stays a separate flag that only a future publication or export step checks | Owner approved 2026-12-15 (option B). Implemented: the gate requires analysis_approved and no longer aggregate_publication_approved, which is copied to corpus_manifest.json as publication_approved; the row count is read from expected_rows or rows and checked before the full pass; tests updated. Not yet exercised on the full corpus. D38 scope unchanged. Record: pipelines/01_corpus/references/D39_ANALYSIS_GATE.md |

## Change control
Owner-approved vision may not be silently narrowed. Defaults versioned in config. Any changes to measurement, rights, data sync or content partition require updated tests and migration impact. New design decisions recorded with rationale and status; do not treat proposals as approved. D38 authorizes local aggregate analysis only; independent reproducibility verification, human reviews, audio benchmark, connectivity and efficacy data remain pending.

## Governing learning criterion (owner-mandated)

**Does this make something the learner previously couldn't understand or use become genuinely accessible?**

Apply this as the primary decision and acceptance filter for every Pīn change, prompt and response. Define the learner barrier, practical capability unlocked, mechanism, and evidence; retain safeguards and disclose uncertainty. See [Pīn governing criterion](https://github.com/Yassinesr/Pin/blob/main/docs/35_GOVERNING_LEARNING_CRITERION.md). This requirement applies even when older specifications use different priorities.
