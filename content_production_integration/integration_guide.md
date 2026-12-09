# Content Production Integration Guide

**Purpose:** Connect corpus intelligence (frequency statistics, character relationships) to content authoring workflow.

**Status:** Development profile — using fixture corpus data until full corpus authorization obtained.

## Overview

This integration provides content authors with corpus-driven data to prioritize vocabulary selection and validate content decisions against actual language usage patterns.

## Files Generated

### 1. `coverage_analysis.json`
**What it contains:**
- Current catalog statistics (vocabulary entries, unique words, unique characters)
- Corpus statistics (ranked words and characters from corpus intelligence)
- Coverage metrics: words/characters in both, catalog-only, corpus-only
- Overlap details with specific word lists

**How to use:**
- Check `catalog_summary.unique_word_forms` to see current content size
- Review `coverage.words_in_corpus_only` to identify missing high-frequency vocabulary
- Use `overlap_details.covered_words` to verify existing content aligns with corpus

### 2. `priority_gaps.json`
**What it contains:**
- High-value vocabulary missing from current catalog
- Each gap includes:
  - `word`: the Chinese word form
  - `corpus_rank`: frequency rank in corpus
  - `frequency`: occurrence count
  - `required_character_rank`: highest-ranked character needed
  - `priority_score`: calculated priority (high = author first)

**How to use:**
- Sort by `priority_score` (already sorted in file)
- Focus on gaps where `required_character_rank` is low (characters already known)
- Use this list to guide next content authoring sprint

**Example workflow:**
```
1. Open priority_gaps.json
2. Find top 10 words with required_character_rank < 100
3. For each word, design a practical sense/context frame
4. Add to appropriate content source file
5. Re-run analysis to update gaps
```

### 3. `character_unlock_analysis.json`
**What it contains:**
- Characters not yet in catalog but high-impact for unlocking new vocabulary
- Each character includes:
  - `character`: the Han character
  - `words_enabled`: count of corpus words using this character
  - `example_words`: sample words this character enables
  - `avg_word_frequency`: average frequency of enabled words

**How to use:**
- Identify characters that unlock many high-frequency words
- Prioritize teaching characters with high `words_enabled` × `avg_word_frequency`
- Design content that introduces these characters in natural contexts
- Balance unlock potential with pedagogical progression

**Strategy:**
- Early content: focus on characters that enable 5+ common words each
- Use example_words to find natural teaching contexts
- Avoid orphan characters (enable <2 words in corpus)

### 4. `corpus_lookup_index.json`
**What it contains:**
- Comprehensive lookup table: word → corpus statistics + catalog info
- For catalog words: pinyin, gloss, source file, corpus rank/frequency
- For corpus-only words: rank, frequency, character requirements

**How to use as a content author:**

#### Looking up a candidate word:
```json
// If word is in catalog:
"你好": {
  "in_catalog": true,
  "pinyin": "nǐ hǎo",
  "gloss": "hello",
  "source_file": "starter_bank_source.json",
  "corpus_data": {
    "rank": 3,
    "count": 142,
    "requiredCharacterRank": 2
  }
}

// If word is corpus-only (not yet in catalog):
"谢谢": {
  "in_catalog": false,
  "corpus_data": {
    "rank": 8,
    "count": 523,
    "requiredCharacterRank": 15
  }
}
```

#### Workflow:
1. **Brainstorming phase:** Think of a word to teach
2. **Lookup:** Search for word in `corpus_lookup_index.json`
3. **Validate:** Check `corpus_data.rank` — is it frequent enough?
4. **Check dependencies:** Is `requiredCharacterRank` appropriate for target learner level?
5. **Avoid duplicates:** If `in_catalog: true`, word already exists (see source_file)
6. **Author content:** If validated, create sense entry with example contexts

## Content Authoring Workflow

### Step 1: Identify Content Gap
- Review `priority_gaps.json` for high-priority missing words
- OR review `character_unlock_analysis.json` for strategic character additions
- OR use domain expertise to propose new vocabulary

### Step 2: Validate Candidate
- Lookup word in `corpus_lookup_index.json`
- Verify it exists in corpus (has frequency data)
- Check frequency rank (top 1000 = very common, top 5000 = common)
- Verify character dependencies are appropriate

