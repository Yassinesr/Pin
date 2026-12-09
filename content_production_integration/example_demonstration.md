# Example Demonstration: Content Production Integration

**Date:** 2026-12-09  
**Corpus Status:** Fixture (3-word development profile)  
**Purpose:** Demonstrate lookup and validation workflow for content authoring

## Scenario

Content author wants to add 3 new practical vocabulary words based on corpus frequency analysis. Using the integration files, they will:
1. Identify high-priority gaps
2. Look up each candidate word
3. Validate frequency and dependencies
4. Decide whether to author content

---

## Step 1: Identify Priority Gaps

**Action:** Open `priority_gaps.json`

**Result (fixture data):**
```json
[]
```

**Interpretation:**  
The fixture corpus contains only 3 words (我, 你, 你好). The current content catalog already includes these basic words, so no gaps are identified in the fixture.

**With real corpus, would see:**
```json
[
  {
    "word": "谢谢",
    "corpus_rank": 15,
    "frequency": 1240,
    "required_character_rank": 45,
    "priority_score": 27.56
  },
  {
    "word": "对不起",
    "corpus_rank": 28,
    "frequency": 890,
    "required_character_rank": 120,
    "priority_score": 7.36
  },
  ...
]
```

**For this demonstration:** We'll simulate checking 3 words that would appear in a real corpus:
- 谢谢 (xièxie, "thank you")
- 对不起 (duìbuqǐ, "sorry")  
- 明天 (míngtiān, "tomorrow")

---

## Step 2: Look Up Candidate Word #1 — 谢谢

**Action:** Search `corpus_lookup_index.json` for "谢谢"

**Fixture lookup result:**
```json
{
  "谢谢": {
    "in_catalog": false,
    "corpus_data": {
      "in_corpus": false
    }
  }
}
```

**What this means (fixture):**  
Word not in fixture corpus (only 3 words exist). Cannot validate with current data.

**Simulated real corpus result:**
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

**Analysis:**
- ✅ Not in catalog — good candidate (no duplicate)
- ✅ Rank 15 — very high frequency (top 20)
- ✅ Frequency 1240 — appears often in corpus
- ✅ Required char rank 45 — characters are common (learnable early)
- **Decision:** HIGH PRIORITY — author content immediately

**Content to create:**
```json
{
  "id": "thank-you",
  "hanzi": "谢谢",
  "pinyin": "xièxie",
  "gloss": "thank you",
  "roles": ["gratitude"]
}
```

**Where to add:** `practical_v2_runtime_source.json` (practical expressions)

---

## Step 3: Look Up Candidate Word #2 — 对不起

**Action:** Search `corpus_lookup_index.json` for "对不起"

**Simulated real corpus result:**
```json
{
  "对不起": {
    "in_catalog": false,
    "corpus_data": {
      "rank": 28,
      "count": 890,
      "requiredCharacterRank": 120
    }
  }
}
```

**Analysis:**
- ✅ Not in catalog — good candidate
- ✅ Rank 28 — high frequency (top 30)
- ✅ Frequency 890 — common in corpus
- ⚠️ Required char rank 120 — requires less-common character (起)
- **Decision:** MEDIUM PRIORITY — author, but after simpler words at this frequency level

**Reasoning:**  
Word is important and frequent, but teaching it requires introducing character 起 (rank 120). Check if other rank 20-30 words have lower character requirements first.

**Content to create (second sprint):**
```json
{
  "id": "sorry",
  "hanzi": "对不起",
  "pinyin": "duìbuqǐ",
  "gloss": "sorry / excuse me",
  "roles": ["apology"]
}
```

---

## Step 4: Look Up Candidate Word #3 — 明天

**Action:** Search `corpus_lookup_index.json` for "明天"

**Simulated real corpus result:**
```json
{
  "明天": {
    "in_catalog": true,
    "pinyin": "míngtiān",
    "gloss": "tomorrow",
    "source_file": "practical_v2_runtime_source.json",
    "corpus_data": {
      "rank": 42,
      "count": 720,
      "requiredCharacterRank": 65
    }
  }
}
```

**Analysis:**
- ❌ Already in catalog — skip (would create duplicate)
- ✅ Good choice originally: rank 42, frequency 720
- **Decision:** SKIP — word already authored

**What to do:**  
Check `practical_v2_runtime_source.json` to verify entry exists and is well-formed. No new content needed.

---

## Step 5: Verify Character Dependencies

**Question:** What if we want to teach 对不起 but learner doesn't know 起 yet?

**Action:** Look up 起 in `character_unlock_analysis.json`

