(() => {
  "use strict";

  const key = "pin.wordBank.v1";
  const deck = window.SPOKEN_WORDS || [];
  const deckByWord = new Map(deck.map((entry) => [entry.word, entry]));
  const deckByRank = new Map(deck.map((entry) => [entry.rank, entry]));
  const validSources = new Set(["study", "spoken", "writing", "paragraphs", "quiz"]);
  let storageAvailable = true;
  let lastRaw;
  let bank = new Map();

  function normalizedWord(value) {
    return typeof value === "string" ? value.trim().normalize("NFC") : "";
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

  function isKnown(record) {
    // Bulk self-reports in earlier versions were stored alongside reviews.
    // Keep those entries visible, but count only a successful word-level check.
    return record?.stage >= 0 && record.evidence === "checked";
  }

  function getEntry(word, review = window.PinReviewSchedule?.get("word", word)) {
    const entry = readBank().get(word) || normalizeEntry(word);
    if (!entry) return null;
    const sources = [...new Set([...(entry.sources || []), ...(review?.source ? [review.source] : [])])];
    const status = isKnown(review) ? "known" : review ? "learning" : "seen";
    return { ...entry, sources, status };
  }

  function getEntries() {
    const stored = readBank();
    const reviews = new Map((window.PinReviewSchedule?.list("word") || []).map(({ id, ...review }) => [id, review]));
    return [...new Set([...stored.keys(), ...reviews.keys()])]
      .map((word) => getEntry(word, reviews.get(word) ?? null))
      .filter(Boolean)
      .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.word.localeCompare(b.word, "zh-Hans"));
  }

  function getWords() {
    return getEntries().filter(({ status }) => status === "known");
  }

  function has(word) {
    return isKnown(window.PinReviewSchedule?.get("word", normalizedWord(word)));
  }

  window.PinWordBank = { add, getEntries, getEntry, getWords, has };
})();