### Step 3: Author Content
- Add entry to appropriate source file:
  - `starter_bank_source.json` — foundational vocabulary
  - `practical_v2_runtime_source.json` — practical situational senses
  - `context_frames_*.json` — context frames and examples
- Include: `id`, `hanzi`, `pinyin`, `gloss`, examples if applicable

### Step 4: Verify Integration
- Re-run analysis: `python analyze_content_catalog.py`
- Check updated `coverage_analysis.json` to confirm word now covered
- Review updated `priority_gaps.json` to see new priorities

### Step 5: Compile and Deploy
Follow existing content pipeline:
```
content/*.json → pipelines/02_content/ → compilation → _releases/
```

## Interface Requirements

### For manual authoring (current):
- Text editor + JSON files
- Python 3 to run analysis
- Access to lookup files for validation

### For future tooling:
**Recommended interactive tool:**
- Input: candidate word
- Output: instant lookup (frequency, rank, character deps, examples)
- Validation: check if word already in catalog
- Quick-add: generate JSON entry template

**Prototype specification:**
```python
def lookup_word(word: str) -> Dict:
    """
    Returns:
      - in_catalog: bool
      - corpus_rank: int | None
      - frequency: int | None
      - required_char_rank: int | None
      - existing_source: str | None (if in catalog)
      - recommendation: "add" | "skip" | "review"
    """
```

Could be:
- CLI tool: `pin-corpus lookup 谢谢`
- Web interface: search box + results panel
- IDE plugin: VSCode extension for JSON authoring

## Important Notes

### Current Corpus Status: Fixture Only
The corpus data currently comes from a **3-row synthetic fixture** for development purposes. Statistics are not representative of real language usage.

**Implications:**
- `priority_gaps.json` will show minimal gaps (fixture has only 3 words)
- `character_unlock_analysis.json` will show minimal characters
- Frequency ranks are placeholder only

**When full corpus available:**
- Re-run `analyze_content_catalog.py` with real corpus outputs
- All integration files will update automatically
- Priority gaps will reflect actual high-frequency missing vocabulary
- Character unlock analysis will show real impact

### Corpus Authorization Gate
Per `pipelines/01_corpus/CONTEXT.md`, full corpus analysis blocked pending:
- Authorization from OpenSubtitles corpus owner
- Native reviewer validation
- Permission evidence documentation

**Do not:** Make corpus claims or publish corpus-derived content until gate passed.

**Do:** Use fixture outputs for development, pipeline validation, tooling prototypes.

## Verification Checklist

Before authoring content based on corpus data:
- [ ] Confirm corpus status in `coverage_analysis.json`
- [ ] If fixture data, understand limitations
- [ ] Validate candidate words exist in lookup index
- [ ] Check frequency is non-zero
- [ ] Verify character dependencies make sense
- [ ] Check word not already in catalog
- [ ] Add content to appropriate source file
- [ ] Re-run analysis to verify integration

## Example Demonstration

See `example_demonstration.md` for a worked example:
- 3 priority gap words selected
- Lookup procedure for each
- Validation results
- Decision to author or skip

## Future Enhancements

**When real corpus available:**
- Multi-corpus comparison (subtitles vs. news vs. social media)
- Domain-specific frequency (travel, business, academic)
- Character→word graph visualization
- Automated content suggestions based on learner progress

**Tool ideas:**
- Interactive lookup CLI
- VSCode extension for inline validation
- Content authoring assistant (AI-powered)
- Coverage dashboard (visual progress tracking)

## Questions & Support

**Where is corpus data?**
- Input: `pipelines/01_corpus/input/manifest.json`
- Outputs: `pipelines/01_corpus/output/*.csv, *.json`
- Worktree copy: `.worktrees/corpus-intelligence/pipelines/01_corpus/output/`

**How often to re-run analysis?**
- After adding/editing content source files
- After corpus data updates
- Before each content compilation sprint

**What if a word isn't in corpus?**
- Domain-specific vocabulary may be missing from subtitle corpus
- Use judgment: if pedagogically necessary, add it
- Note in content that it's specialty/low-frequency
- Consider alternative corpus sources for validation

**How to contribute new integration ideas?**
- Document in `_factory/content/` as content policy
- Prototype in `content_production_integration/`
- Validate with actual authoring workflow
- Update this guide with new procedures
