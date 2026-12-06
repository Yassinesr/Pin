# Language Coverage Engine — replaces external frequency lists

Version 1.0 | 2026-12-04 | Implementation baseline

## Binding decision
Pīn independently derives lexical utility from permitted texts. No imported ranked list, copied ranks, hidden reuse of restricted statistics, or branding workaround. Source disclosure belongs in documentation; no rank UI required. Data collection has not yet occurred, so no vocabulary size or coverage figure is known. Keep this legacy filename for stable references; the mechanism is corpus-derived coverage.

## Corpus manifest and rights gate
Each source record: source_id, URL or local archive ID, author/provider, acquisition date, exact license/version, attribution, permission to analyze and publish derived data, permission to redistribute text/audio (separate), proof file/hash, genre, register, date band, script, privacy status and reviewer. Unknown or incompatible rights -> quarantine. Candidate sources may include original commissioned texts, explicitly licensed public-domain/open text, and permissioned conversational transcripts. Verify terms per source and jurisdiction; no blanket approval. Do not use scraped proprietary subtitles or imported external frequency tables.

## Algorithm
1. Freeze immutable corpus snapshot and source manifests. Deduplicate exact documents by normalized SHA-256 and near duplicates by similarity; group same work/conversation by family before splits.
2. Split by document family and source/genre into development and held-out evaluation sets. Default 80/20 within strata when adequate; seed and manifests frozen. Never optimize list ordering on holdout. Reserve separate future benchmark if tuning on holdout occurs.
3. Normalize Unicode NFC; retain original script, document offsets and segmentation version. Decide number, punctuation, Latin, proper name and mixed-script policies. Report exclusions; retain unknown/unresolved tokens in denominator. Segment with pinned tokenizer + approved dictionary; manually audit sampled segmentation. No collapsing different senses by simplistic character matching.
4. For each lexeme, count tokens f(w), distinct documents df(w), and genre-stratified counts. Use descending f(w) (tie lexeme ID) for exact minimum count on a fixed corpus; document dispersion can inform pedagogical ordering but is not mathematically the same optimization.
5. Compute cumulative token coverage C(k)=sum(top-k token counts)/all included tokens. For t in {0.80,0.90,0.95,0.98,0.99}, k_min(t)=min{k:C(k)>=t}. Report unreachable targets when unresolved tokens or restricted lexemes prevent them. This exact minimality applies only to the ranked development corpus and lexeme-token definition. On held-out material, evaluate the *frozen* ordering, not re-rank to inflate results.
6. Report overall and per-genre coverage, source-weighted sensitivity, document-level dispersion and confidence/variation where suitable. Token coverage differs from percent documents fully understood, sense coverage, reading ability or listening comprehension. Unknown token mass stays in denominator. No universal 99% comprehension promise.

```python
from collections import Counter
from math import ceil
counts = Counter(t for t in development_tokens if t.eligible_lexeme)
N = len(development_tokens)  # includes unresolved word tokens
ranked = sorted(counts, key=lambda w: (-counts[w], w))
thresholds = [0.80, 0.90, 0.95, 0.98, 0.99]
minimum = {t: None for t in thresholds}
covered = 0
for k, w in enumerate(ranked, 1):
    covered += counts[w]
    for t in thresholds:
        if minimum[t] is None and N and covered >= ceil(t*N):
            minimum[t] = k
# On held-out tokens evaluate a frozen prefix, with all tokens in denominator.
```

## Learner coverage
For passage p, modality m: count tokens linked to senses with sufficient relevant independent evidence / all included word tokens. Separate introduced, demonstrated, stale/uncertain and unobserved counts; show numerator/denominator, passage/corpus ID and date. Repeated tokens count as repeated tokens; unique types are a separate number. No estimate until approved corpus/content and learner evidence exist. Grammar and audio features influence selection independently.

## Outputs
`corpus_manifest.jsonl`, `split_manifest.json`, `tokenizer_manifest.json`, `counts_by_lexeme.jsonl`, `coverage_curves.csv`, `heldout_report.md`, `lexicon_candidates.jsonl`, `rights_review.csv`. Never package restricted raw text. Master size determined by actual curves and review capacity; engineering seed 80–100, first complete content ~500 if feasible, earlier 5,000 planning target not a hard cap. Approve every published lexical sense and pronunciation. HSK tags only if independently licensed and versioned.

## Acceptance
Hand-count a tiny fixture including repeated words, unknown tokens, ties and multiple genres; exact curve and k_min must match. Heldout cannot affect ranks. Rights fail-closed; source manifest complete; reruns with pinned seed/tokenizer reproduce hashes. Publish no statistics from synthetic fixtures as real coverage.

## Candidate source status
See [corpus source register](../../docs/19_CORPUS_SOURCE_REGISTER.md). OpenSubtitles-en-zh-cn-20m is the owner-preferred first subtitle candidate, pending upstream permission. No corpus source is approved by this specification alone.

## Local starter content independence
Original handpicked draft starter candidates can be reviewed and used for local development without corpus acquisition, permission to use third-party data, or a measured ranking. No corpus-based coverage claim for this starter bank. Rights gate applies to external corpus processing and derived-data publication, not original authored items.

## Adaptive corpus foundation
Owner approved beginner-through-experienced adaptive frontier and 3,000-character statistical inventory target. See docs/32_ADAPTIVE_CORPUS_FOUNDATION.md (repository root). Existing original starter remains a fixture. New aggregate-only local corpus CLI is permission-gated; no actual corpus counts or release approvals claimed. Preserve existing assessment/behavior and local data gates.

## Corpus research reconciliation
Top 3,000 Han characters and independently ranked attested word forms are descriptive candidates, not approved senses. No reliable work IDs means no grouped independent holdout. The primary pipeline is 32_ADAPTIVE_CORPUS_FOUNDATION; 32_SUBTITLE_CENSUS and 32_CORPUS_FRONTIER are supplementary research, not substitute permission or integrity gates.
