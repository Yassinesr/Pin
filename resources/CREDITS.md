# Pín reading dictionary

Source data by the CC-CEDICT contributors, based on the CEDICT project founded by Paul Andrew Denisowski. The download is published by MDBG.

- [Source project and contributor credits](https://cc-cedict.org/wiki/)
- [Official MDBG distribution](https://www.mdbg.net/chinese/dictionary?page=cc-cedict)
- [Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/)

`cedict.json` is an adaptation distributed under CC BY-SA 4.0. Pín selects Han-script headwords, keeps a compact set of dictionary senses for each simplified spelling, converts numbered pinyin to tone marks, and indexes unambiguous traditional aliases. It records the source archive's release date and SHA-256. The repository includes `scripts/build-reading-dictionary.py` to reproduce the adaptation from the official gzip download.

## Supplementary practice

The sentence files in resources/course/pairs-*.json are a filtered, Simplified Chinese adaptation of the [Mandarin–English Tatoeba export distributed by ManyThings](https://www.manythings.org/anki/). Each row contains the Chinese, English, English sentence ID and author, then Chinese ID and author. The originals are available at https://tatoeba.org/en/sentences/show/ID under [CC BY 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/). Attribution is also provided in the app. Changes include script conversion with OpenCC, punctuation cleanup, filtering, ordering, segmentation and part-of-speech annotations using jieba. These are community translations. Pattern matches do not imply human review.

The additional private practice audio uses the [icefall AISHELL-3 VITS model distributed by sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models), based on [AISHELL-3](https://www.openslr.org/93/), Shi et al., 2021. Speaker IDs 10, 33, 99, 25, 54, 88, 122 and 151. The voices are synthetic. Check rights and quality before public distribution. This media is excluded from the hosted build.
