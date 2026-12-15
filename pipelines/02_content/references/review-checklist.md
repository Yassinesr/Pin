# Content review checklist

The gate shared by the three content stages ([starter](../starter/CONTEXT.md), [contexts](../contexts/CONTEXT.md), [practical](../practical/CONTEXT.md)). Each stage's Check names the review queue to work from and its own pass criteria. Reviewers also use [exercise-specification.md](../../../_factory/content/exercise-specification.md) and [content-pipeline.md](../../../_factory/content/content-pipeline.md) (validation catalog, current limitations).

Review order: senses → constructions → sentences → distractors → audio → family partition

## Content review checklist
- [ ] Senses accurate and contextually appropriate?
- [ ] Constructions natural (not textbook-only patterns)?
- [ ] Sentences coherent, pragmatically appropriate for situation?
- [ ] Distractor set: structurally discriminating, not keyword-solvable?
- [ ] Family partition: no near-duplicates, variants separated?
- [ ] English glosses natural, not word-for-word translation?
- [ ] Pinyin: correct tones, sandhi, polyphone contexts?

## Audio specification review (owner-managed)
Applies to every output that carries audio specifications. Today only the starter bank does (`build/content/starter_audio_manifest.json`); the context and practical compilers write none.
- [ ] Transcripts match content exactly?
- [ ] Voice role assignments appropriate (practice A/B, probe C reserved)?
- [ ] Pronunciation notes documented (tone changes, rhythm)?
- [ ] 50-example benchmark prioritized (`content/audio_benchmark.tsv`)?

**On fail:** Revise source JSON, recompile, re-review. Do not activate unreviewed content in runtime.
