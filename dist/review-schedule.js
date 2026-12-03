(() => {
  "use strict";

  const day = 24 * 60 * 60 * 1000;
  const retry = 10 * 60 * 1000;
  const intervals = [1, 3, 7, 14, 30];
  const storageKey = "pin.learning.v1";
  const kinds = ["character", "word", "sentence"];
  const wordByRank = new Map((window.SPOKEN_WORDS || []).map(({ rank, word }) => [rank, word]));
  const rankByWord = new Map([...wordByRank].map(([rank, word]) => [word, rank]));
  const characterRanks = new Set((window.CURRICULUM || []).map(({ rank }) => rank));
  const sentenceRanks = new Set((window.SPOKEN_SENTENCES || []).map(({ rank }) => rank));
  const evidenceKinds = new Set(["checked", "self", "legacy"]);
  const sources = new Set(["study", "spoken", "quiz", "paragraphs"]);
  let records;
  let lastRaw;
  let saved = true;

  function interval(stage) {
    return intervals[stage] ?? Math.min(36525, 30 * 2 ** (stage - 4));
  }

  function next(record, remembered, now = Date.now()) {
    if (!remembered) return { stage: -1, dueAt: now + retry };
    const prior = Number.isInteger(record?.stage) ? record.stage : -1;
    // An early recall can confirm a card without advancing its review interval.
    if (prior >= 0 && record.dueAt > now) return { stage: prior, dueAt: record.dueAt };
    const stage = Math.max(Math.min(prior + 1, Number.MAX_SAFE_INTEGER), 0);
    return { stage, dueAt: now + day * interval(stage) };
  }

  function blank() {
    return { character: Object.create(null), word: Object.create(null), sentence: Object.create(null) };
  }

  function parse(raw) {
    try { return JSON.parse(raw); } catch { return null; }
  }

  // Character and sentence records come from earlier versions. Keep them intact
  // even when their decks are no longer loaded.
  const legacyId = (ranks, id) => ranks.size ? ranks.has(Number(id)) : Number.isSafeInteger(Number(id)) && Number(id) > 0;

  function validId(kind, id) {
    if (kind === "word") return typeof id === "string" && /^\p{Script=Han}{1,32}$/u.test(id);
    if (kind === "character") return legacyId(characterRanks, id);
    if (kind === "sentence") return legacyId(sentenceRanks, id);
    return false;
  }

  function validRecord(record) {
    return Number.isSafeInteger(record?.stage) && record.stage >= -1 && Number.isFinite(record.dueAt) && record.dueAt > 0;
  }

  function put(target, kind, id, record, source = record?.source, evidence = record?.evidence) {
    if (!validId(kind, id) || !validRecord(record)) return;
    const entry = { stage: record.stage, dueAt: record.dueAt };
    if (sources.has(source)) entry.source = source;
    if (record.stage >= 0 && evidenceKinds.has(evidence)) entry.evidence = evidence;
    target[kind][kind === "word" ? id : Number(id)] = entry;
  }

  function save() {
    try {
      const raw = JSON.stringify({ version: 1, records });
      localStorage.setItem(storageKey, raw);
      lastRaw = raw;
      saved = true;
    } catch {
      saved = false;
    }
    return saved;
  }

  function migrate() {
    const merged = blank();
    const study = parse(localStorage.getItem("pin.study.v1"))?.entries || {};
    const spoken = parse(localStorage.getItem("pin.spokenReviews.v1")) || {};
    const quiz = parse(localStorage.getItem("pin.bankQuiz.v1"))?.reviews || {};
    for (const [rank, review] of Object.entries(study)) put(merged, "character", rank, review, "study", "legacy");
    for (const [rank, review] of Object.entries(spoken.sentences || {})) put(merged, "sentence", rank, review, "spoken", "legacy");
    for (const [rank, review] of Object.entries(spoken.words || {})) {
      put(merged, "word", wordByRank.get(Number(rank)), review, "spoken", "legacy");
    }
    for (const [word, review] of Object.entries(quiz)) {
      const previous = merged.word[word];
      if (!validRecord(review)) continue;
      // The legacy stores have no attempt time. Estimate it from their old review interval.
      const attempt = (value) => value.dueAt - (value.stage < 0 ? retry : day * intervals[Math.min(4, value.stage)]);
      const difference = previous ? attempt(review) - attempt(previous) : Infinity;
      if (difference > 0 || (difference === 0 && review.stage < previous.stage)) {
        put(merged, "word", word, review, "quiz", "legacy");
      }
    }
    return merged;
  }

  function read() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (records && raw === lastRaw) return records;
      lastRaw = raw;
      const data = parse(raw);
      if (data?.version !== 1 || !data.records) {
        records = migrate();
        if (kinds.some((kind) => Object.keys(records[kind]).length)) save();
        return records;
      }
      const verified = blank();
      for (const kind of kinds) {
        for (const [id, record] of Object.entries(data.records[kind] || {})) put(verified, kind, id, record);
      }
      records = verified;
    } catch {
      records ??= blank();
      saved = false;
    }
    return records;
  }

  function get(kind, id) {
    if (!validId(kind, id)) return null;
    const record = read()[kind][kind === "word" ? id : Number(id)];
    return record ? { ...record } : null;
  }

  function list(kind) {
    return Object.entries(read()[kind] || {}).map(([id, record]) => ({ id, ...record }));
  }

  function gradeMany(attempts, now = Date.now()) {
    const current = read();
    const applied = [];
    for (const { kind, id, remembered, evidence, source } of attempts) {
      if (!validId(kind, id)) continue;
      const key = kind === "word" ? id : Number(id);
      const previous = current[kind][key];
      const result = next(previous, remembered, now);
      const strength = previous?.evidence === "checked" ? "checked" : evidence;
      put(current, kind, id, result, source, strength);
      applied.push(current[kind][key]);
    }
    if (applied.length) save();
    return applied.map((record) => ({ ...record, saved }));
  }

  function grade(kind, id, remembered, { source, evidence, now } = {}) {
    return gradeMany([{ kind, id, remembered, source, evidence }], now)[0] ?? null;
  }

  function queueLookup(entry, now = Date.now()) {
    const word = entry?.word;
    if (!validId("word", word) || !Number.isFinite(now) || now <= 0 || !window.PinWordBank) return null;
    const previous = get("word", word);
    if (previous?.stage >= 0 && previous.evidence === "checked") return null;
    window.PinWordBank.add(entry, "paragraphs");
    if (!window.PinWordBank.getEntry(word)) return null;
    if (previous && previous.dueAt <= now) return { ...previous, saved };
    const current = read();
    put(current, "word", word, { stage: previous?.stage ?? -1, dueAt: now }, "paragraphs", previous?.evidence);
    const persisted = save();
    window.dispatchEvent(new CustomEvent("pin:bank"));
    return { ...current.word[word], saved: persisted };
  }

  function due(now = Date.now()) {
    return kinds.flatMap((kind) => list(kind).filter((record) =>
      record.dueAt <= now && (kind !== "word" || rankByWord.has(record.id) || window.PinWordBank?.getEntry(record.id))
    ).map(({ id, ...record }) => kind === "word"
      ? { ...record, kind, word: id, rank: rankByWord.get(id) ?? null }
      : { ...record, kind, rank: Number(id) }))
      .sort((a, b) => a.dueAt - b.dueAt || kinds.indexOf(a.kind) - kinds.indexOf(b.kind) ||
        (a.rank ?? Infinity) - (b.rank ?? Infinity) || (a.word || "").localeCompare(b.word || "", "zh-Hans"));
  }

  window.PinReviewSchedule = { next, get, list, grade, gradeMany, getDue: due, queueLookup };
})();
