# Plan Alternatives Content Production Report

**Status:** Draft content ready for linguistic review  
**Date:** 2026-12-07  
**Diversity Group:** plan-alternatives  
**Branch:** dev/context-content  

## Governing Criterion Assessment

**Previously inaccessible:** Learners with existing knowledge of basic time words (明天, 今天) and desire modal (想) could only practice expressing plans in the narrow domain of "going to drink beverages at destinations" (2 existing frames with limited slot substitution).

**Newly accessible:** Learners can now express practical future plans across authentic everyday contexts:
- Weekend leisure intentions (休息)
- Meeting time coordination (可以...见)
- Joint activity proposals (一起看电影)
- Work obligation statements (得准备文件)
- Social meeting arrangements with varied relationships (见朋友/同事/同学)

**Mechanism:** The 5 new frames introduce:
1. Weekend/specific time expressions (周末, 星期六, 晚上, 下午)
2. Modal variety beyond 想 (可以, 得, 需要, 打算)
3. Social activities (休息, 见, 看电影, 准备)
4. Manner expressions (一起)
5. Social role distinctions (朋友, 同事, 同学)
6. Work-related vocabulary (文件, 材料, 工作)

Each frame provides meaningful alternatives that change context (not just substituting tea for coffee), enabling transfer to genuinely different situations.

**Evidence:** Current material supports practice and guided construction only. Independent transfer evidence would require:
- Delayed retrieval tests with these frames
- Application in unfamiliar contexts not seen in practice
- Productive use with novel time/person/activity combinations

**Safeguards:**
- All content marked as `draft` and `needsReview: true`
- Hash-binding required before production use
- Native speaker linguistic review mandated
- No audio generation (requirements specified only)
- Separate practice/assessment families maintained
- No automatic approval or fabricated mastery claims

## Content Coverage

### Frames Authored: 5

1. **weekend-plan-rest** (beginner)
   - Context: Basic weekend intentions
   - Pattern: time + 想 + activity
   - Example: 我周末想休息。

2. **meeting-arrangement** (beginner)
   - Context: Flexible meeting time proposal
   - Pattern: modal + compound time + action
   - Example: 我们可以明天晚上见。

3. **weekend-activity-together** (intermediate)
   - Context: Joint leisure activity
   - Pattern: time-fronting + modal + 一起 + activity
   - Example: 周末我们可以一起看电影。

4. **work-obligation-plan** (intermediate)
   - Context: Work obligation statement
   - Pattern: time + 得 + action + object
   - Example: 我明天得准备文件。

5. **meeting-person-plan** (intermediate, slotted)
   - Context: Meeting arrangements with varied relationships
   - Pattern: time + 想 + 见 + $person
   - Slot values: 朋友, 同事, 同学
   - Example: 我明天想见朋友。

### Practice Variants: 5
- Each frame has at least one practice variant
- Alternatives test genuine comprehension (not just slot swaps)
- Difficulty marked: 2 beginner, 3 intermediate

### Assessment Variants: 5
- Separate family from practice (no exact duplicates)
- Changed subjects, times, or objects to test transfer
- Maintained within difficulty level

### Linguistic Coverage

**New Time Expressions:** 周末, 星期六, 晚上, 下午 (beyond existing 明天, 今天)

**New Modals:** 可以, 得, 需要, 打算, 可能 (beyond existing 想)

**New Activities:** 休息, 见, 工作, 看, 准备, 安排

**New Vocabulary Domains:**
- Leisure: 电影, 周末
- Work: 文件, 材料, 工作, 会议
- Social: 一起, 朋友, 同事, 同学

**Constructions:**
- Time-fronting patterns
- Compound time expressions (明天晚上)
- Manner adverbs (一起)
- Modal obligation vs. possibility distinctions
- Verb-object compounds

## Quality Standards Applied

### Natural Mandarin
- Consulted existing starter bank patterns
- Used common collocations (准备文件, 看电影, 周末休息)
- Applied appropriate modals for context (得 for obligation, 可以 for possibility)
- Included register-appropriate vocabulary

**Provisional:** Requires native speaker verification for:
- Collocation naturalness
- Modal appropriateness in each context
- Register matching (casual social vs. work coordination)
- Alternative plausibility

### Meaningful Alternatives
Each frame's alternatives change substantive meaning:
- Different time specificity (周末 → 星期六)
- Different activities (休息 → 工作)
- Different modals (想 → 得)
- Different subjects (我 → 我们)

**Not included:** Superficial substitutions that don't change practical capability.

### Difficulty Progression
- **Beginner:** Simple time + modal + activity patterns
- **Intermediate:** Compound time, manner adverbs, work vocabulary, slot-based role distinctions

Progression based on:
- Syntactic complexity
- Vocabulary familiarity (weekend leisure vs. work contexts)
- Modal distinctions (desire vs. obligation)

### Context Diversity
Spans multiple practical domains:
- Weekend leisure planning
- Social coordination
- Work obligations
- Mixed formal/casual registers

