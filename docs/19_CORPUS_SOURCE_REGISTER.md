# Corpus candidate and rights register

Version 1.0 | 2026-12-04 | No corpus downloaded or approved for release

The owner prefers a subtitle-like source for conversational Chinese and supplied the OpenSubtitles-en-zh-cn-20m lead. Prioritize its rights investigation and data-quality assessment. A dataset card is not necessarily a grant from the underlying rights holders. Pīn derives independent word-token counts; it does not redistribute source dialogue or copy a third-party ranked list. Obtain appropriate permission to acquire/process the source for commercial product development and publish resulting aggregates; separately assess text redistribution. This is a conservative release gate, not a legal finding that aggregate counts are prohibited.

| Candidate | Public evidence | Decision |
|---|---|---|
| [FradSer/OpenSubtitles-en-zh-cn-20m](https://huggingface.co/datasets/FradSer/OpenSubtitles-en-zh-cn-20m) | MIT label; 19,628,420 bilingual rows; upstream OPUS OpenSubtitles v2024. Dataset card requests attribution for commercial redistribution. | Highest-priority subtitle candidate; **pending** upstream rights and processing permission. MIT metadata alone does not establish chain of title to all dialogue. **Owner decision 2026-12-07 (D38):** approved for local aggregate analysis as input to Pīn's own in-house corpus; no text redistribution or published statistics. |
| [OpenSubtitles legal information](https://opensubtitles.tawk.help/article/legal-information) and [OPUS](https://opus.nlpl.eu/) | Underlying subtitles originate with contributors and films/TV; OPUS disclaims ownership of source texts. | Ask provider to clarify commercial text analysis and publication of aggregate counts (not subtitle redistribution). Preserve written answer. |
| [Mandarin-Subtitles-Archive](https://github.com/Furretar/Mandarin-Subtitles-Archive) | User-supplied archive of extracted subtitles; upstream rights unresolved. | Quarantine pending permission. |
| [KeSpeech paper](https://datasets-benchmarks-proceedings.neurips.cc/paper/2021/file/0336dcbab05b9d5ad24f4333c7658a0e-Paper-round2.pdf) | Academic speech-corpus lead; noncommercial terms previously identified. | Not approved for commercial pipeline. |
| [AISHELL-1 / OpenSLR SLR33](https://www.openslr.org/33/) | Page lists Apache 2.0 but describes free academic use. | Clarify scope with provider, including transcripts; no automatic approval. |
| MAGICDATA Mandarin Chinese Read Speech Corpus | User-reported noncommercial/no-derivatives terms; verify exact release. | Not approved pending review. |
| SUBTLEX-CH / wordfreq | Published research and separately distributed frequency data have distinct permissions. | Optional licensed research benchmark; not a required list or production dependency. |
| [Tatoeba downloads](https://tatoeba.org/en/downloads), permissioned contemporary texts, original commissioned conversational material | Potential alternative sources; check exact text-level terms and attribution. | Investigate for a rights-cleared mixed-register corpus, with no source treated as universally representative. |

## Acquisition sequence
1. Verify source version, upstream ownership/permissions and applicable terms; record exact URLs, date, license evidence and hash in the source manifest. Separate analysis/derived data and text/audio distribution rights.
2. Review duplicate variants, translated vs originally Chinese dialogue, segmentation, named entities, genre and modern register. Subtitle pairs are not unique words, distinct scenes, native spontaneous conversation or a balanced corpus.
3. Freeze a development/held-out split by work or document family before counting. If work IDs are unavailable, require a grouping strategy and disclose leakage limitations; do not claim an independent split of random subtitle rows.
4. Compute the actual coverage curves and source-specific sensitivity only after the rights gate. Treat 99% as a corpus-specific token target, not comprehension.
5. Generate and linguistically review original learning content independently; do not copy subtitle lines into lessons by default.

No commercial clearance, corpus download, analysis, coverage numbers or native-audio benchmark is claimed in this handoff. Seek qualified legal advice if the provider cannot establish the rights chain.

## Pinned acquisition candidate (32)
Owner approved statistical-only use direction, not redistribution of lines. Exact snapshot 41f084d8b7e481d376ecfede6b4ab815272e62ac. Processing and publication permissions still require documented basis. Adapter refuses processing without local evidence and checksum; generated outputs remain unreviewed, local and release-ineligible. No source acquired here.