**Simulated result:**
```json
{
  "character": "起",
  "words_enabled": 23,
  "example_words": ["起来", "对不起", "一起", "早起", "起床"],
  "avg_word_frequency": 450
}
```

**Analysis:**
- Character 起 enables 23 corpus words
- Average frequency 450 — these are common words
- Including: 起来 (rise up), 一起 (together), 起床 (get up)

**Decision:** Teach 起 as a character unlock priority. It enables many useful words beyond just 对不起.

**Content strategy:**
1. Introduce 起 in context of simpler word first (一起 "together" — rank ~35)
2. Then teach 对不起 as second word using 起
3. Later add 起来, 起床 as learner progresses

---

## Step 6: Update Coverage Analysis

**After authoring new content:**

Run analysis:
```bash
python content_production_integration/analyze_content_catalog.py
```

**Before (fixture):**
```json
{
  "catalog_summary": {
    "total_vocabulary_entries": 254,
    "unique_word_forms": 220,
    "unique_characters": 187
  },
  "coverage": {
    "words_in_both": 3,
    "words_in_corpus_only": 0
  }
}
```

**After adding 谢谢 (simulated with real corpus):**
```json
{
  "catalog_summary": {
    "total_vocabulary_entries": 255,
    "unique_word_forms": 221,
    "unique_characters": 188
  },
  "coverage": {
    "words_in_both": 4,
    "words_in_corpus_only": 0
  }
}
```

**Verification:**
- ✅ Total entries increased by 1
- ✅ Unique word forms increased by 1
- ✅ Coverage increased (3→4 words in both)

---

## Summary

### Workflow Demonstrated

1. **Identify gaps** — Check `priority_gaps.json` for missing high-frequency words
2. **Look up candidate** — Use `corpus_lookup_index.json` to get frequency, rank, dependencies
3. **Validate** — Check if already in catalog, verify frequency justifies effort
4. **Check dependencies** — Use `character_unlock_analysis.json` for strategic character teaching
5. **Author content** — Add to appropriate source JSON file
6. **Verify** — Re-run analysis to confirm coverage increased

### Decisions Made

| Word | Rank (simulated) | Decision | Reason |
|------|---------|----------|---------|
| 谢谢 | 15 | ✅ Author now | High frequency, low char deps |
| 对不起 | 28 | ⚠️ Author later | High frequency, but char 起 needed first |
| 明天 | 42 | ❌ Skip | Already in catalog |

### Character Strategy

**High-unlock character identified:** 起 (rank 120)
- Enables 23 words including 对不起, 一起, 起床
- Strategy: teach via 一起 first, then unlock 对不起

### Actual Results with Fixture Data

**Coverage (current fixture):**
- Catalog has 254 entries covering 220 unique word forms
- Fixture corpus has only 3 words (我, 你, 你好)
- All 3 fixture words already in catalog
- No priority gaps identified (expected with 3-word fixture)

**What changes with real corpus:**
- 19.6M subtitle pairs → ~50K+ unique words
- Thousands of priority gaps
- Rich character unlock analysis
- Meaningful frequency rankings

### Usability Assessment

**What worked well:**
- JSON lookup structure is clear and queryable
- Priority scoring helps focus effort
- Character unlock analysis reveals teaching strategy
- Coverage metrics provide progress tracking

**What could improve:**
- JSON lookup is manual (need search/filter tool)
- No validation warnings for duplicate entries
- Could add "already covered by" notes for similar words
- Example sentences from corpus would help context design

**Recommended tooling:**
- CLI tool: `pin-lookup 谢谢` → instant corpus stats
- VSCode extension: hover over hanzi in JSON → show corpus data
- Web dashboard: visual coverage progress, gap prioritization

---

## Conclusion

**Integration Status:** ✅ Complete (development profile)

The corpus intelligence → content production integration is functional and usable. Content authors can:
- Identify what vocabulary is missing
- Look up frequency/priority data for candidates
- Validate decisions against corpus statistics  
- Track coverage progress over time

**Limitations with fixture data:**
- Only 3 words in corpus (not representative)
- No real gaps or priorities to discover
- Character unlock analysis minimal

**Ready for real corpus:**
Once full corpus authorization obtained and analysis run, the same integration files will automatically populate with real frequency data, enabling evidence-driven content authoring at scale.

**Next steps:**
1. Obtain corpus authorization (blocked)
2. Run full corpus analysis (19.6M rows)
3. Re-run content integration analysis
4. Begin corpus-guided content authoring sprint
5. Build CLI/web tools for easier lookup
