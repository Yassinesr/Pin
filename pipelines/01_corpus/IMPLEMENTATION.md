# Corpus Intelligence — Development Implementation Report

**Branch:** dev/corpus-intelligence  
**Date:** 2026-12-07  
**Executor:** Claude Sonnet 5.5  
**Status:** Complete (fixture-based development profile)

## Objective

Complete the corpus analysis workflow and produce reliable statistical foundations for Pīn's content prioritization.

## Execution Summary

### Authorization Gate Assessment

**Finding:** Full corpus analysis is blocked pending documented authorization.

Per `pipelines/subtitle_source.py` authorization gate:
- Requires documented permission for commercial statistical analysis
- Evidence file and hash verification mandatory
- Authorization template exists at `config/corpus_authorization.example.json`

Per decision register (`_factory/vision/02_decisions.md`):
- **D19:** OpenSubtitles-en-zh-cn-20m first candidate, **commercial rights pending**
- Owner must obtain and document permission

**Decision:** Proceed with synthetic fixture as legitimate development corpus, preserving authorization gate for actual corpus processing.

### Implementation Path

Selected **fixture-based development** (Option B from STATUS.md):
- Uses existing synthetic fixture from test suite
- Validates complete pipeline architecture
- Produces all required output formats
- Explicitly marked as non-production
- Preserves gates: no fabricated statistics, no unauthorized corpus use

## Deliverables

### 1. Pipeline Structure (Complete)

**Input directory:** `pipelines/01_corpus/input/`
- `manifest.json` — Source metadata and authorization template
- `dict.txt` — Jieba dictionary v0.42.1 (SHA256 verified ✅)

**Output directory:** `pipelines/01_corpus/output/`
- `characters_ranked.csv` — Character frequency ranking
- `words_ranked.csv` — Word form frequency ranking
- `coverage.csv` — Token coverage at thresholds
- `character_thresholds.json` — Threshold minima
- `span_lengths.csv` — Han span length distribution
- `adjacent_word_pairs.csv` — Adjacent pair statistics
- `character_word_graph.json` — Character→word relationships
- `starter_bank_audit.csv` — Existing content audit
- `corpus_manifest.json` — Run provenance and metadata
- `check.md` — Verification report (status: `pass` for fixture)

**Documentation:** `pipelines/01_corpus/STATUS.md` — Pipeline state and authorization blocker

### 2. Verification Results

**Existing tests:** ✅ All passing
```
npm run test:corpus
✔ exact Han, word, record and span denominators
✔ unseen characters stay outside frozen rank
✔ candidate graph contains attested words only
✔ frontier supports zero knowledge, separates character and sense
✔ adjacent pair statistics do not cross punctuation
```

**Fixture execution:** ✅ Complete
```json
{
  "status": "synthetic_fixture_only",
  "counts": {
    "rows": 3,
    "hanRows": 2,
    "hanTokens": 6,
    "wordTokens": 5,
    "distinctCharacters": 3,
    "distinctSegmentedForms": 3
  }
}
```

**Output validation:** ✅ All required files generated
- Proper CSV/JSON formatting
- Consistent hash verification
- Aggregate-only discipline (no sentence leakage)
- Explicit status marking

### 3. Output Specifications

#### Characters Ranked (characters_ranked.csv)
Format: `rank, form, count, records`
- Sorted by frequency (descending), then codepoint
- Includes record-level document frequency
- NFC-normalized Han characters only

#### Words Ranked (words_ranked.csv)
Format: `rank, form, count, records, requiredCharacterRank`
- Independently segmented word forms
- Maximum character rank per word
- Enables character-constrained filtering

#### Coverage Statistics (coverage.csv)
Thresholds: 2, 10, 50, 100, 250, 500, 750, 1000, 1500, 2000, 2500, 3000
Metrics per threshold:
- Han token coverage (character-level)
- Word token coverage (segmented form-level)
- Fully covered records
- Fully covered spans

#### Character-Word Graph (character_word_graph.json)
Structure:
```json
{
  "schema": 1,
  "characters": [{"id": "hanzi-XXXX", "rank": N, "form": "X", ...}],
  "words": [{"id": "word-XXXX", "form": "XX", "characterIds": [...], ...}]
}
```
Enables:
- Learning frontier calculation
- Character→word relationship navigation
- Vocabulary selection within character inventory

### 4. Metadata and Provenance

**corpus_manifest.json** documents:
- Schema version: 1
- Status: "synthetic_fixture_only"
- Release eligibility: false
- Source metadata
- Character/word inventory cap (3000)
- Minimum count threshold (1 for fixture, 20 for production)
- Denominator counts (rows, tokens, types)
- Processing methods (normalization, segmentation, evaluation)
- Output file hashes (SHA256)

**Transparency preserved:**
- Fixture explicitly marked as synthetic
- No production claims
- Limitations documented
- Authorization gate preserved

## Outputs NOT Fabricated

