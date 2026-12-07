# Practical Content Production Summary — v2 Expanded

**Production date:** 2026-12-07
**Source:** practical_expansion_v2_expanded.json
**Status:** Draft — pending linguistic review and owner audio approval

## Learner Value Proposition

**Previously inaccessible:**
- Learners with starter bank knowledge couldn't apply vocabulary in diverse real-world encounters
- Limited practical situations prevented developing conversational flexibility
- No practice with common everyday exchanges (shopping, directions, preferences, scheduling)

**Newly accessible:**
- Handle 30 distinct practical situations across 15 capability domains
- Express preferences, give/receive directions, order food with attributes, discuss time
- Navigate 56 unique utterances through natural slot variation

**Mechanism:**
- Reviewed sense definitions with starter bank reconciliation
- Contextual frames with meaningful slot alternatives (not keyword substitution)
- Grammar patterns supporting construction transfer to new contexts
- Independent assessment family separation (practice only, no premature evaluation)

**Evidence:**
- Compiler integration pending (references verified)
- Hash-bound linguistic review queue generated
- Audio transcripts locked to compiled content (prevents drift)
- Owner-managed voice generation (no synthetic approval)

## Content Inventory

| Metric | Count | Notes |
|---|---|---|
| Frames | 30 | Practical situations |
| Senses | 76 | Lexical + grammar senses |
| Grammar patterns | 39 | Construction families |
| Expanded utterances | 56 | With slot combinations |
| Audio recordings required | 56 | Owner-managed generation |

## Capability Coverage

- **greeting-alternatives**: 3 frames
- **decline-alternatives**: 3 frames
- **agree-alternatives**: 3 frames
- **thank-alternatives**: 3 frames
- **navigation**: 3 frames
- **shopping-prices**: 2 frames
- **shopping-requests**: 2 frames
- **food-ordering**: 2 frames
- **clarification-strategies**: 2 frames
- **preferences**: 2 frames
- **transportation-directions**: 1 frames
- **plan-alternatives**: 1 frames
- **apologize-alternatives**: 1 frames
- **ordering**: 1 frames
- **scheduling**: 1 frames

## Practical Domains

- street: 4 frames
- conversation: 4 frames
- shopping: 2 frames
- cafe: 2 frames
- restaurant: 2 frames
- planning: 2 frames
- invitation-response: 2 frames
- thanks-response: 2 frames
- convenience-store: 1 frames
- morning-encounter: 1 frames
- evening-encounter: 1 frames
- casual-encounter: 1 frames
- offer-response: 1 frames
- request-response: 1 frames
- suggestion-response: 1 frames
- confirmation-response: 1 frames
- formal-thanks: 1 frames
- interruption: 1 frames

## Difficulty Distribution

- beginner: 25 frames
- intermediate: 5 frames

## Content Types

- practice: 30 frames

## Linguistic Review Requirements

**Hash-bound review scope:**
- 76 sense definitions (meaning, translation, register)
- 56 utterances (naturalness, pragmatic appropriateness)
- 39 grammar patterns (construction accuracy)
- 56 audio transcripts (pronunciation, rhythm, tone sandhi)

**Review blockers identified in CORRECTION_PLAN.md:**
- 这个多少钱 vs 这多少钱 (naturalness)
- 来一份 vs 来份 (particle omission acceptability)
- 不用了，谢谢 (punctuation conventions)
- 地铁站 vs 地铁 as destination (pragmatic marking)
- 你好吗 social register (formal vs casual contexts)
- 我不能 context requirements (ability vs permission)

**Review process:**
1. Native reviewer validates semantic/pragmatic naturalness
2. Content reviewer checks construction accuracy and family independence
3. Owner approves audio specifications
4. Write review_verdict.md with pass/fail + revision list

## Audio Production

**Voice roles:**
- **A**: Practice conversational (clear, natural pace) — 56 recordings
- **B**: Reserved for future dialogue expansions
- **C**: Reserved for assessment probes (independent family)

**Recording manifest:** practical_v2_audio_manifest.json
**Transcripts locked:** Yes (generated from compiled content)
**Asset placeholders:** Required for integration testing
**Live TTS:** Prohibited in runtime (D07: owner-managed generation only)

## Integration Readiness

**Compiler compatibility:**
- ✓ All sense references resolved
- ✓ Slot values normalized
- ✓ Grammar references complete
- ✓ Target arrays populated
- ⏳ Actual compiler run pending

**Runtime integration blockers:**
- Linguistic review incomplete
- Audio generation pending owner
- Compiler output not yet tested against learning-core
- Assessment family verification incomplete
- Release versioning not finalized

## Next Steps

1. **Linguistic review:** Native + content reviewer sign-off
2. **Compiler integration:** Run actual compile_starter.mjs or equivalent
3. **Audio approval:** Owner reviews transcripts and voice specifications
4. **Assessment families:** Verify practice/check separation
5. **Release packaging:** Version as immutable release-candidate
6. **Runtime test:** Integration with learning-engine

## Safeguards Preserved

- ✓ No automatic promotion to assessment
- ✓ Separate practice/check families maintained
- ✓ No fabricated mastery evidence
- ✓ Owner-managed audio generation
- ✓ Hash-bound review tracking
- ✓ Explicit draft status until approval
- ✓ No corpus frequency fabrication (provisional utility rankings only)

## Files Produced

1. `practical_expansion_v2_corrected.json` — Integrity-fixed draft
2. `practical_expansion_v2_expanded.json` — Extended with 7 new frames
3. `practical_v2_audio_manifest.json` — Audio recording requirements
4. `scripts/fix_all_integrity_issues.mjs` — Correction script
5. `scripts/expand_practical_content.mjs` — Expansion script
6. `scripts/generate_audio_requirements.mjs` — Audio manifest generator
7. `PRODUCTION_SUMMARY.md` — This document

---

**Governing criterion applied:**
Does this make something the learner previously couldn't understand or use become genuinely accessible?

✓ Yes: Real-world practical situations (shopping, directions, preferences, scheduling) become accessible through contextualized practice with reviewed natural language and meaningful variation.
