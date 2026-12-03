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
      if (Array.isArray(data.history)) state.history = data.history.filter((id) => byId.has(id));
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
    for (const combo of combinations) {
      if (word && !combo.wordCounts.has(word)) continue;
      const count = countKnown(combo, known);
      const coverage = count / combo.totalTokenCount;
      if (!best || coverage > bestCoverage) {
        best = combo;
        bestCoverage = coverage;
      }
      if (count * 100 >= combo.totalTokenCount * coveragePercent) eligible.push(combo);
    }
    return { eligible, best, bestCoverage };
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
      storageAvailable,
    };
  }

  function getSuggestions(limit = 18) {
    const known = readKnown();
    const plan = readingPlan(known);
    if (plan) return plan.words.slice(0, limit);
    const { best } = tally(known);
    // Show words that quickly improve one reachable scene first. Add remaining
    // scene vocabulary afterward so a learner can find any word it teaches.
    const priority = best ? [...best.wordCounts.entries()]
      .filter(([word]) => !known.has(word))
      .sort((a, b) => b[1] - a[1] || (byWord.get(a[0])?.rank || Infinity) - (byWord.get(b[0])?.rank || Infinity))
      .map(([word]) => word) : [];
    const names = new Set([...priority, ...deck.map(({ word }) => word).filter((word) => definitions.has(word)), ...definitions.keys()]);
    return [...names].filter((word) => !known.has(word))
      .slice(0, limit).map((word) => definitions.get(word));
  }

  function randomIndex(length) {
    if (!window.crypto?.getRandomValues) return Math.floor(Math.random() * length);
    const ceiling = Math.floor(0x100000000 / length) * length;
    const draw = new Uint32Array(1);
    do { window.crypto.getRandomValues(draw); } while (draw[0] >= ceiling);
    return draw[0] % length;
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
    state.history.push(selected.id);
    state.history = state.history.slice(-Math.max(combinations.length * 2, 32));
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

  window.PinParagraphEngine = { getState, generate, complete, getSuggestions, availableFor, tokenize };
})();
