# Subtitle character/word census (research candidate)

Owner requests a 3,000-character inventory, independently ranked from the FradSer/OpenSubtitles-en-zh-cn-20m dataset, with segmented word counts and subtitle-row/fragment coverage. Dataset card declares MIT and describes both professional and community contributors; underlying subtitle rights and quality are not independently cleared. Existing release gate stays in place. No raw subtitles enter Git, app, learning content or generated results. Private analysis only where operator has permission, with explicit CLI acknowledgement; no corpus acquisition by this commit. Dataset snapshot and tokenizer version logged. No approved commercial source, corpus processing outcome or real frequency estimate claimed.

## Local run (PowerShell)
Download OpenSubtitles-en-zh-cn-20m-v1.parquet from the dataset Files tab to raw-corpora/ (gitignored), if permitted. Install research-only dependencies:
```
python -m pip install jieba==0.42.1 pyarrow
python -m unittest discover -s tests -p test_subtitle_census.py
python pipelines/subtitle_census.py raw-corpora/OpenSubtitles-en-zh-cn-20m-v1.parquet --characters 3000 --local-research-authorized --max-rows 100000 --out build/corpus-smoke
python pipelines/subtitle_census.py raw-corpora/OpenSubtitles-en-zh-cn-20m-v1.parquet --characters 3000 --local-research-authorized
```
Smoke prefix is not representative. Full scan reads only target, uses disk-backed normalized exact Chinese row grouping, raw frequencies weighted by multiplicity and unique-row-adjusted sensitivity. Need temporary disk space beyond input; no timing claims. Jieba default segmentation HMM disabled, no external frequency rank imported into Pīn. NFC, whitespace normalization, Unicode Han code point counting, no simplified conversion, no variant merging, separate Han runs across non-Han punctuation/Latin/numbers. Non-Han excluded from Han token counts; mixed row/fragment coverage explicitly distinguished. Segmentation conserves all Han tokens. No document-family split: dataset lacks work IDs in public schema. Row/fragment coverage descriptive in same corpus, no holdout claim, unique row fragments not unique sentences. Words are observed segmented surfaces, not semantic senses or arbitrary combinations. Output CSVs rank selected characters, observed eligible word surfaces, coverage curve, current 80 starter comparison. Summary contains file hash, scan completeness, raw/adjusted counts, tokenizer versions. No raw row text exported. Ranking outputs may include names, nonstandard forms, segmentation artifacts, etc.; review before product usage. No learning content activation.

Source: https://huggingface.co/datasets/FradSer/OpenSubtitles-en-zh-cn-20m and original OPUS v2024. Existing corpus rights register remains binding. No commercial clearance implied by absence of translator PII. User prefers subtitle dialogue as primary corpus candidate. Full scan and tokenizer acceptance pending on owner machine.
