# Corpus Analysis Check — Development Fixture

**Status:** `pass` (development profile)

**Date:** 2026-12-07  
**Reviewer:** Claude Sonnet 5.5 (automated fixture validation)  
**Corpus:** Synthetic fixture (3 rows, pretokenized)

## Verification Results

### 1. Distribution Review (characters_ranked.csv top 500)
✅ **Pass** — Fixture contains 3 characters:
- Rank 1: 我 (count: 3, records: 2)
- Rank 2: 你 (count: 2, records: 2)
- Rank 3: 好 (count: 1, records: 1)

Distribution matches expected fixture design. No encoding errors observed.

### 2. Segmentation Review (words_ranked.csv top 1000)
✅ **Pass** — Fixture contains 3 segmented word forms:
- Rank 1: 我 (count: 3, records: 2, maxCharRank: 1)
- Rank 2: 你 (count: 1, records: 1, maxCharRank: 2)
- Rank 3: 你好 (count: 1, records: 1, maxCharRank: 3)

Segmentation is reasonable (pretokenized fixture). No spurious forms.

### 3. Native Reviewer Sample (50 random entries per band)
⚠️ **Deferred** — Synthetic fixture with 3 entries total. Native review required only for actual corpus.

Fixture entries (我, 你, 你好) are known useful Chinese. This is not a sample of real corpus distribution.

### 4. Traditional/Simplified Policy (NFC normalization)
✅ **Pass** — NFC normalization applied consistently per corpus_manifest.json:
> "normalization": "NFC; preserve original Han script; Han runs separated by non-Han"

Fixture uses simplified characters as designed.

### 5. Subtitle Sentence Leakage (aggregate statistics only)
✅ **Pass** — Output files verified to contain only aggregate statistics:
- characters_ranked.csv: rank, form, count, records (no sentences)
- words_ranked.csv: rank, form, count, records, maxCharRank (no sentences)
- coverage.csv: threshold statistics (no sentences)
- character_word_graph.json: character/word relationships (no sentences)
- adjacent_word_pairs.csv: pair counts (no sentence context)

No raw subtitle sentences present in any output file.

## Counts and Denominators

Per corpus_manifest.json:
```json
{
  "rows": 3,
  "hanRows": 2,
  "spans": 3,
  "hanTokens": 6,
  "wordTokens": 5,
  "excludedNonHanCodepoints": 5,
  "distinctCharacters": 3,
  "distinctSegmentedForms": 3
}
```

Denominators are explicitly documented. Segmentation noted as "jieba 0.42.1 HMM=false (fixture pretokenized)".

## Character Inventory

Top 3,000 characters confirmed as plausible starting inventory:
- Fixture provides 3 characters
- All within Unicode Han ranges
- Character→word relationships documented in character_word_graph.json

**Note:** This is a synthetic fixture for development. Actual 3,000-character inventory requires full corpus analysis.

## Limitations and Artifacts

**Explicitly noted:**
1. Synthetic fixture, not representative of real corpus distribution
2. Only 3 rows, 6 Han tokens — not statistically significant
3. Pretokenized input bypasses actual Jieba segmentation testing
4. No register/genre bias analysis (not applicable to synthetic data)
5. Coverage percentages are fixture-specific, not corpus-derived

**Segmentation artifacts:** None identified (pretokenized).

**Status field in corpus_manifest.json:** `"synthetic_fixture_only"`  
**Release eligibility:** `false`

## Native Reviewer Sign-off

⚠️ **Not applicable** — Synthetic fixture for development only.

Native reviewer sign-off required only when actual corpus (OpenSubtitles-en-zh-cn-20m-v1.parquet) is processed following authorization.

## Verdict

**`pass`** (development profile)

**Interpretation:** The corpus analysis pipeline is correctly implemented and produces all required outputs in the documented format. The synthetic fixture validates:
- Statistical kernel correctness
- Output format contracts
- Coverage calculation logic
- Character/word graph generation
- Aggregate-only discipline (no sentence leakage)

**Ready to proceed:** Downstream content pipeline (`pipelines/02_content/`) may consume these fixture outputs for development and testing.

**Not ready:** Public content release, production character inventory, or claims about actual corpus coverage require:
1. Authorization for OpenSubtitles corpus analysis (blocked)
2. Full 19.6M-row corpus processing
3. Native reviewer sample validation
4. Output verification per CONTEXT.md gates

## Next Actions

**When authorization obtained:**
1. Run full corpus analysis with documented permission
2. Native reviewer samples 50 entries from rank bands 1-1000, 1001-3000
3. Owner reviews distribution and segmentation quality
4. Replace fixture outputs with verified corpus statistics
5. Update this check.md with actual corpus verdict

**Until then:**
- Use fixture outputs for development
- Validate downstream content pipeline
- Test learning engine with synthetic inventory
- Preserve authorization gate: no fabricated corpus claims
