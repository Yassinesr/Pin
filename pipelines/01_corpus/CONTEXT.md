# 01_corpus — Corpus Analysis Pipeline

One job: Transform raw bilingual subtitle corpus into ranked character/word statistics and language graph.

## Inputs

### Working (this run)
- `../../raw-corpora/OpenSubtitles-en-zh-cn-20m-v1.parquet` (19,628,420 rows, root directory)
- `input/dict.txt` (Jieba dictionary, SHA256: 7197c3211ddd98962b036cdf40324d1ea2bfaa12bd028e68faa70111a88e12a8). Not committed: it is byte-identical to `jieba/dict.txt` in the pinned `jieba==0.42.1` package. Copy it from there: `python -c "import jieba,os;print(os.path.join(os.path.dirname(jieba.__file__),'dict.txt'))"`
- `input/manifest.json` (source provenance, expected row count, file hashes, permissions evidence)

### Reference (every run)
- `references/corpus-foundation.md` (from docs/32_ADAPTIVE_CORPUS_FOUNDATION.md)
- `references/corpus-source-register.md` (from docs/19_CORPUS_SOURCE_REGISTER.md)
- `references/frequency-lexicon.md` (from docs/05_FREQUENCY_LEXICON.md)
- `../../_factory/vision/02_decisions.md` (D03, D04, D19, D33 establish corpus policy)

**Do NOT load:** Raw corpus rows as content; other pipelines; full docs/ directory

## Process

1. **Verify source integrity** (GATE: must pass before analysis)
   ```powershell
   # Owner: verify manifest.json exists with:
   # - source: "FradSer/OpenSubtitles-en-zh-cn-20m"
   # - revision: "41f084d8b7e481d376ecfede6b4ab815272e62ac"
   # - expected_rows: 19628420
   # - files[].sha256: exact hash per file
   # - permission_evidence_sha256: documented evidence
   # - review_date, reviewer, analysis_approved: true, aggregate_publication_approved: true
   ```

2. **Run aggregate-only analysis**
   ```powershell
   python pipelines/corpus_intelligence.py --manifest pipelines/01_corpus/input/manifest.json --out pipelines/01_corpus/output raw-corpora/OpenSubtitles-en-zh-cn-20m-v1.parquet
   
   # Or with Node prototype (fixture mode):
   npm run corpus:fixture
   # Or full analysis:
   npm run corpus:analyze
   ```

3. **Outputs generated:**
   - `output/characters_ranked.csv` — Han characters by frequency
   - `output/words_ranked.csv` — Segmented word forms by frequency
   - `output/coverage.csv` — Token coverage at thresholds
   - `output/characters_top_3000.json` — Top 3,000 characters for initial inventory
   - `output/words_within_3000.json` — Word forms composed of top-3000 characters
   - `output/character_word_graph.json` — Character→word relationships
   - `output/corpus_manifest.json` — Run provenance (tokenizer, counts, hashes)

## Outputs

All files to `output/` as listed above. These become inputs to [../02_content/CONTEXT.md](../02_content/CONTEXT.md) for prioritization.

## Check

**Gate: Owner + Native Reviewer**

1. Owner reviews `characters_ranked.csv` top 500: Does distribution match expectations? Any encoding errors?
2. Owner samples `words_ranked.csv` top 1000: Reasonable segmentation? Missing/spurious forms?
3. Native reviewer samples 50 random entries from each rank band (1-1000, 1001-3000): Are these actually useful recurring Chinese?
4. Check traditional/simplified policy: Is NFC normalization applied consistently?
5. Verify no raw subtitle sentences leaked into output (only aggregate statistics)

**Pass criteria:** 
- Counts/denominators documented
- Segmentation artifacts identified and noted
- Top 3,000 characters confirmed as plausible starting inventory
- Native reviewer signs off on sample quality
- Write `output/check.md` with verdict: `pass` or `fail: <reason>`

**On fail:** Fix corpus pipeline, re-run, re-review. Do not proceed to content production with unreviewed statistics.

## Status

Determine status by checking:
- `input/manifest.json` exists with approval flags → ready to run
- `output/characters_ranked.csv` exists → analysis complete
- `output/check.md` first line is `pass` → gate passed, may proceed to 02_content
- Otherwise → blocked

## Dependencies

- Python >=3.13
- jieba==0.42.1, pyarrow==19.0.1 (see `requirements-corpus.txt`)
- Windows: UTF-8 explicit encoding
- ~1GB disk for output, ~1GB RAM during streaming analysis

## Notes

- Executable scripts at root: `pipelines/corpus_intelligence.py`, `pipelines/analyze_corpus.mjs`, `pipelines/subtitle_census.py`
- Census and Node frontier are separate research prototypes with different normalization/segmentation. Do not conflate their outputs or bypass this primary pipeline's gates.
- The 3,000-character inventory is a **statistical starting point**, not a learner prerequisite or proficiency claim.
- Subtitle dialogue is not spontaneous speech; register/genre bias requires eventual validation with broader corpora.
