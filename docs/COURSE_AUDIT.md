# Pīn course and speech audit · 12 December 2026

The GitHub inventory below records each remote head, its tracked file count and files changed from its merge base with the speaking release. Matching a branch name does not imply that its changes were merged.

| Branch | Commit | Files | Changed paths |
|---|---|---:|---:|
| archive/legacy-before-greenfield-2026-12-04 | 8317a63d8f | 132 | 0 |
| claude/awesome-newton-oh3g84 | dda2c5cf8c | 395 | 114 |
| claude/gracious-goodall-lpohhn | cc7d356e45 | 346 | 0 |
| codex/everyday-speaking | c4862a177e | 628 | 0 |
| codex/trust-and-review | 783332bf85 | 125 | 0 |
| content/practical-v2-corrections | 2f117a8695 | 341 | 44 |
| context-content-candidate | f702d39732 | 125 | 0 |
| corpus-frontier-candidate | 33fdb69f17 | 104 | 0 |
| dev/adaptive-intelligence | f64850edde | 310 | 9 |
| dev/adaptive-learning-completion | 89923a365d | 337 | 0 |
| dev/consolidated-learner-experience | 2dd9acb99a | 313 | 0 |
| dev/context-content | 2b97be9354 | 307 | 6 |
| dev/corpus-informed-runtime | 1f5ef28a22 | 330 | 0 |
| dev/corpus-intelligence | 9f32a9a95a | 310 | 10 |
| dev/knowledge-driven-practice | 527e9dfe6a | 305 | 0 |
| dev/manual-adaptive-integration | 527d164dcd | 305 | 0 |
| dev/practical-content-integration | 9f546d9c23 | 312 | 0 |
| dev/product-experience | ffbc6ca8a4 | 302 | 1 |
| dev/softlaunch-experience | 8b021bb5cd | 351 | 57 |
| dev/ui-redesign | 269beabb23 | 330 | 30 |
| dev/ui-redesign-fixes | 112320df0b | 308 | 8 |
| fix/hill-climb-routing-cleanup | 390873af05 | 304 | 13 |
| fsrs-6.0.1-candidate | e1e45a34b9 | 90 | 0 |
| learning-system-v2-candidate | fa1fca65b1 | 129 | 0 |
| main | be6a599170 | 346 | 0 |
| reconstruct-candidate | a926833598 | 119 | 0 |
| research/hsk-frequency-mapping | cf386a9d6f | 347 | 10 |
| review/corpus-informed-content | 93b4f8844c | 325 | 11 |
| review/native-content-2026-12-10 | 10dd17f709 | 321 | 8 |
| starter-content-draft | 5e8b0bb6c7 | 95 | 0 |
| subtitle-census-research | 5ea49bb4d5 | 98 | 0 |
| unified-runtime-candidate | b9386e8fc0 | 160 | 0 |

## Inputs and limits

- Research snapshot cf386a9 provides character and word counts. It references 19,628,420 records. The original parquet is not tracked. Frequency ranks do not establish word difficulty, sense, naturalness or instructional coverage.
- The pre-greenfield archive supplies the CC-CEDICT adaptation, Vosk browser code and Mandarin model. See resources/CREDITS.md and apps/web/mandarin/NOTICE.txt. The account, practice, review and evidence code remains on the Everyday lineage.
- Native review branch 10dd17f inventories earlier content. New dictionary distractors and generated clips require their own quality check. Current counts and selection criteria are reproducible with npm ci and npm run build.
- The searchable dictionary joins ranked entries with required character rank up to 3,000 to the legacy dictionary. The smaller active set also filters by document frequency, word length and dictionary metadata. It removes duplicate starter words. Dictionary examples are shown only where an authored line uses the word.
- Coverage gaps in Hanzi Writer Data 2.0.1 are 琌 硂 璶 蟿 穦 碞 蟽 笵. No substitute glyphs or fabricated stroke orders.
- Choose the initial difficulty or run a short, unscored calibration. The check adapts a second probe per skill. Listening is available with the private audio pack. Mixed practice updates each skill after six responses at its current band. This is provisional placement, not certification.

## Speech testing

Run tests/speaking.py and tests/placement_voice.py with the generated private edition and a Chromium executable in CHROMIUM_PATH. The portable edition embeds the local model and its notices. Hosted versions load it from the same origin. Generated speech remains in the private edition. Speech recognition can mishear fluent Mandarin and does not establish phonetic accuracy. Do not use it for scored mastery. Compare recordings manually if there is uncertainty. The dialogue router supports sixteen situations and can abstain.

For launch, check Safari and Chrome on physical devices, supported audio formats, memory pressure, denied permission, interruption during recording, and backgrounding. Evaluate pitch movement and recognition against Mandarin-speaker ratings before adding automated tone grades.
