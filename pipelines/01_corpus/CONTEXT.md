# 01_corpus — Corpus Analysis Pipeline

One job: Transform raw bilingual subtitle corpus into ranked character/word statistics and language graph.

## Inputs

### Reference (every run)
- `references/19_CORPUS_SOURCE_REGISTER.md` (source identity, rights, chain-of-title caveat)
- `references/32_ADAPTIVE_CORPUS_FOUNDATION.md` (this pipeline's method and gates)
- `../../_factory/vision/02_decisions.md` (D03, D04, D19, D33, D38 establish corpus policy)

### Read by the commands (this run)
- `../../raw-corpora/OpenSubtitles-en-zh-cn-20m-v1.parquet` (19,628,420 rows, owner-local, gitignored)
- `input/dict.txt` (Jieba dictionary, SHA256: 7197c3211ddd98962b036cdf40324d1ea2bfaa12bd028e68faa70111a88e12a8)
- `input/manifest.json` (source provenance, expected row count, file hashes, permissions evidence)

**Do NOT load:** Raw corpus rows as content; other pipelines; full docs/ directory; `references/32_CORPUS_FRONTIER.md` and `references/32_SUBTITLE_CENSUS.md` (the separate Node frontier and census prototypes; read only when the owner asks for those runs); `../../_factory/content/frequency-lexicon.md` (coverage method background, implemented by the script)

## Process

All commands run from the repository root.

1. **Verify source integrity** (GATE: must pass before analysis). Stop unless the owner has placed `input/manifest.json` with:
   - source: "FradSer/OpenSubtitles-en-zh-cn-20m"
   - revision: "41f084d8b7e481d376ecfede6b4ab815272e62ac"
   - expected_rows (or rows): 19628420
   - files: exact SHA256 per Parquet file name
   - permission_evidence_sha256 and tokenizer_dictionary_sha256 (64 hex characters each)
   - review_date, reviewer, analysis_approved: true

   Never create, edit or set a flag in this manifest. Under D39 the run needs analysis approval only. `aggregate_publication_approved` is optional; the script copies it into `corpus_manifest.json` as `publication_approved` and never publishes.

2. **Check the tooling:** `python -m unittest discover -s tests -p test_corpus_intelligence.py` (the end-to-end test skips unless `requirements-corpus.txt` is installed; install it before step 3 anyway)

3. **Run aggregate-only analysis** into a new folder; the script refuses an existing one before it reads anything:
   ```powershell
   python pipelines/corpus_intelligence.py --manifest pipelines/01_corpus/input/manifest.json --dictionary pipelines/01_corpus/input/dict.txt --out build/corpus/full-analysis-YYYYMMDD raw-corpora/OpenSubtitles-en-zh-cn-20m-v1.parquet
   ```

## Outputs

- `characters_ranked.csv`, `words_ranked.csv`, `coverage.csv`, `characters_top_3000.json`, `words_within_3000.json`, `character_word_graph.json`, `corpus_manifest.json` -> `../../build/corpus/full-analysis-*/`

One folder per run, gitignored: under D38 aggregate outputs stay local in `build/corpus/`. People prioritizing content for [../02_content/CONTEXT.md](../02_content/CONTEXT.md) read them once this check passes; no 02_content command reads them.

## Check

**Gate: Owner + Native Reviewer**

1. Owner reviews the run folder's `characters_ranked.csv` top 500: Does distribution match expectations? Any encoding errors?
2. Owner samples `words_ranked.csv` top 1000: Reasonable segmentation? Missing/spurious forms?
3. Native reviewer samples 50 random entries from each rank band (1-1000, 1001-3000): Are these actually useful recurring Chinese?
4. Check traditional/simplified policy: Is NFC normalization applied consistently?
5. Verify no raw subtitle sentences leaked into output (only aggregate statistics)
6. `corpus_manifest.json` shows `publication_approved: false` unless the owner approved publication; nothing leaves `build/corpus/` either way (D38)

**Pass criteria:** 
- Counts/denominators documented
- Segmentation artifacts identified and noted
- Top 3,000 characters confirmed as plausible starting inventory
- Native reviewer signs off on sample quality
- Write `output/check.md` with verdict: `pass` or `fail: <reason>`

**On fail:** Fix corpus pipeline, re-run, re-review. Do not proceed to content production with unreviewed statistics.

## Status

Run `python3 -I <icm-operator>/scripts/icm.py status` from the repository root, where `<icm-operator>` is the icm-operator skill's folder:
- `input/manifest.json` missing → blocked on the owner
- a `build/corpus/full-analysis-*/` folder with `corpus_manifest.json` → analysis complete
- `output/check.md` first line is `pass` → gate passed, may proceed to 02_content
- Otherwise → blocked

## Dependencies

- Python >=3.13
- jieba==0.42.1, pyarrow==19.0.1 (see `requirements-corpus.txt`)
- Windows: UTF-8 explicit encoding
- ~1GB disk for output, ~1GB RAM during streaming analysis

## Notes

- Executable scripts at root: `pipelines/corpus_intelligence.py` (this pipeline), `pipelines/analyze_corpus.mjs` (Node frontier; `npm run corpus:fixture` writes `build/corpus/fixture-*/`, which is not this stage's output), `pipelines/subtitle_census.py`
- Census and Node frontier are separate research prototypes with different normalization/segmentation. Do not conflate their outputs or bypass this primary pipeline's gates.
- The 3,000-character inventory is a **statistical starting point**, not a learner prerequisite or proficiency claim.
- Subtitle dialogue is not spontaneous speech; register/genre bias requires eventual validation with broader corpora.