Avoids:
- Arbitrary sentence generation
- Over-concentration in one scenario
- Multiple frames doing the same communicative job

## Audio Requirements (Specification Only)

Each frame specifies:
- **Voice roles:** neutral, friendly, formal as appropriate
- **Context:** casual plan announcement, coordination conversation, work coordination
- **Pace:** moderate throughout
- **Recording:** NOT PERFORMED (owner-managed, requires text freeze + pronunciation review)

Placeholders ready for future audio pipeline integration.

## Gaps and Limitations

### Explicit Gaps
1. **No corpus statistics:** Vocabulary selection based on provisional utility judgments, not verified frequency/coverage data
2. **No linguistic review:** All material is draft awaiting native speaker attestation
3. **Limited slot exploration:** Only one slotted frame (meeting-person-plan); others use fixed expressions
4. **No dialogue composition:** All frames are single utterances
5. **Time expression coverage incomplete:** No days of week beyond Saturday, no specific clock times

### Design Limitations
1. **Practice only:** Content supports guided practice, not independent evidence
2. **No automatic assessment generation:** Assessment variants hand-authored
3. **Difficulty not validated:** Beginner/intermediate labels are provisional
4. **No integration testing:** Runtime catalog integration pending

### Intentional Exclusions
1. **No subtitled dialogue:** All original authored material
2. **No synthetic review:** All entries marked needsReview
3. **No audio files:** Requirements specified, generation deferred
4. **No automatic publication:** Explicit draft status

## Review Requirements

### Linguistic Review Scope
1. **Naturalness:** Do native speakers actually say these sentences?
2. **Collocation accuracy:** Are 准备文件, 看电影, 周末休息 natural combinations?
3. **Modal appropriateness:** Is 得 vs 可以 vs 想 usage appropriate for each context?
4. **Register:** Do casual/work contexts use appropriate language level?
5. **Alternative plausibility:** Are the practice/assessment alternatives genuinely distinct and meaningful?
6. **Translation accuracy:** Do English interpretations capture Mandarin meaning?

### Review Process
1. Generate hash-bound review queue (per existing pipeline)
2. Native reviewer examines each sense + frame
3. Approve/reject with attestation
4. Document any systematic issues
5. Revise and re-review if needed
6. Version-bind approvals with SHA-256

### Approval Gate
**Before production use:**
- ✗ Native speaker linguistic review
- ✗ Hash-binding to reviewed content
- ✗ Audio recording and pronunciation review
- ✗ Integration with learning-core catalog
- ✗ Testing with varied learner profiles

## File Locations

**Source:**
- `/content/plan_alternatives_draft.json` — Hand-authored frames, senses, variants

**Documentation:**
- `/content/PLAN_ALTERNATIVES_PRODUCTION.md` — This report

**Next Steps:**
- Compile with existing context pipeline scripts
- Generate review queue
- Submit for linguistic review
- Address review feedback
- Integrate approved content

## Tests Required

### Content Validation
- [ ] ID uniqueness across all frames
- [ ] Sense references resolve correctly
- [ ] Slot values match declared roles
- [ ] Practice/assessment family separation
- [ ] No duplicate normalized sentences within families
- [ ] Translation placeholders match slot definitions
- [ ] All targets reference valid senses

### Integration Tests
- [ ] Compiles with existing context compiler
- [ ] Compatible with learning-core catalog schema
- [ ] Loads in runtime without errors
- [ ] Support burden calculation works
- [ ] Difficulty filtering works

### Review Tests
- [ ] Review queue generation succeeds
- [ ] Hash computation deterministic
- [ ] Dependency ordering correct (senses before frames)

## Verification Checklist

- [x] Frames have practical objectives
- [x] Natural Mandarin (provisional, needs review)
- [x] Accurate interpretation (provisional, needs review)
- [x] Appropriate difficulty labels
- [x] Meaningful alternatives (not superficial)
- [x] Audio requirements specified
- [x] No audio files generated
- [x] Draft status explicit
- [x] Review requirements documented
- [x] Hash-binding process specified
- [x] Governing criterion assessment included
- [x] Gaps and limitations documented

## Content Comparison

**Existing plan content:**
- 2 frames: "want to go home tomorrow", "want to go to destination"
- Slots: station, school, hospital (destinations)
- Context: travel/navigation

**New plan content:**
- 5 frames across weekend, social, work contexts
- Richer time expressions (weekend, Saturday, evening, afternoon)
- Modal variety (可以, 得 beyond 想)
- Social role distinctions (friend, colleague, classmate)
- Activity diversity (rest, meet, watch movie, prepare documents)

**Coverage increase:**
- 3 additional practical contexts (weekend, social coordination, work)
- 11 new time/modal/activity expressions
- 7 new social/work vocabulary items
- Meaningful context variety beyond destination-based plans

## Usage Note

This content is **NOT** ready for learner use. Required before activation:
1. Native linguistic review and approval
2. Audio recording and voice assignment
3. Integration testing with learning-core
4. Catalog compilation and versioning
5. Runtime validation

Do not merge into main or deploy to production without completing review gates.
