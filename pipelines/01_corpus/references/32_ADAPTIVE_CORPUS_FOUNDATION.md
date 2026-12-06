# Owner-approved adaptive corpus foundation — 2026-12-05

Pīn: Make the Chinese you know usable. No entry requirement. One adaptive engine from zero knowledge to experienced learners. The 3,000 most frequent Han characters are the initial inventory target, not an endpoint or proficiency scale. Word surfaces are independently segmented/ranked; senses, grammar and spoken knowledge remain distinct. 9 million ordered pairs are theoretical strings, not 9 million words. Existing 80-word starter remains a development fixture.

Primary statistical candidate: FradSer/OpenSubtitles-en-zh-cn-20m (MIT dataset-card label; upstream rights still pending per 19). Use source only for aggregate analysis, never as authored learning sentences. Original content, review, independent assessment families and audio gates remain mandatory. No imported frequency ranking. The current dataset has source/target strings, no reliable work IDs; full-snapshot descriptive counts are not independent heldout estimates. Do not claim native everyday speech representativeness or 99% comprehension.

## Corpus CLI
Create a local raw-corpora directory, obtain approved pinned Parquet shards and approved jieba dictionary. Install dependencies into a Python 3.11/3.12 environment: python -m pip install -r pipelines/requirements-corpus.txt. Record exact source revision, expected_rows, file basenames mapped to SHA256, reviewer, review_date, permission_evidence_sha256, tokenizer_dictionary_sha256, analysis_approved, aggregate_publication_approved in a local manifest. Both permissions must actually be documented; do not fabricate flags. No automated download. Run:
python -m pipelines.corpus_intelligence --manifest raw-corpora/manifest.json --dictionary raw-corpora/dict.txt --out build/corpus-run raw-corpora/shard1.parquet [remaining shards]
The CLI streams only target; exact frequency/row-dispersion and Han-only record coverage with a second pass, no raw dialogue output. No traditional conversion or name filtering yet. Han runs segmented separately at non-Han boundaries, NFC normalization; numbers and other scripts excluded explicitly. Repetitions retained. Outputs draft surface candidates, not approved word senses. Audit segmentation before relying on ranks. No source text included in exported graph. Corpus manifest labels limitations. No generated sentences or collocation/grammar estimates yet. Need exact-dedup sensitivity and work-level benchmark from independently permissioned sources. Tests: python -m unittest discover -s tests -p "test_*.py".

## Next architecture
Learning frontier takes actual character, lexical sense, grammar and modality observations, not character count or course level. Prioritize high-frequency reachable targets, useful contextual connections and due retention. Absolute beginners get supported introductions, optional Reconstruct and short original contexts immediately; no mandatory placement or writing. Intermediate learners encounter new meanings, constructions, inference and listening with familiar characters. No fixed lesson path, no forced handwriting. Retain Today one recommended action, 24 scored-item cap, four intervening matched prompts where feasible, exclude incomplete independent checks. Character reconstruction feedback is practice not independent evidence. Unknown skills do not become known through graph membership. Advanced challenges can include familiar characters in complex structures. Validate difficulty and utility through learner evaluation only when authorized.

## Gates
A: pinned corpus permissions, actual run, row/hash verification, segmentation audit, sensitivity and benchmark limitations.
B: reviewed character/word/sense graph, original context families and constrained generation.
C: deterministic learning frontier and zero-knowledge/context-first pathway, draft isolation, simulations.
D: reviewed stroke assets, audio and transfer content; browser/local persistence and existing regression acceptance.
E: human evaluation after authorization. No production activation from unreviewed corpus.
Existing main and reconstruct-candidate remain separate until integration tests; this sprint does not modify learner state or UI.
