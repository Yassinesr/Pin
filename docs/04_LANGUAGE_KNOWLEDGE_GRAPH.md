# Language knowledge graph

Version 1.0 | 2026-12-04 | Implementation baseline

## Representation
Use PostgreSQL relational graph tables and immutable content releases. Node types: lexeme (surface form), sense, pronunciation, character, grammar construction, sentence, sentence family, dialogue, passage. Edges typed and reviewed: has_sense, has_pronunciation, realizes_construction, contains_sense, contains_lexeme, variant_of, prerequisite_hint, member_of_family. Prerequisite edges are pedagogical hints, not mathematical proof of dependency.

```ts
interface Lexeme { id:string; simplified:string; traditional?:string; status:'draft'|'approved'|'rejected'; version:number }
interface Sense { id:string; lexemeId:string; gloss:string; pos:string; usage:string; reviewId:string }
interface Pronunciation { id:string; lexemeId:string; senseIds:string[]; canonicalNumeric:string; acceptedNumeric:string[]; homophoneGroups:string[]; pairEligible:boolean }
interface SentenceToken { start:number; end:number; lexemeId:string|null; senseId:string|null; role:string }
interface Construction { id:string; pattern:string; meaning:string; contrastIds:string[]; prerequisiteHints:string[] }
```

Offsets are Unicode code point offsets; define normalization NFC and consistently convert JS UTF-16 indexes. Unknown tokens stay explicit, not dropped. Words such as 了 and homophones such as 在/再 may require context and are not isolated assessment candidates. Review complete meaning/distractor sets, not just spellings.

## Invariants
Stable IDs across releases; changed meaning or assessment prompts create new versions. A sentence is partitioned by family, not independently. Every approved item references approved components and a provenance record. No cycles in strict prerequisite constraints; advisory relationships can cycle. Dictionary assets and derived metadata have separate licenses. Export versioned JSONL plus CSV reviewer sheets; build validates referential integrity, offset round-trip, family partition and approved status.

## Character membership checkpoint
The starter compiler emits draft `characterId → lexemeId/senseId` written_component edges at explicit code-point positions. Character IDs derive from Unicode code points, not glosses. These edges represent written composition only; do not propagate recall or meaning evidence across them. The Reconstruct candidate records guided attempts and learner self-reflection separately; actual reviewed geometry and objective independent character-form evaluation remain open. See 31.
