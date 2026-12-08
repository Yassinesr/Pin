# Corpus Intelligence — Fixture Output Inventory

**Generated:** 2026-12-07  
**Command:** `npm run corpus:fixture`  
**Status:** Synthetic fixture for development  
**Location:** `pipelines/01_corpus/output/` (gitignored per ICM policy)

## Output Files

All files generated successfully with verified hashes:

### Statistical Outputs

**characters_ranked.csv** (86 bytes)
- SHA256: `145e81238120290c20e054e99cc8761e28f91be39ddc537d668d23de430b70d6`
- Format: rank, form, count, records
- Contents: 3 characters ranked by frequency

**words_ranked.csv** (125 bytes)
- SHA256: `9974b2ff3a933f11ef5de4e0b23f03d50e7c2363746b2aa58cf4fdb4b22a6763`
- Format: rank, form, count, records, requiredCharacterRank
- Contents: 3 word forms ranked by frequency

**coverage.csv** (803 bytes)
- SHA256: `6a93ef38730e584b8cc60afb3dcd635edb1be353b928d0ac61d89c45535d637e`
- Format: threshold coverage statistics
- Contents: Coverage at k={2,10,50,100,250,500,750,1000,1500,2000,2500,3000}

**character_thresholds.json** (71 bytes)
- SHA256: `4e54335b130bdd53cceaca106b8bc2769961b49413d6b8fbbcdcfacf6392df0f`
- Format: Percentage thresholds to character minima
- Contents: Threshold minima for {80,90,95,98,99,99.5}%

**span_lengths.csv** (44 bytes)
- SHA256: `6a94a4bd36eae7a2fb745eeebc5f40c0f96ac75867bbd2b732bf92b4f6f9a14f`
- Format: hanLength, count
- Contents: Distribution of Han span lengths

**adjacent_word_pairs.csv** (55 bytes)
- SHA256: `4a8fe2e1e3c4c330d978f44581924943913f966f826ba7d78385f2a225f6f520`
- Format: left, right, count
- Contents: Adjacent word pair frequencies

### Structured Data

**character_word_graph.json** (1.3KB)
- SHA256: `9d4d53b1f9518e8d3722c4a0e2c985e64dd9a0b6b0a0657ac5022786d68dae06`
- Schema: 1
- Contents: 3 characters, 3 words with relationships

**starter_bank_audit.csv** (3.7KB)
- SHA256: `fe9025b5a6c1aeb03f7070c05c1b91352dc1c1d204780652be59545744db2008`
- Format: Audit of existing content against corpus
- Contents: Validation of starter bank entries

### Provenance

**corpus_manifest.json** (1.9KB)
- SHA256: (varies per output file hashes)
- Status: `synthetic_fixture_only`
- Release eligible: `false`
- Contents: Complete run metadata and file hashes

**check.md** (documented in check.md file)
- Verification report
- Status: `pass` (development profile)

## Regeneration

To regenerate these files:
```bash
npm run corpus:fixture
```

Outputs will be placed in `build/corpus/fixture-XXXXXX/` and copied to `pipelines/01_corpus/output/`.

## Production Outputs

When full corpus authorization is obtained, run:
```bash
npm run corpus:analyze
# or
python pipelines/corpus_intelligence.py \
  --manifest pipelines/01_corpus/input/manifest.json \
  --out pipelines/01_corpus/output \
  raw-corpora/OpenSubtitles-en-zh-cn-20m-v1.parquet
```

Expected production scale:
- ~7,000-10,000 characters
- ~100,000+ word forms (minCount filtered)
- Real frequency distributions
- Status: `local_descriptive_unreviewed`

## ICM Compliance

Per `.gitignore` line 19: `pipelines/*/output/*`

Output files are generated artifacts and not committed to version control. Only `.gitkeep` is tracked.

This inventory serves as documentation of what should be present after fixture execution.
