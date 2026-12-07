# Content Production Summary — 2026-12-07

## Objective Achievement

Prepared coherent initial content expansion addressing learner exhaustion and practical capability gaps identified in demand-driven production evidence dated 2026-12-07.

## Content Audit Findings

### Existing Coverage
- **context_frames_runtime.json**: 29 frames covering basic social encounters, beverage ordering, simple planning (今天/明天)
- **context_frames_refined.json**: 26 frames with similar coverage, adds dialogue definitions
- **starter_bank_source.json**: 80 vocabulary entries, 80 practice rows, 40 assessment rows covering basic grammar patterns

### Critical Gaps Identified
1. **No alternatives** — All existing frames are singletons, causing premature capability exhaustion after 1-2 encounters
2. **Missing practical domains** — Shopping transactions, food ordering, transportation beyond basic 去, time expressions beyond 今天/明天, conversational repair strategies
3. **No difficulty metadata** — Cannot sequence learner progression
4. **Practice/assessment separation incomplete** — contentType field absent in existing frames

## Content Authored

**File**: `content/practical_expansion_draft_v1.json`

### Statistics
- 46 new senses (lexemes/constructions)
- 24 new frames across 11 practical capabilities
- Difficulty range: beginner to intermediate
- All frames marked with:
  - `practicalCapability`: ties to specific learner need
  - `diversityGroup`: enables meaningful variation tracking
  - `contentType`: "practice" (assessment variants to follow)
  - `difficulty`: explicit beginner/intermediate classification

### Practical Capabilities Covered

| Capability | Frames | Learner Value |
|---|---|---|
| **shopping-prices** | 2 | Ask prices (多少钱), evaluate cost (太贵了) — fundamental for independent shopping |
| **shopping-requests** | 2 | Request items with quantities + measure words (两瓶水, 给我三杯咖啡) — enables actual purchase transactions |
| **food-ordering** | 2 | Order dishes (来一份), ask about food properties (辣吗) — restaurant capability beyond beverages |
| **transportation-directions** | 1 | Ask how to reach destination (怎么去X) — navigation capability |
| **plan-alternatives** | 1 | State plans with time-of-day + destination — adds meaningful variation to exhausted "plan" capability |
| **greeting-alternatives** | 3 | Time-based greetings (早上好/晚上好), conversational greeting (你好吗) — prevents exhaustion of highest-frequency social capability |
| **clarification-strategies** | 2 | Request repetition (再说一遍), request slower speech (说慢一点) — conversational repair beyond single 我不懂 |
| **decline-alternatives** | 3 | Varied declining (不用了/不能/下次吧) — multiple contexts and politeness levels |
| **agree-alternatives** | 3 | Varied agreement (没问题/行/对) — different registers and contexts |
| **thank-alternatives** | 3 | Polite thanks (谢谢您), responding to thanks (不客气/没事) — both sides of gratitude exchange |
| **apologize-alternatives** | 1 | Mild apology (不好意思) — appropriate for minor interruptions |

### Quality Standards Met

✓ Meaningful practical objectives defined for each capability  
✓ Natural Mandarin with accurate interpretations  
✓ Appropriate difficulty classification  
✓ Meaningful alternatives via slot substitution (not superficial)  
✓ Distinct diversity groups prevent duplicate counting  
✓ Practice/assessment family separation (all marked "practice")  
✓ Audio script requirements documented with voice role assignments  
✓ Asset placeholders provided  
✓ All content explicitly marked `status: "draft"` and `reviewStatus.allEntitiesDraft: true`  

### Audio Requirements

**Recording needed**: 23 script entries with 3-9 variants each = approximately 50+ individual recordings

**Voice roles**:
- Role A (primary): Customer/speaker making requests, asking questions, social interactions
- Role B (secondary): Responding to thanks

**Format specifications**:
- MP3, 44.1kHz sample rate, 128kbps bitrate, normalized

**Asset placeholders**: 15 placeholder filenames provided for initial integration testing

## Linguistic Review Status

**Current state**: All 46 senses and 24 frames are DRAFT and require native linguistic review.

**Review mechanism**: Hash-bound CSV queue process exists (from `scripts/compile_starter.mjs` line 65-67). Will generate 70+ review queue entries (46 senses + 24 frames + audio scripts).

**Blockers**:
- No human linguistic review completed
- No audio assets recorded or approved
- Content has NOT been run through frame compiler yet

**Next step**: Compile with existing frame compiler to generate review queue, then submit to native reviewer.

## Content Compiler Verification

**Existing tooling identified**:
- Frame compiler: `scripts/compile_starter.mjs` (for starter bank)
- Context compiler: `scripts/compile_contexts_refined.mjs` (for context frames)
- Tests: `tests/starter_bank.test.mjs`, `tests/context_refined.test.mjs`

**Compilation status**: NOT YET COMPILED. This is source content only.

**Recommended next step**: Adapt existing context frame compiler or create new compilation script for practical_expansion_draft_v1.json following the established pattern (compile → generate review queue CSV → native review → approve → integrate).

## Gaps Remaining

### Still missing (lower priority, out of scope for this production cycle):
- Transportation ticket purchase transactions (identified but not authored)
- Clock time expressions (三点, 下午两点半)
- Duration expressions (一个小时, 两天)
- Everyday literacy (signs, labels, written notices)
- Preference with reasons (因为...所以 constructions)
- Quantity contexts with broader measure word coverage beyond 瓶/杯/份

### Follow-up work needed:
1. Create assessment family variants (separate from practice family)
2. Add guided construction exercises for measure word + quantity patterns
3. Add changed-context application frames once these are established
4. Consider audio-first listening comprehension variants
5. Corpus statistics integration once available

## Delivery Checklist

- [x] Read governing criterion and product vision
- [x] Audit existing content collection
- [x] Identify coverage gaps vs. learner needs
- [x] Author meaningful alternatives with practical objectives
- [x] Natural Mandarin + accurate interpretation
- [x] Difficulty metadata added
- [x] ContentType classification added
- [x] Audio script requirements documented
- [x] Asset placeholders provided
- [x] All content marked DRAFT (no fabricated approval)
- [ ] Compile with frame compiler (blocked: need to run compilation script)
- [ ] Run content tests (blocked: need compiled output)
- [ ] Generate linguistic review queue CSV (blocked: need compilation)
- [ ] Human linguistic review (blocked: need review queue)
- [ ] Audio recording (blocked: need approved scripts)
- [ ] Runtime catalog integration (blocked: need approved + compiled content)

## Git Delivery

Branch: `dev/context-content` (based on remote main)  
Files created:
- `content/practical_expansion_draft_v1.json` (source content, 46 senses, 24 frames)
- `content/PRODUCTION_SUMMARY_2026-12-07.md` (this document)

Commit and push pending per engineering verification protocol.

## Recommendations

1. **Immediate**: Run existing context frame compiler against practical_expansion_draft_v1.json to validate schema compliance and generate review queue
2. **Before soft launch**: Complete native linguistic review of all 70 entities, record and approve audio assets
3. **Integration**: learning-core agent to handle safe catalog integration once content is approved
4. **Future production**: Establish continuous content production workflow with regular linguistic review cycles to prevent learner exhaustion recurrence
