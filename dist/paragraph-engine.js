(() => {
  "use strict";

  const storageKey = "pin.paragraphs.v1";
  const minimumKnown = 18;
  const coveragePercent = 70;
  const lexicon = window.PARAGRAPH_LEXICON || {};
  const deck = window.SPOKEN_WORDS || [];
  const byWord = new Map(deck.map((entry) => [entry.word, entry]));
  const definitions = new Map();
  const combinations = [];
  let storageAvailable = true;
  let fallback = emptyState();

  function readPart(part) {
    const data = lexicon.tokens?.[part.text];
    if (!Array.isArray(data)) return null;
    const tokens = data.map(([text, pinyin, gloss]) => {
      if (!pinyin || !gloss) return { text };
      const entry = { word: text, pinyin, gloss };
      const rank = byWord.get(text)?.rank;
      if (rank) entry.rank = rank;
      if (!definitions.has(text)) definitions.set(text, entry);
      return { text, word: text, entry };
    });
    if (tokens.map(({ text }) => text).join("") !== part.text) return null;
    if (tokens.some(({ text, word }) => !word && /[\p{Letter}\p{Number}]/u.test(text))) return null;
    return { ...part, tokens };
  }

  const scenes = [...(window.PARAGRAPH_SCENES || []), ...(lexicon.starterScenes || [])];
  for (const scene of scenes) {
    const openings = scene.openings.map(readPart);
    const middles = scene.middles.map(readPart);
    const endings = scene.endings.map(readPart);
    for (const [opening, first] of openings.entries()) {
      for (const [middle, second] of middles.entries()) {
        for (const [ending, third] of endings.entries()) {
          if (!first || !second || !third) continue;
          const parts = [first, second, third];
          const tokens = parts.flatMap((part) => part.tokens);
          const wordCounts = new Map();
          let totalTokenCount = 0;
          for (const { word } of tokens) {
            if (!word) continue;
            wordCounts.set(word, 1 + (wordCounts.get(word) || 0));
            totalTokenCount += 1;
          }
          if (totalTokenCount) combinations.push({
            id: [scene.id, opening, middle, ending].join("/"),
            scene, parts, tokens, wordCounts, totalTokenCount,
          });
        }
      }
    }
  }
  const byId = new Map(combinations.map((item) => [item.id, item]));
  const sceneCount = new Set(combinations.map(({ scene }) => scene.id)).size;
  const examples = new Map();
  for (const { scene, parts } of combinations) {
    for (const part of parts) {
      for (const { word } of part.tokens) {
        const previous = word && examples.get(word);
        if (word && (!previous || part.text.length < previous.text.length)) {
          examples.set(word, { text: part.text, pinyin: part.pinyin, translation: part.translation, title: scene.title });
        }
      }
    }
  }
  const rankOf = (word) => byWord.get(word)?.rank ?? Infinity;
  const lessonEntry = (word) => byWord.get(word) || definitions.get(word) || null;

  function emptyState() {
    return { current: null, completed: 0, generation: 0, history: [] };
  }

  function readState() {
    if (!storageAvailable) return fallback;
    try {
      const data = JSON.parse(localStorage.getItem(storageKey));
      const state = emptyState();
      if (!data || typeof data !== "object") return state;
      if (byId.has(data.current?.id)) {
        state.current = { id: data.current.id, completed: data.current.completed === true };
      }
      for (const key of ["completed", "generation"]) {
        if (Number.isSafeInteger(data[key]) && data[key] >= 0) state[key] = data[key];
      }
      if (Array.isArray(data.history)) {
        const recentFirst = data.history.filter((id) => byId.has(id)).reverse();
        state.history = [...new Set(recentFirst)].reverse();
      }
      return state;
    } catch {
      storageAvailable = false;
      return fallback;
    }
  }

  function saveState(state) {
    fallback = state;
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      storageAvailable = true;
    } catch {
      storageAvailable = false;
    }
  }

  function readKnown() {
    return new Set((window.PinWordBank?.getWords() || []).map(({ word }) => word));
  }

  function countKnown(combo, known) {
    let count = 0;
    for (const [word, occurrences] of combo.wordCounts) {
      if (known.has(word)) count += occurrences;
    }
    return count;
  }

  function tally(known, word) {
    let bestCoverage = 0;
    let best = null;
    const eligible = [];
    const scenes = new Set();
    for (const combo of combinations) {
      if (word && !combo.wordCounts.has(word)) continue;
      const count = countKnown(combo, known);
      const coverage = count / combo.totalTokenCount;
      if (!best || coverage > bestCoverage) {
        best = combo;
        bestCoverage = coverage;
      }
      if (count * 100 >= combo.totalTokenCount * coveragePercent) {
        eligible.push(combo);
        scenes.add(combo.scene.id);
      }
    }
    return { eligible, best, bestCoverage, scenes };
  }

  function availableFor(word) {
    const known = readKnown();
    return known.size >= minimumKnown && known.has(word) ? tally(known, word).eligible.length : 0;
  }

  function toCard(selection, known, generation) {
    if (!selection || known.size < minimumKnown) return null;
    const combo = byId.get(selection.id);
    const knownTokenCount = countKnown(combo, known);
    const { scene, parts, totalTokenCount } = combo;
    if (knownTokenCount * 100 < totalTokenCount * coveragePercent) return null;
    const tokens = combo.tokens.map((token) => token.word ?
      { ...token, known: known.has(token.word) } : token);
    const entries = new Map(tokens.filter(({ word }) => word).map(({ word, entry }) => [word, entry]));
    return {
      id: combo.id + ":" + generation,
      combinationId: combo.id,
      sceneId: scene.id,
      title: scene.title,
      prompt: scene.prompt,
      text: parts.map((part) => part.text).join(""),
      pinyin: parts.map((part) => part.pinyin).join(" "),
      translation: parts.map((part) => part.translation).join(" "),
      parts, tokens,
      knownWords: [...entries.values()].filter(({ word }) => known.has(word)),
      contextWords: [...entries.values()].filter(({ word }) => !known.has(word)),
      knownTokenCount,
      totalTokenCount,
      coverage: knownTokenCount / totalTokenCount,
      completed: selection.completed,
    };
  }

  function lockReason(known, stats) {
    if (!combinations.length) return "unavailable";
    if (known.size < minimumKnown) return "locked";
    if (!stats.eligible.length) return "no-coverage";
    return null;
  }

  function readingPlan(known) {
    const minimumRemaining = Math.max(0, minimumKnown - known.size);
    let bestPlan;
    for (const combo of combinations) {
      let remainingTokens = Math.ceil(combo.totalTokenCount * coveragePercent / 100) - countKnown(combo, known);
      const choices = [...combo.wordCounts]
        .filter(([word]) => !known.has(word) && byWord.has(word))
        .sort((a, b) => b[1] - a[1] || byWord.get(a[0]).rank - byWord.get(b[0]).rank);
      const targets = [];
      for (const [word, count] of choices) {
        if (remainingTokens <= 0) break;
        targets.push(byWord.get(word));
        remainingTokens -= count;
      }
      if (remainingTokens > 0) continue;
      const totalNeeded = Math.max(minimumRemaining, targets.length);
      const rankCost = targets.reduce((sum, entry) => sum + entry.rank, 0);
      if (!bestPlan || totalNeeded < bestPlan.totalNeeded ||
          (totalNeeded === bestPlan.totalNeeded && rankCost < bestPlan.rankCost)) {
        bestPlan = { title: combo.scene.title, targets, totalNeeded, rankCost };
      }
    }
    if (!bestPlan || !bestPlan.totalNeeded) return null;
    const words = [...bestPlan.targets];
    const selected = new Set(words.map(({ word }) => word));
    for (const entry of deck) {
      if (words.length >= bestPlan.totalNeeded) break;
      if (!known.has(entry.word) && !selected.has(entry.word)) words.push(entry);
    }
    return { title: bestPlan.title, words, totalNeeded: bestPlan.totalNeeded };
  }

  // Once reading is open, aim each lesson at the closest scene the learner
  // cannot read yet. Passage words outside the subtitle deck count too.
  function sceneTarget(known, readable) {
    let best;
    for (const combo of combinations) {
      if (readable.has(combo.scene.id)) continue;
      let remaining = Math.ceil(combo.totalTokenCount * coveragePercent / 100) - countKnown(combo, known);
      const choices = [...combo.wordCounts]
        .filter(([word]) => !known.has(word) && lessonEntry(word))
        .sort((a, b) => b[1] - a[1] || rankOf(a[0]) - rankOf(b[0]));
      const targets = [];
      for (const [word, count] of choices) {
        if (remaining <= 0) break;
        targets.push(lessonEntry(word));
        remaining -= count;
      }
      if (remaining > 0 || !targets.length) continue;
      const rankCost = targets.reduce((sum, entry) => sum + Math.min(rankOf(entry.word), 5000), 0);
      if (!best || targets.length < best.totalNeeded ||
          (targets.length === best.totalNeeded && rankCost < best.rankCost)) {
        best = { title: combo.scene.title, words: targets, totalNeeded: targets.length, rankCost };
      }
    }
    return best ? { title: best.title, words: best.words, totalNeeded: best.totalNeeded } : null;
  }

  function nextTarget(known, stats, reason) {
    if (reason === "unavailable") return null;
    return reason ? readingPlan(known) : sceneTarget(known, stats.scenes);
  }

  function lessonWords(count = 5) {
    const known = readKnown();
    const stats = tally(known);
    const target = nextTarget(known, stats, lockReason(known, stats));
    const started = (word) => Boolean(window.PinReviewSchedule?.get("word", word));
    const picked = new Map();
    const consider = (entry) => {
      if (picked.size >= count || !entry?.word || picked.has(entry.word) || known.has(entry.word) || started(entry.word)) return;
      const full = lessonEntry(entry.word) || entry;
      if (full.pinyin && full.gloss) picked.set(full.word, full);
    };
    target?.words.forEach(consider);
    if (picked.size < count) {
      const frequency = new Map();
      for (const combo of combinations) {
        if (stats.scenes.has(combo.scene.id)) continue;
        for (const word of combo.wordCounts.keys()) frequency.set(word, 1 + (frequency.get(word) || 0));
      }
      [...frequency].sort((a, b) => b[1] - a[1] || rankOf(a[0]) - rankOf(b[0]))
        .forEach(([word]) => consider(lessonEntry(word)));
    }
    deck.forEach(consider);
    return [...picked.values()].map((entry) => ({ ...entry, context: exampleFor(entry.word) }));
  }

  function exampleFor(word) {
    const entry = byWord.get(word);
    if (entry?.example) return { text: entry.example, pinyin: entry.examplePinyin, translation: entry.exampleTranslation };
    const example = examples.get(word);
    return example ? { ...example } : null;
  }

  function getState(state = readState(), known = readKnown()) {
    const current = toCard(state.current, known, state.generation);
    const stats = tally(known);
    const reason = lockReason(known, stats);
    return {
      current,
      completed: state.completed,
      minimumKnown,
      knownCount: known.size,
      eligibleParagraphs: stats.eligible.length,
      coverage: current?.coverage ?? stats.bestCoverage,
      reason,
      plan: reason && reason !== "unavailable" ? readingPlan(known) : null,
      next: nextTarget(known, stats, reason),
      readableScenes: stats.scenes.size,
      totalScenes: sceneCount,
      storageAvailable,
    };
  }

  function randomIndex(length) {
    if (!window.crypto?.getRandomValues) return Math.floor(Math.random() * length);
    const ceiling = Math.floor(0x100000000 / length) * length;
    const draw = new Uint32Array(1);
    do { window.crypto.getRandomValues(draw); } while (draw[0] >= ceiling);
    return draw[0] % length;
  }

  function checkCard(combo) {
    const middle = Number(combo.id.split("/")[2]);
    return { id: combo.id, sceneId: combo.scene.id, middle,
      text: combo.parts.map(({ text }) => text).join("") };
  }

  function nextCheckPassage(previousChecks, questionScenes) {
    const state = readState();
    const seen = new Set([...state.history, state.current?.id, ...previousChecks]);
    const checkedScenes = new Set(previousChecks.map((id) => byId.get(id)?.scene.id));
    const known = readKnown();
    const eligible = combinations.filter((combo) => questionScenes.has(combo.scene.id) && !seen.has(combo.id) &&
      countKnown(combo, known) === combo.totalTokenCount);
    const freshScenes = eligible.filter((combo) => !checkedScenes.has(combo.scene.id));
    const pool = freshScenes.length ? freshScenes : eligible;
    return pool.length ? checkCard(pool[randomIndex(pool.length)]) : null;
  }

  function checkPassageById(id, requireFamiliar = true) {
    const combo = byId.get(id);
    if (!combo || (requireFamiliar && countKnown(combo, readKnown()) !== combo.totalTokenCount)) return null;
    return checkCard(combo);
  }

  function vary(pool, state) {
    const last = state.current?.id;
    const alternatives = pool.filter((combo) => combo.id !== last);
    if (alternatives.length) pool = alternatives;
    const seen = new Set(state.history);
    const fresh = pool.filter((combo) => !seen.has(combo.id));
    if (fresh.length) pool = fresh;
    const recentScenes = new Set(state.history.slice(-2).map((id) => byId.get(id)?.scene.id));
    const differentScene = pool.filter((combo) => !recentScenes.has(combo.scene.id));
    return differentScene.length ? differentScene : pool;
  }

  function generate(word) {
    const state = readState();
    const known = readKnown();
    const stats = tally(known);
    const reason = lockReason(known, stats);
    if (reason) return { current: null, reason };
    const eligible = word ? stats.eligible.filter((combo) => known.has(word) && combo.wordCounts.has(word)) : stats.eligible;
    if (!eligible.length) return { current: null, reason: "no-focus" };
    const pool = vary(eligible, state);
    const selected = pool[randomIndex(pool.length)];
    // A redraw with only one eligible paragraph cannot award credit twice.
    if (state.current?.id === selected.id) return { current: toCard(state.current, known, state.generation), reason: null };
    state.current = { id: selected.id, completed: false };
    state.generation += 1;
    // Retain every distinct exposure so reading checks can choose unseen passages.
    state.history = [...state.history.filter((id) => id !== selected.id), selected.id];
    saveState(state);
    return { current: toCard(state.current, known, state.generation), reason: null };
  }

  function complete(id) {
    const state = readState();
    const known = readKnown();
    const current = toCard(state.current, known, state.generation);
    if (current && !current.completed && (id == null || id === current.id)) {
      state.current.completed = true;
      state.completed += 1;
      saveState(state);
    }
    return getState(state, known);
  }

  function tokenize(text) {
    const source = String(text || "");
    const stored = lexicon.tokens?.[source];
    if (stored) return stored.map(([value, pinyin, gloss]) => pinyin ?
      { text: value, word: value, entry: { word: value, pinyin, gloss } } : { text: value });
    if (typeof Intl.Segmenter === "function") {
      const segments = new Intl.Segmenter("zh-CN", { granularity: "word" }).segment(source);
      return [...segments].map(({ segment, isWordLike }) => isWordLike ?
        { text: segment, word: segment } : { text: segment });
    }
    return [...source].map((char) => /[\p{Letter}\p{Number}]/u.test(char) ?
      { text: char, word: char } : { text: char });
  }

  window.PinParagraphEngine = { getState, generate, complete, availableFor, tokenize, lessonWords, exampleFor,
    nextCheckPassage, checkPassageById };
})();
