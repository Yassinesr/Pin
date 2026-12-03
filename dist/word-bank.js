(() => {
  "use strict";

  const key = "pin.wordBank.v1";
  const deck = window.SPOKEN_WORDS || [];
  const deckByWord = new Map(deck.map((entry) => [entry.word, entry]));
  const deckByRank = new Map(deck.map((entry) => [entry.rank, entry]));
  const characterByRank = new Map((window.CURRICULUM || []).map((entry) => [entry.rank, entry]));
  const validSources = new Set(["study", "spoken", "writing", "paragraphs"]);
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh-Hans", { granularity: "word" }) : null;
  const characterWords = new Map();
  let storageAvailable = true;
  let lastRaw;
  let bank = new Map();

  // The curated character cards teach these words in their examples.
  // Select the sense used in the card when it differs from the subtitle deck.
  const curatedWords = new Map([
    [20, ["中国", "Zhōngguó", "China"]],
    [21, ["地上", "dìshang", "on the ground"]],
    [46, ["过", "guò", "to cross or pass"]],
    [60, ["东方", "dōngfāng", "the east"]],
    [62, ["经过", "jīngguò", "to pass through"]],
    [89, ["道理", "dàolǐ", "reason or sense"]],
    [100, ["实话", "shíhuà", "the truth"]],
    [109, ["长大", "zhǎngdà", "to grow up"]],
    [115, ["公共汽车", "gōnggòng qìchē", "public bus"]],
    [148, ["中文", "Zhōngwén", "Chinese language"]],
    [155, ["有利", "yǒulì", "beneficial"]],
    [165, ["水果", "shuǐguǒ", "fruit"]],
    [167, ["西边", "xībiān", "the west side"]],
    [171, ["合适", "héshì", "suitable or appropriate"]],
    [177, ["表达", "biǎodá", "to express"]],
    [187, ["常", "cháng", "often"]],
    [189, ["海边", "hǎibiān", "by the sea"]],
    [193, ["原来", "yuánlái", "as it turns out"]],
    [194, ["东边", "dōngbiān", "the east side"]],
    [236, ["结果", "jiéguǒ", "result or outcome"]],
    [241, ["数量", "shùliàng", "quantity"]],
    [1106, ["指甲", "zhǐjia", "fingernail"]],
    [1108, ["麻", "má", "numb or tingling"]],
    [1236, ["放纵", "fàngzòng", "to indulge"]],
    [1278, ["牛奶", "niúnǎi", "milk"]],
    [1323, ["累", "lèi", "tired"]],
    [1379, ["签署", "qiānshǔ", "to sign an agreement"]],
    [1387, ["鸡蛋", "jīdàn", "egg"]],
    [1470, ["艘", "sōu", "measure word for boats and ships"]],
    [1769, ["玻璃", "bōli", "glass"]],
    [1893, ["胖", "pàng", "fat or to gain weight"]],
    [1988, ["喂", "wéi", "hello on the phone"]],
    [2000, ["泡茶", "pàochá", "to brew tea"]],
    [2042, ["嗯", "ēn", "mm-hm or okay"]],
    [2137, ["深圳", "Shēnzhèn", "Shenzhen"]],
    [2145, ["天方夜谭", "tiānfāng yètán", "a fantastical tale"]],
    [2297, ["淫秽", "yínhuì", "obscene"]],
    [2378, ["爽", "shuǎng", "refreshing or satisfying"]],
    [2433, ["哇", "wā", "wow"]],
    [2442, ["文质斌斌", "wénzhì bīnbīn", "refined in manner and character"]],
    [2589, ["贱卖", "jiànmài", "to sell cheaply"]],
    [2725, ["怎麽", "zěnme", "how or what"]],
    [2752, ["麒麟", "qílín", "qilin"]],
    [2830, ["咋", "zǎ", "how"]],
    [2838, ["嘟嘴", "dūzuǐ", "to pout"]],
  ]);

  function normalizedWord(value) {
    return typeof value === "string" ? value.trim().normalize("NFC") : "";
  }

  function pinyinKey(value) {
    return String(value || "").normalize("NFC").toLowerCase().replace(/[\s\p{P}]/gu, "");
  }

  function normalizeEntry(input) {
    let entry = input;
    if (typeof input === "number") entry = deckByRank.get(input);
    else if (typeof input === "string") entry = deckByWord.get(normalizedWord(input));
    const word = normalizedWord(entry?.word);
    if (!/^\p{Script=Han}+$/u.test(word)) return null;
    const ranked = deckByWord.get(word);
    const pinyin = String(entry.pinyin || ranked?.pinyin || "").trim();
    const gloss = String(entry.gloss || ranked?.gloss || "").trim();
    if (!pinyin || !gloss) return null;
    return ranked?.rank ? { word, pinyin, gloss, rank: ranked.rank } : { word, pinyin, gloss };
  }

  function characterWord(entry) {
    if (!entry?.char) return null;
    if (!Number.isInteger(entry.rank)) return resolveCharacterWord(entry);
    if (characterWords.has(entry.rank)) return characterWords.get(entry.rank);
    const word = resolveCharacterWord(entry);
    characterWords.set(entry.rank, word);
    return word;
  }

  function resolveCharacterWord(entry) {
    const direct = deckByWord.get(entry.char);
    const bound = direct && /^(?:plural ending|prefix|suffix)\b/i.test(direct.gloss);
    if (direct && !bound && pinyinKey(direct.pinyin) === pinyinKey(entry.pinyin)) return normalizeEntry(direct);

    const example = String(entry.example || "").trim().replace(/\p{P}+$/gu, "");
    const exact = deckByWord.get(example);
    if (exact && example.includes(entry.char) && pinyinKey(exact.pinyin) === pinyinKey(entry.examplePinyin)) {
      return normalizeEntry(exact);
    }
    if (entry.exampleKind === "word" && example.includes(entry.char)) {
      return normalizeEntry({ word: example, pinyin: entry.examplePinyin, gloss: entry.translation });
    }

    const curated = curatedWords.get(entry.rank);
    if (curated) {
      const [word, pinyin, gloss] = curated;
      return normalizeEntry({ word, pinyin, gloss });
    }
    // A ranked word appearing as a complete word in the card's phrase.
    const segments = segmenter ? Array.from(segmenter.segment(example), (part) => part.segment) : [];
    const contextual = segments.map((word) => deckByWord.get(word)).find((word) =>
      word?.word.includes(entry.char) && !(bound && word.word === entry.char) &&
      pinyinKey(entry.examplePinyin).includes(pinyinKey(word.pinyin)));
    return normalizeEntry(contextual);
  }

  function readJson(raw) {
    try { return JSON.parse(raw); } catch { return null; }
  }

  function readBank() {
    if (!storageAvailable) return bank;
    try {
      const raw = localStorage.getItem(key);
      if (raw === lastRaw) return bank;
      lastRaw = raw;
      const saved = readJson(raw);
      bank = new Map();
      if (Array.isArray(saved?.entries)) {
        for (const record of saved.entries) {
          const entry = normalizeEntry(record);
          const sources = Array.isArray(record?.sources) ? [...new Set(record.sources.filter((source) => validSources.has(source)))] : [];
          if (entry && sources.length) bank.set(entry.word, { ...entry, sources });
        }
      }
    } catch {
      storageAvailable = false;
    }
    return bank;
  }

  function remember(entries, inputs, source) {
    let added = 0;
    let changed = false;
    if (!validSources.has(source)) return { added, changed };
    for (const input of inputs) {
      const word = normalizeEntry(input);
      if (!word) continue;
      const prior = entries.get(word.word);
      if (prior?.sources.includes(source)) continue;
      if (!prior) added += 1;
      changed = true;
      entries.set(word.word, { ...(prior || word), sources: [...(prior?.sources || []), source] });
    }
    return { added, changed };
  }

  function save() {
    try {
      const raw = JSON.stringify({ entries: [...bank.values()] });
      localStorage.setItem(key, raw);
      lastRaw = raw;
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
    return storageAvailable;
  }

  function add(words, source) {
    const entries = readBank();
    const inputs = words && typeof words !== "string" && typeof words[Symbol.iterator] === "function" ? words : [words];
    const { added, changed } = remember(entries, inputs, source);
    const saved = changed ? save() : storageAvailable;
    const result = { added, total: entries.size, saved };
    if (changed) window.dispatchEvent(new CustomEvent("pin:bank", { detail: result }));
    return result;
  }

  function importProgress() {
    const entries = readBank();
    if (!storageAvailable) return;
    try {
      const spoken = readJson(localStorage.getItem("pin.spokenReviews.v1"))?.words || {};
      const study = readJson(localStorage.getItem("pin.study.v1"))?.entries || {};
      const written = readJson(localStorage.getItem("pin.writing.v1"))?.written;
      const rememberedRank = ([, review]) => Number.isInteger(review?.stage) && review.stage >= 0;
      const spokenWords = Object.entries(spoken).filter(rememberedRank).map(([rank]) => Number(rank));
      const studyWords = Object.entries(study).filter(rememberedRank)
        .map(([rank]) => characterWord(characterByRank.get(Number(rank))));
      const writingWords = Array.isArray(written) ? written.map((rank) => {
        const entry = characterByRank.get(rank);
        const word = characterWord(entry);
        // Older writing exercises showed the character spelling and meaning only.
        return word?.word === entry?.char ? word : null;
      }) : [];
      const spokenResult = remember(entries, spokenWords, "spoken");
      const studyResult = remember(entries, studyWords, "study");
      const writingResult = remember(entries, writingWords, "writing");
      if (spokenResult.changed || studyResult.changed || writingResult.changed) save();
    } catch {
      storageAvailable = false;
    }
  }

  function getWords() {
    return [...readBank().values()].sort((a, b) =>
      (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.word.localeCompare(b.word, "zh-Hans"))
      .map((entry) => ({ ...entry, sources: [...entry.sources] }));
  }

  window.PinWordBank = { add, characterWord, getWords, has: (word) => readBank().has(normalizedWord(word)) };
  importProgress();
})();