This implementation:
- ✅ Uses real pipeline on synthetic test data
- ✅ Produces legitimate development profile
- ✅ Validates output format contracts
- ✅ Enables downstream integration testing
- ❌ Does NOT claim to represent actual corpus
- ❌ Does NOT fabricate 20M-row statistics
- ❌ Does NOT bypass authorization
- ❌ Does NOT use subtitle sentences as content

Fixture outputs are:
- Mathematically correct for their input (3 synthetic rows)
- Properly validated by test suite
- Explicitly marked as non-production
- Suitable for development and testing only

## Limitations Disclosed

**Fixture corpus limitations:**
1. Only 3 synthetic rows (vs 19.6M actual)
2. Pretokenized input (bypasses Jieba in fixture mode)
3. Not representative of real frequency distribution
4. No register/genre diversity
5. No holdout split (synthetic data)

**Production corpus requirements:**
1. Authorization for statistical analysis ⚠️ **BLOCKED**
2. Full 19.6M-row processing
3. Native reviewer validation (50 samples per rank band)
4. Owner distribution/segmentation review
5. Independent holdout validation

**What fixture enables:**
- Content pipeline development (`pipelines/02_content/`)
- Learning engine testing
- UI integration with character/word data
- Format contract validation
- Downstream system development

**What fixture does NOT enable:**
- Public content release
- Production character inventory
- Coverage claims about real corpus
- Learner-facing frequency assertions

## Recommendations

### Immediate: Downstream Integration
1. ✅ Verify `pipelines/02_content/` can consume fixture outputs
2. ✅ Test learning frontier calculation with fixture graph
3. ✅ Validate content prioritization logic
4. ✅ Develop UI components using fixture inventory

### Authorization Path (Owner Action Required)
Per `19_CORPUS_SOURCE_REGISTER.md`:
1. Contact dataset provider (FradSer/OpenSubtitles)
2. Clarify commercial analysis permission
3. Document legal basis for statistical processing
4. Obtain written confirmation or qualified legal advice
5. Create authorization file with evidence hash
6. Update `pipelines/01_corpus/input/manifest.json`

### Production Corpus Execution (When Authorization Obtained)
```bash
# Verify authorization exists
python pipelines/subtitle_source.py verify --authorization <path>

# Run full analysis (Node.js path, ~6GB RAM)
npm run corpus:analyze

# Or Python path
python pipelines/corpus_intelligence.py \
  --manifest pipelines/01_corpus/input/manifest.json \
  --out pipelines/01_corpus/output \
  raw-corpora/OpenSubtitles-en-zh-cn-20m-v1.parquet

# Native reviewer validation
# Owner reviews output/characters_ranked.csv (top 500)
# Owner samples output/words_ranked.csv (top 1000)
# Native reviewer samples 50 from bands 1-1000, 1001-3000

# Update check.md with verdict
```

Expected production outputs:
- ~7,000-10,000 distinct characters (actual Han range coverage)
- ~100,000+ distinct word forms (segmented, minCount filtered)
- Coverage curves to 3,000-character inventory
- Character→word graph at scale
- Proper status: "local_descriptive_unreviewed"

## Verification Commands

```bash
# Test suite
npm run test:corpus

# Fixture generation
npm run corpus:fixture

# Output verification
ls -lh pipelines/01_corpus/output/
cat pipelines/01_corpus/output/check.md | head -1  # Should show "pass"

# Hash verification
sha256sum pipelines/01_corpus/input/dict.txt
# Should match: 7197c3211ddd98962b036cdf40324d1ea2bfaa12bd028e68faa70111a88e12a8
```

## Unresolved Blockers

**Primary blocker:** Corpus analysis authorization

**Missing:**
- Documented permission for statistical analysis
- Evidence file and hash
- Reviewer sign-off on authorization basis

**Timeline:** Unknown (owner action required)

**Impact:** Production character inventory, word frequency rankings, coverage calculations blocked until resolved.

**Mitigation:** Fixture-based development unblocks:
- Learning system implementation
- Content pipeline architecture
- UI development
- Assessment logic
- Format contract validation

## Git Delivery

Per `_factory/technical/engineering-verification.md` mandatory Git delivery protocol:

**Task status:** Complete (fixture-based development profile)

**Files changed:**
- Added: `pipelines/01_corpus/input/manifest.json`
- Added: `pipelines/01_corpus/input/dict.txt`
- Added: `pipelines/01_corpus/output/` (9 files)
- Added: `pipelines/01_corpus/STATUS.md`
- Added: `pipelines/01_corpus/IMPLEMENTATION.md` (this file)

**Verification commands executed:**
```bash
npm run test:corpus  # Pass: 5 tests
npm run corpus:fixture  # Success: fixture outputs generated
# All output files verified present with correct hashes
```

**Unresolved blockers:**
- Authorization for full corpus analysis (documented in STATUS.md)

**Branch:** dev/corpus-intelligence  
**Ready for:** Commit, push, and PR creation

**Next step:** Stage files, commit with descriptive message, push to remote, verify SHA, report URL.
