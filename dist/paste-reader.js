(() => {
  "use strict";

  const threshold = 70;
  const textLimit = 8000;
  const han = /^\p{Script=Han}+$/u;
  const deck = new Map((window.SPOKEN_WORDS || []).map((entry) => [entry.word, entry]));
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => entities[character]);
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh", { granularity: "word" }) : null;
  let request;
  let host;
  let passage;

  function makeDictionary(data) {
    const words = new Map(data.words.map(([word, pinyin, gloss]) => [word, { word, pinyin, gloss }]));
    return { words, aliases: new Map(data.aliases) };
  }

  function loadDictionary() {
    request ??= fetch("reading-data/cedict.json").then(async (response) => {
      if (!response.ok) throw new Error("Dictionary unavailable");
      return makeDictionary(await response.json());
    }).catch((error) => {
      request = undefined;
      throw error;
    });
    return request;
  }

  function findEntry(term, dictionary) {
    const word = dictionary.aliases.get(term) ?? term;
    return deck.get(word) || dictionary.words.get(word);
  }

  function splitUnknown(value, dictionary) {
    const symbols = Array.from(value);
    const result = [];
    for (let start = 0; start < symbols.length;) {
      let end = Math.min(start + 12, symbols.length);
      while (end > start + 1 && !findEntry(symbols.slice(start, end).join(""), dictionary)) end -= 1;
      result.push(symbols.slice(start, end).join(""));
      start = end;
    }
    return result;
  }

  function tokenize(text, dictionary, splitter = segmenter) {
    return (text.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu) || []).flatMap((span) => {
      if (!han.test(span)) return { text: span };
      const pieces = splitter ? Array.from(splitter.segment(span), ({ segment }) => segment) : [span];
      return pieces.flatMap((piece) => findEntry(piece, dictionary) ? [piece] : splitUnknown(piece, dictionary))
        .map((term) => {
          const entry = findEntry(term, dictionary);
          return { text: term, word: entry?.word ?? term, entry };
        });
    });
  }

  function plan(tokens, isKnown, goal = threshold) {
    let total = 0;
    let known = 0;
    let unsupported = 0;
    const choices = new Map();
    for (const token of tokens) {
      if (!token.word) continue;
      total += 1;
      if (isKnown(token.word)) {
        known += 1;
        continue;
      }
      if (!token.entry) {
        unsupported += 1;
        continue;
      }
      const item = choices.get(token.word);
      if (item) item.count += 1;
      else choices.set(token.word, { entry: token.entry, count: 1, spelling: token.text });
    }
    // Each lesson word contributes all its occurrences. The largest counts
    // first use the fewest distinct words for this fixed segmentation.
    const sorted = [...choices.values()].sort((a, b) => b.count - a.count);
    const target = Math.ceil(total * goal / 100);
    let covered = known;
    const words = [];
    for (const item of sorted) {
      if (covered >= target) break;
      words.push(item);
      covered += item.count;
    }
    return { total, known, unsupported, target, covered, reachable: covered >= target, words };
  }

  const knownWords = () => new Set((window.PinWordBank?.getWords() || []).map(({ word }) => word));

  function lessonWords(limit = 5) {
    if (!passage) return [];
    const known = knownWords();
    return plan(passage.tokens, (word) => known.has(word)).words.slice(0, limit).map(({ entry, spelling }) => {
      const line = passage.text.split(/[\n。！？!?]+/u).find((part) => part.includes(spelling)) || "";
      const offset = Math.max(0, line.indexOf(spelling) - 32);
      return { ...entry, context: { title: "Your text", text: line.slice(offset, offset + 85), term: spelling } };
    });
  }

  function renderResults() {
    const output = host.querySelector("#paste-result");
    if (!passage) {
      output.innerHTML = "";
      return;
    }
    const known = knownWords();
    const result = plan(passage.tokens, (word) => known.has(word));
    if (!result.total) {
      output.innerHTML = '<p class="panel paste-result-panel" role="status">Paste text with Chinese characters to get a reading estimate.</p>';
      return;
    }
    const count = result.words.length;
    const percent = Math.floor(100 * result.known / result.total);
    const coverage = "Vocabulary you’ve checked covers " + result.known + " of the " + result.total + " word occurrences.";
    const summary = result.known >= result.target ? "You’re ready to read this at the 70% practice threshold." :
      result.reachable ? "Learn " + count + " " + (count === 1 ? "word" : "words") + " to reach 70%." :
        "Dictionary matches can take you to " + Math.floor(100 * result.covered / result.total) + "%.";
    const action = count ? '<a class="button button-primary" href="#text-lesson">' +
      (count > 5 ? "Learn the first 5 words" : count === 1 ? "Learn this word" : "Learn these " + count + " words") + "</a>" : "";
    const words = result.words.map(({ entry, count, spelling }) =>
      '<li><strong lang="zh-Hans">' + esc(spelling) + '</strong> <span lang="zh-Latn-pinyin">' + esc(entry.pinyin) +
      '</span><span>' + esc(entry.gloss) + '</span><small>' + count + (count === 1 ? ' occurrence' : ' occurrences') + '</small></li>').join("");
    const passageText = passage.tokens.map((token, index) => {
      if (!token.word || known.has(token.word)) return esc(token.text);
      if (!token.entry) return '<mark class="paste-unmatched">' + esc(token.text) + '</mark>';
      return '<button class="paste-word" type="button" data-paste-token="' + index + '" aria-label="' +
        esc("Check " + token.text + " · " + token.entry.pinyin + " · " + token.entry.gloss) +
        '"><ruby>' + esc(token.text) + '<rt lang="zh-Latn-pinyin">' + esc(token.entry.pinyin) + "</rt></ruby></button>";
    }).join("");
    output.innerHTML = '<section class="panel paste-result-panel" aria-labelledby="paste-estimate">' +
      '<h2 id="paste-estimate" tabindex="-1">' + percent + '% familiar</h2><p>' + coverage + '</p>' +
      '<progress max="' + result.total + '" value="' + result.known + '" aria-label="Familiar word occurrences"></progress>' +
      '<p class="paste-target">' + esc(summary) + '</p>' + action +
      (result.unsupported ? '<p>' + result.unsupported + ' unfamiliar occurrences have no dictionary match.</p>' : "") +
      (words ? '<details><summary>Words in your plan</summary><ul class="paste-plan">' + words + "</ul></details>" : "") +
      '</section><section class="panel paste-result-panel" data-audio-scope><h2>Your text</h2>' +
      '<p>Tap a word with pinyin to see its meaning and bring it into review.</p>' +
      '<p class="paste-passage" lang="zh">' + passageText + '</p><p id="paste-word-help" role="status"></p><p data-audio-status role="status"></p></section>';
  }

  async function analyze(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const text = form.elements.namedItem("passage").value.trim();
    const state = host.querySelector("#paste-status");
    const submit = form.querySelector("button[type=submit]");
    if (!text || text.length > textLimit) return;
    if (!/\p{Script=Han}/u.test(text)) {
      passage = undefined;
      renderResults();
      state.textContent = "Paste text with Chinese characters to get a reading estimate.";
      return;
    }
    state.textContent = "Opening the dictionary…";
    submit.disabled = true;
    try {
      const dictionary = await loadDictionary();
      passage = { text, tokens: tokenize(text, dictionary) };
      renderResults();
      state.textContent = "";
      host.querySelector("#paste-estimate")?.focus();
    } catch {
      state.textContent = "The reading dictionary couldn’t load. Check your connection or open Offline to download the reading kit.";
    } finally {
      submit.disabled = false;
    }
  }

  function lookup(event) {
    const button = event.target.closest("[data-paste-token]");
    if (!button) return;
    const token = passage?.tokens[Number(button.dataset.pasteToken)];
    if (!token?.entry) return;
    const { pinyin, gloss } = token.entry;
    const queued = window.PinReviewSchedule?.queueLookup(token.entry);
    host.querySelector("#paste-word-help").textContent = token.text + " · " + pinyin + " · " + gloss +
      (queued ? " · Ready for review." : "");
    window.PinSpeech?.speak(token.text, button);
  }

  function show(target) {
    host = target;
    if (!host.querySelector("form")) {
      host.innerHTML = '<section class="panel paste-result-panel"><form class="paste-form">' +
        '<label for="paste-text">Paste a menu, message, or other Chinese text</label>' +
        '<textarea id="paste-text" name="passage" required maxlength="' + textLimit + '" rows="5" lang="zh" spellcheck="false"></textarea>' +
        '<p>Up to 8,000 characters. Word boundaries and dictionary senses are estimates. Your text is processed on this device.</p>' +
        '<button type="submit" class="button button-primary">Check my text</button></form><p id="paste-status" role="status"></p></section>' +
        '<div id="paste-result" class="paste-results"></div>';
      host.querySelector("form").addEventListener("submit", analyze);
      host.addEventListener("click", lookup);
    }
    renderResults();
  }

  window.PinPasteReader = { makeDictionary, tokenize, plan, lessonWords, show };
})();
