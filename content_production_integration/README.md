# Content Production Integration

**Purpose:** Bridge corpus intelligence with content authoring workflow.

**Status:** Integration complete (development profile with fixture data)

## Files

| File | Purpose | Status |
|------|---------|--------|
| `coverage_analysis.json` | Current catalog vs corpus statistics | ✅ Complete (fixture) |
| `priority_gaps.json` | High-value missing vocabulary | ✅ Complete (fixture) |
| `character_unlock_analysis.json` | Characters enabling many words | ✅ Complete (fixture) |
| `corpus_lookup_index.json` | Efficient lookup for authors | ✅ Complete (fixture) |
| `integration_guide.md` | Author workflow documentation | ✅ Complete |
| `example_demonstration.md` | Worked example walkthrough | ✅ Complete |
| `analyze_content_catalog.py` | Analysis script (automated) | ✅ Complete |

## Quick Start

### For Content Authors

1. **Read the guide:** Start with `integration_guide.md`
2. **See example:** Review `example_demonstration.md` for workflow
3. **Identify gaps:** Check `priority_gaps.json` for missing vocabulary
4. **Look up words:** Use `corpus_lookup_index.json` to validate candidates
5. **Check characters:** Use `character_unlock_analysis.json` for strategic character teaching
6. **Author content:** Add validated words to appropriate source files
7. **Verify:** Re-run analysis to confirm coverage increased

### For Developers

**Run analysis:**
```bash
cd content_production_integration
python analyze_content_catalog.py
```

**Outputs:** Updates all 4 JSON files with current catalog statistics.

**Automation:** Add to content pipeline as pre-compilation step.

## Current Status: Fixture Data

⚠️ **Important:** Corpus intelligence currently uses a 3-word synthetic fixture for development.

**What this means:**
- `priority_gaps.json` shows no gaps (fixture fully covered)
- `character_unlock_analysis.json` shows minimal data
- Coverage metrics are placeholder only
- Frequency ranks are not representative

**What works:**
- Integration architecture is complete
- Analysis script is functional
- Workflow is validated
- Ready for real corpus data

**When real corpus available:**
- Re-run `analyze_content_catalog.py`
- All files populate automatically
- Thousands of priority gaps identified
- Meaningful frequency rankings
- Real character unlock strategies

## Blocking Issue

**Corpus authorization pending:**
- See: `pipelines/01_corpus/input/manifest.json`
- Blocking: `analysis_approved: false`, `aggregate_publication_approved: false`
- Decision: `_factory/vision/02_decisions.md` D19, D33
- Action: Obtain OpenSubtitles corpus permission

**Until then:**
- Use fixture for development
- Validate pipeline integration
- Test tooling prototypes
- Design content based on pedagogical judgment

## Integration Points

### Inputs
- **Corpus data:** `pipelines/01_corpus/output/` (characters_ranked.csv, words_ranked.csv, etc.)
- **Content catalog:** `content/*.json` (all content source files)

### Outputs
- Coverage analysis (catalog vs corpus overlap)
- Priority gaps (missing high-frequency vocabulary)
- Character unlock potential (strategic teaching order)
- Lookup index (author validation tool)

### Consumers
- Content authors (manual)
- Content pipeline (`pipelines/02_content/`)
- Future tooling (CLI, web dashboard, VSCode extension)

## Workflow Summary

```
Corpus Analysis (01_corpus) 
    ↓
Content Catalog (content/*.json)
    ↓
Integration Analysis (this directory)
    ↓ outputs
Coverage, Gaps, Unlock, Lookup files
    ↓ informs
Content Authors
    ↓ create
New vocabulary entries
    ↓ added to
Content source files
    ↓ re-analyzed
Updated integration files
    ↓ track
Progress toward corpus coverage
```

## Example Usage

**Author wants to add new vocabulary:**

1. Check `priority_gaps.json`:
```json
{
  "word": "谢谢",
  "corpus_rank": 15,
  "frequency": 1240,
  "priority_score": 27.56
}
```

2. Look up in `corpus_lookup_index.json`:
```json
{
  "谢谢": {
    "in_catalog": false,
    "corpus_data": {
      "rank": 15,
      "count": 1240,
      "requiredCharacterRank": 45
    }
  }
}
```

3. Validation:
   - ✅ Not in catalog (no duplicate)
   - ✅ Rank 15 (very high frequency)
   - ✅ Char rank 45 (learnable early)
   - **Decision:** Add to catalog

4. Author content:
```json
{
  "id": "thank-you",
  "hanzi": "谢谢",
  "pinyin": "xièxie",
  "gloss": "thank you",
  "roles": ["gratitude"]
}
```

5. Add to: `content/practical_v2_runtime_source.json`

6. Re-run analysis:
```bash
python analyze_content_catalog.py
```

7. Verify in updated `coverage_analysis.json`:
```json
{
  "coverage": {
    "words_in_both": 4  // was 3, now 4
  }
}
```

## Future Enhancements

### Tooling
- **CLI lookup:** `pin-lookup 谢谢` → instant corpus stats
- **VSCode extension:** Hover over hanzi → show frequency data
- **Web dashboard:** Visual coverage progress, interactive gaps list
- **API service:** REST endpoint for programmatic access

### Data Enhancements
- Multi-corpus comparison (subtitles vs news vs social media)
- Domain-specific frequency (travel, business, academic)
- Example sentences from corpus (privacy-reviewed)
- Collocation analysis (words appearing together)
- HSK level mapping

### Workflow Automation
- Auto-suggest next vocabulary to author
- Duplicate detection (warn before adding)
- Coverage goals and progress tracking
- Content sprint planning (prioritized batches)

## Maintenance

**Update schedule:**
- After adding/editing content source files
- After corpus data updates
- Before each content compilation sprint
- When planning new content roadmap

**Commands:**
```bash
# Run analysis
cd content_production_integration
python analyze_content_catalog.py

# Check integration status
cat coverage_analysis.json | jq '.corpus_summary.corpus_status'

# View top 10 priority gaps
cat priority_gaps.json | jq '.fixture_gaps[:10]'

# Look up specific word
cat corpus_lookup_index.json | jq '.fixture_corpus_words["你好"]'
```

## Questions & Support

**Where is corpus data?**
- Current: `.worktrees/corpus-intelligence/pipelines/01_corpus/output/`
- Primary: `pipelines/01_corpus/output/` (after analysis completes)

**How to add new content sources?**
- Add filename to `analyze_content_catalog.py` in `content_files` list
- Must have structure with `senses` or `entries` array
- Each item must have `hanzi`, `pinyin`, `gloss` fields

**What if script fails?**
- Check Python version (requires 3.9+)
- Verify content files are valid JSON
- Check corpus output files exist
- Review error message for specific issue

**How to contribute?**
- Improve analysis script: `analyze_content_catalog.py`
- Enhance documentation: `integration_guide.md`
- Add tooling: CLI, web interface, VSCode extension
- Propose new integration points

## See Also

- `pipelines/01_corpus/CONTEXT.md` — Corpus analysis contract
- `pipelines/02_content/CONTEXT.md` — Content compilation contract
- `_factory/content/` — Content production rules
- `_factory/vision/02_decisions.md` — D19, D33 (corpus policy)
