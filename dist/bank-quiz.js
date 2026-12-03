(() => {
  "use strict";

  const storageKey = "pin.bankQuiz.v1";
  const maxWords = 6;
  const pickerPageSize = 8;
  const deck = window.SPOKEN_WORDS || [];
  const byWord = new Map(deck.map((entry) => [entry.word, entry]));
  const fallbackWords = ["今天", "为什么", "朋友", "看", "猫", "苹果", "电影", "飞机", "关门", "喝水"].map((word) => byWord.get(word)).filter(Boolean);
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => entities[character]);
  const searchText = (value) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
  const contexts = new Map();
  const spokenContexts = new Map();
  const pictures = new Map([
    ["苹果", ["🍎", "an apple", /\bapple\b/i]], ["香蕉", ["🍌", "a banana", /\bbanana\b/i]],
    ["猫", ["🐱", "a cat", /\bcat\b/i]], ["狗", ["🐶", "a dog", /\bdog\b/i]],
    ["兔子", ["🐇", "a rabbit", /\brabbit\b/i]], ["鸟", ["🐦", "a bird", /\bbird\b/i]],
    ["鱼", ["🐟", "a fish", /\bfish\b/i]], ["鸡蛋", ["🥚", "an egg", /\begg\b/i]],
    ["手机", ["📱", "a mobile phone", /\b(?:phone|cellphone)\b/i]], ["飞机", ["✈️", "an airplane", /\b(?:plane|airplane|aircraft)\b/i]],
    ["火车", ["🚆", "a train", /\btrain\b/i]], ["自行车", ["🚲", "a bicycle", /\b(?:bicycle|bike)\b/i]],
    ["钥匙", ["🔑", "a key", /\bkey\b/i]], ["伞", ["☂️", "an umbrella", /\bumbrella\b/i]],
    ["雨伞", ["☂️", "an umbrella", /\bumbrella\b/i]], ["书", ["📕", "a book", /\bbook\b/i]],
    ["鞋", ["👞", "a shoe", /\bshoes?\b/i]], ["眼镜", ["👓", "a pair of glasses", /\b(?:glasses|spectacles)\b/i]],
    ["耳朵", ["👂", "an ear", /\bears?\b/i]], ["鼻子", ["👃", "a nose", /\bnose\b/i]],
    ["牙齿", ["🦷", "a tooth", /\b(?:teeth|tooth)\b/i]],
    ["冰", ["🧊", "an ice cube", /\bice\b/i]], ["蛋糕", ["🍰", "a piece of cake", /\bcake\b/i]],
    ["西瓜", ["🍉", "a slice of watermelon", /\bwatermelon\b/i]], ["气球", ["🎈", "a balloon", /\bballoon\b/i]],
  ]);
  const contextPronunciations = new Set("的 了 着 地 得 还 过 行 长 为 中 都 没 好 和 干 教 分 当 种 给 发 只 说 看 乐 重 降 空 觉 便 供 差 量 藏 朝 省 传 强 结 喝 弹 处 难 畜".split(" "));
  const stopWords = new Set("a an the of to by on at or be it its as for from with into about in and one".split(" "));
  const storage = { lastWords: [], reviews: {} };
  let host;
  let game;
  let picker;
  let recorderMounted = false;
  let roundId = 0;

  function addContext(word, text, pinyin, translation, title) {
    if (!word || !text || !translation || !pinyin || !text.includes(word) || text.indexOf(word) !== text.lastIndexOf(word) ||
        text.replace(/[^\p{Script=Han}]/gu, "") === word) return null;
    if (!contexts.has(word)) contexts.set(word, []);
    const lines = contexts.get(word);
    const line = { text, pinyin, translation, title };
    if (!lines.some((previous) => previous.text === text)) lines.push(line);
    return line;
  }

  for (const { word, example, examplePinyin, exampleTranslation } of deck) {
    const line = addContext(word, example, examplePinyin, exampleTranslation, "");
    if (line) spokenContexts.set(word, line);
  }
  for (const scene of window.PARAGRAPH_SCENES || []) {
    for (const line of [...scene.openings, ...scene.middles, ...scene.endings]) {
      for (const word of new Set(line.words || [])) addContext(word, line.text, line.pinyin, line.translation, scene.title);
    }
  }
  for (const line of window.SPOKEN_SENTENCES || []) {
    for (const word of new Set(line.words || [])) {
      if (line.text.replace(/\p{P}+$/u, "") !== word) addContext(word, line.text, line.pinyin, line.translation, "In conversation");
    }
  }

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.lastWords)) storage.lastWords = saved.lastWords.filter((word) => typeof word === "string");
    if (saved?.reviews && typeof saved.reviews === "object" && !Array.isArray(saved.reviews)) storage.reviews = saved.reviews;
  } catch { /* A private or unavailable store can still play in this tab. */ }

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(storage)); }
    catch { /* Review timing remains available in this tab. */ }
  }

  function shuffled(values) {
    const copy = [...values];
    for (let index = copy.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[other]] = [copy[other], copy[index]];
    }
    return copy;
  }

  function cueFor(entry) {
    const cue = pictures.get(entry.word);
    return cue?.[2].test(entry.gloss) ? cue : null;
  }

  function availableContexts(entry) {
    // Bank entries may teach a different reading from the frequency entry for the same character.
    const ranked = byWord.get(entry.word);
    return ranked && entry.pinyin !== ranked.pinyin ? [] : contexts.get(entry.word) || [];
  }

  function semanticTokens(gloss) {
    return new Set((gloss.toLowerCase().match(/[a-z\d]+/g) || [])
      .filter((token) => !stopWords.has(token)).map((token) => token.replace(/(?:s|ing|ed)$/, "")));
  }

  function optionsFor(entry, bank, mode) {
    const matches = [entry];
    const used = new Set([entry.word]);
    const meanings = semanticTokens(entry.gloss);
    const candidates = [...shuffled(bank), ...shuffled(fallbackWords)];
    for (const option of candidates) {
      if (used.has(option.word)) continue;
      used.add(option.word);
      if (option.gloss === entry.gloss || [...semanticTokens(option.gloss)].some((token) => meanings.has(token))) continue;
      if (matches.some((picked) => picked.gloss === option.gloss)) continue;
      if (mode === "picture" && cueFor(option)?.[0] === cueFor(entry)?.[0]) continue;
      if (["listen", "pinyin"].includes(mode) && option.pinyin.replace(/[^\p{L}\p{M}]/gu, "").toLowerCase() ===
          entry.pinyin.replace(/[^\p{L}\p{M}]/gu, "").toLowerCase()) continue;
      matches.push(option);
      if (matches.length === 4) break;
    }
    return shuffled(matches);
  }

  function makeQuestion(entry, mode, bank, retry = false, previous = null) {
    const lines = shuffled(availableContexts(entry)).filter((line) => line.text !== previous?.context?.text);
    let context = lines[0] || null;
    if (mode === "cloze" && !context) mode = cueFor(entry) ? "picture" : "listen";
    if (mode === "picture" && !cueFor(entry)) mode = "listen";
    if (mode === "listen" && contextPronunciations.has(entry.word)) {
      // A short authored example gives the speech engine the intended reading.
      context = spokenContexts.get(entry.word);
      if (!context || context.text === previous?.context?.text) mode = "pinyin";
    }
    const renderContext = mode === "cloze" || mode === "speak" || (mode === "listen" && contextPronunciations.has(entry.word));
    const options = mode === "speak" ? [] : optionsFor(entry, bank, mode);
    return { entry, mode, context: renderContext ? context : null, options, retry };
  }

  function selectWords(bank) {
    const now = Date.now();
    const previous = new Set(storage.lastWords);
    const dueAt = (entry) => storage.reviews[entry.word]?.dueAt ?? Infinity;
    const group = (entry) => dueAt(entry) <= now ? 0 : previous.has(entry.word) ? 2 : 1;
    const ranked = shuffled(bank).sort((a, b) => group(a) - group(b) || (group(a) === 0 ? dueAt(a) - dueAt(b) : 0));
    const selected = ranked.slice(0, maxWords);
    // Include a literal picture match when it can replace a word that is not due.
    if (!selected.some(cueFor) && selected.length && group(selected.at(-1)) !== 0) {
      const picture = ranked.slice(selected.length).find(cueFor);
      if (picture) selected[selected.length - 1] = picture;
    }
    return selected;
  }

  function buildRound(selected, bank) {
    const available = [...selected];
    const take = (predicate) => {
      const index = available.findIndex(predicate);
      return index < 0 ? null : available.splice(index, 1)[0];
    };
    const picture = take(cueFor);
    const cloze = take((entry) => availableContexts(entry).length) || selected.find((entry) => availableContexts(entry).length);
    const speak = take((entry) => !contextPronunciations.has(entry.word)) || take(() => true) || selected.at(-1);
    const listen = available.length ? available : [selected[0]];
    return [
      ...listen.map((entry) => makeQuestion(entry, "listen", bank)),
      ...(picture ? [makeQuestion(picture, "picture", bank)] : []),
      ...(cloze ? [makeQuestion(cloze, "cloze", bank)] : []),
      makeQuestion(speak, "speak", bank),
    ];
  }

  function start(pickedWords) {
    const bank = window.PinWordBank?.getWords() || [];
    if (!bank.length) {
      game = undefined;
      return render(true);
    }
    const selected = pickedWords ? bank.filter((entry) => pickedWords.has(entry.word)).slice(0, maxWords) : selectWords(bank);
    if (!selected.length) return render(true);
    picker = undefined;
    const queue = buildRound(selected, bank);
    game = { bank, queue, roundId: ++roundId, index: 0, firstTotal: queue.length, selected, firstCorrect: 0,
      misses: new Map(), unresolved: new Set(), retriesQueued: false, answer: null };
    storage.lastWords = selected.map((entry) => entry.word);
    save();
    render(true);
  }

  function modelFor(question) {
    return question.context || { text: question.entry.word, pinyin: question.entry.pinyin, translation: question.entry.gloss };
  }

  function listenButton(label, text) {
    return '<button type="button" class="button button-secondary" data-quiz="listen" data-quiz-audio="' +
      esc(text) + '">' + icon("volume") + esc(label) + '</button>';
  }

  function modelLine(model, highlight) {
    const chinese = highlight ? esc(model.text).replace(esc(highlight), '<mark>' + esc(highlight) + '</mark>') : esc(model.text);
    const speech = contextPronunciations.has(model.text) ? spokenContexts.get(model.text)?.text : model.text;
    return '<div class="bank-quiz-model"><p lang="zh-Hans">' + chinese + '</p>' +
      '<p class="bank-quiz-pinyin" lang="zh-Latn-pinyin">' + esc(model.pinyin) + '</p><p>' + esc(model.translation) + '</p>' +
      (speech ? listenButton(speech === model.text ? "Listen" : "Listen in a sentence", speech) : '') + '</div>';
  }

  function intro(focus) {
    const bank = window.PinWordBank?.getWords() || [];
    const count = bank.length;
    const selected = Math.min(maxWords, count);
    picker = count ? { bank, page: 0, selected: new Set(), limit: selected } : undefined;
    host.innerHTML = '<section class="panel bank-quiz-card bank-quiz-intro">' + (count ?
      '<h2 tabindex="-1" data-quiz-focus>Practice with your own words</h2><p>Hear a word, fill a gap in context, and recall a reply aloud.</p>' +
      '<p class="bank-quiz-quantity">' + selected + (selected === 1 ? ' word' : ' words') + ' from your Word Bank</p>' +
      '<div class="bank-quiz-actions"><button type="button" class="button button-primary" data-quiz="start">Start round</button>' +
      '<a class="button button-secondary" href="#word-bank">Word Bank</a></div>' +
      '<details class="exercise-details bank-quiz-picker"><summary>Choose my words' + icon("chevron") + '</summary><form data-quiz-picker>' +
      '<label class="library-search">' + icon("search") + '<span class="sr-only">Find a saved word</span>' +
      '<input type="search" placeholder="Search Hanzi, pinyin, or meaning" data-quiz-search></label>' +
      '<p class="bank-quiz-picker-count" id="bank-quiz-picker-count" role="status"></p><ul class="bank-quiz-picker-chips" data-quiz-picked hidden></ul>' +
      '<button type="submit" class="button button-primary" data-quiz-submit disabled>Quiz me</button>' +
      '<fieldset class="bank-quiz-picker-results" aria-describedby="bank-quiz-picker-count"><legend class="sr-only">Saved words</legend>' +
      '<div data-quiz-picker-results></div></fieldset><div class="pagination bank-quiz-picker-pagination" data-quiz-picker-pages hidden>' +
      '<button type="button" class="button button-secondary" data-quiz="picker-prev">Previous</button><span aria-live="polite"></span>' +
      '<button type="button" class="button button-secondary" data-quiz="picker-next">Next</button></div></form></details>' :
      '<h2 tabindex="-1" data-quiz-focus>Your Word Bank is empty</h2><p>Recall a word in Words and sentences and choose Remembered to save it here.</p>' +
      '<a class="button button-primary" href="?view=words">Learn a word</a>') + '</section>';
    if (picker) renderPicker();
    if (focus) host.querySelector("[data-quiz-focus]").focus();
  }

  function syncPicker() {
    const { limit, selected } = picker;
    const count = host.querySelector("#bank-quiz-picker-count");
    const label = selected.size + " of " + limit + " selected";
    if (count.textContent !== label) count.textContent = label;
    host.querySelector("[data-quiz-submit]").disabled = !selected.size;
    const picked = host.querySelector("[data-quiz-picked]");
    picked.hidden = !selected.size;
    picked.innerHTML = [...selected].map((word) => '<li><button type="button" data-quiz="remove-word" value="' + esc(word) +
      '" aria-label="Remove ' + esc(word) + '"><span lang="zh-Hans">' + esc(word) + '</span><span aria-hidden="true"> ×</span></button></li>').join("");
    for (const input of host.querySelectorAll("[data-quiz-word]")) {
      input.checked = selected.has(input.value);
      input.disabled = selected.size >= limit && !input.checked;
    }
  }

  function renderPicker() {
    const query = searchText(host.querySelector("[data-quiz-search]").value.trim());
    const matches = query ? picker.bank.filter((entry) => searchText([entry.word, entry.pinyin, entry.gloss].join(" ")).includes(query)) : picker.bank;
    const pageCount = Math.max(1, Math.ceil(matches.length / pickerPageSize));
    picker.page = Math.max(0, Math.min(picker.page, pageCount - 1));
    const page = matches.slice(picker.page * pickerPageSize, (picker.page + 1) * pickerPageSize);
    host.querySelector("[data-quiz-picker-results]").innerHTML = page.length ? page.map((entry) =>
      '<label class="bank-quiz-picker-word"><input type="checkbox" data-quiz-word value="' + esc(entry.word) +
      '"><span><strong lang="zh-Hans">' + esc(entry.word) + '</strong> <span lang="zh-Latn-pinyin">' + esc(entry.pinyin) +
      '</span><span class="bank-quiz-picker-gloss">' + esc(entry.gloss) + '</span></span></label>').join("") :
      '<p class="results-empty" role="status">No matching saved words.</p>';
    const pagination = host.querySelector("[data-quiz-picker-pages]");
    pagination.hidden = pageCount === 1;
    pagination.querySelector("span").textContent = "Page " + (picker.page + 1) + " of " + pageCount;
    pagination.querySelector('[data-quiz="picker-prev"]').disabled = picker.page === 0;
    pagination.querySelector('[data-quiz="picker-next"]').disabled = picker.page === pageCount - 1;
    syncPicker();
  }

  function onPickerInput(event) {
    if (!picker) return;
    const input = event.target;
    if (input.matches("[data-quiz-search]")) {
      picker.page = 0;
      renderPicker();
    } else if (input.matches("[data-quiz-word]")) {
      if (!input.checked) picker.selected.delete(input.value);
      else if (picker.selected.size < picker.limit) picker.selected.add(input.value);
      syncPicker();
    }
  }

  function submitPicker(event) {
    if (!event.target.matches("[data-quiz-picker]")) return;
    event.preventDefault();
    if (picker?.selected.size) start(picker.selected);
  }

  function finish() {
    const { selected, unresolved, firstCorrect, firstTotal, misses } = game;
    const remaining = selected.filter((entry) => unresolved.has(entry.word));
    host.innerHTML = '<section class="panel bank-quiz-card bank-quiz-finish"><h2 tabindex="-1" data-quiz-focus>Round complete</h2>' +
      '<p>You got ' + firstCorrect + ' of ' + firstTotal + ' prompts on the first pass.</p>' +
      (remaining.length ? '<p>' + remaining.length + (remaining.length === 1 ? ' word is' : ' words are') + ' scheduled to come back sooner.</p>' :
        misses.size ? '<p>You got every missed word on the second pass.</p>' : '') +
      '<ul class="bank-quiz-recap">' + selected.map((entry) => '<li><strong lang="zh-Hans">' + esc(entry.word) +
        '</strong><span class="bank-quiz-pinyin" lang="zh-Latn-pinyin">' + esc(entry.pinyin) + '</span><span>' + esc(entry.gloss) + '</span>' +
        (unresolved.has(entry.word) ? '<small>Review again</small>' : '') + '</li>').join('') + '</ul>' +
      '<div class="bank-quiz-actions"><button type="button" class="button button-primary" data-quiz="start">Play again</button>' +
      '<a class="button button-secondary" href="#word-bank">Word Bank</a></div></section>';
    host.querySelector("[data-quiz-focus]").focus();
  }

  function progress(question) {
    const total = question.retry ? game.queue.length - game.firstTotal : game.firstTotal;
    const current = question.retry ? game.index - game.firstTotal + 1 : game.index + 1;
    const label = question.retry ? "Missed words" : "Round progress";
    return '<div class="bank-quiz-progress"><p>' + (question.retry ? 'Missed words · ' : '') + current + ' of ' + total + '</p>' +
      '<progress value="' + current + '" max="' + total + '" aria-label="' + label + '"></progress></div>';
  }

  function objectivePrompt(question) {
    const { mode, context, entry } = question;
    if (mode === "picture") {
      const [image, description] = cueFor(entry);
      return '<h2 tabindex="-1" data-quiz-focus>Match the picture</h2><div class="bank-quiz-picture" role="img" aria-label="' +
        esc(description) + '"><span aria-hidden="true">' + image + '</span></div>';
    }
    if (mode === "cloze") {
      const [before, after] = context.text.split(entry.word);
      return '<h2 tabindex="-1" data-quiz-focus>Fill the gap</h2><div class="bank-quiz-cloze">' +
        (context.title ? '<p class="bank-quiz-context">' + esc(context.title) + '</p>' : '') +
        '<p class="bank-quiz-message" lang="zh-Hans">' + esc(before) +
        '<span class="bank-quiz-blank" aria-hidden="true">___</span><span class="sr-only" lang="en"> blank </span>' + esc(after) +
        '</p><p>' + esc(context.translation) + '</p></div><p>Choose the saved word for <strong>' + esc(entry.gloss) + '</strong>.</p>';
    }
    if (mode === "pinyin") return '<h2 tabindex="-1" data-quiz-focus>Match the pinyin to its meaning</h2>' +
      '<div class="bank-quiz-cloze"><p class="bank-quiz-pinyin" lang="zh-Latn-pinyin">' + esc(entry.pinyin) + '</p></div>';
    return '<h2 tabindex="-1" data-quiz-focus>Listen and match the meaning</h2>' +
      (context ? '<p>Listen for <strong lang="zh-Hans">' + esc(entry.word) + '</strong> in the line.</p>' : '<p>Choose the meaning of the word you hear.</p>') +
      '<div class="bank-quiz-actions">' + listenButton("Play audio", context?.text || entry.word) +
      '<button type="button" class="text-link bank-quiz-pinyin-toggle" data-quiz="pinyin" aria-expanded="false" aria-controls="bank-quiz-pinyin">Use pinyin</button></div>' +
      '<p class="bank-quiz-pinyin" id="bank-quiz-pinyin" lang="zh-Latn-pinyin" hidden>' + esc(entry.pinyin) + '</p>';
  }

  function objective(question) {
    const { mode, entry, options } = question;
    const previous = game.answer;
    const chooseMeaning = mode === "listen" || mode === "pinyin";
    const modeLabel = chooseMeaning ? "Meanings" : "Mandarin choices";
    return objectivePrompt(question) + '<ul class="bank-quiz-options" aria-label="' + modeLabel + '">' + options.map((option, index) => {
      const correct = previous && option.word === entry.word;
      const wrong = previous && previous.index === index && !correct;
      return '<li><button type="button" class="bank-quiz-option' + (correct ? ' is-correct' : wrong ? ' is-incorrect' : '') +
        '" data-quiz="choose" data-option="' + index + '"' + (previous ? ' disabled' : '') + '>' +
        '<span' + (chooseMeaning ? "" : ' lang="zh-Hans"') + '>' + esc(chooseMeaning ? option.gloss : option.word) + '</span>' +
        (correct ? '<span class="bank-quiz-option-label">Answer</span>' : wrong ? '<span class="bank-quiz-option-label">Your choice</span>' : '') + '</button></li>';
    }).join('') + '</ul>' + (previous ? '<section class="bank-quiz-feedback' + (previous.correct ? ' is-correct' : ' is-incorrect') + '">' +
      '<h3 tabindex="-1" data-quiz-feedback>' + (previous.correct ? 'Correct' : 'Here’s the answer') + '</h3>' +
      modelLine(modelFor(question), question.entry.word) + '<button type="button" class="button button-primary" data-quiz="next">Continue</button></section>' : '');
  }

  function speaking(question) {
    const model = modelFor(question);
    return '<h2 tabindex="-1" data-quiz-focus>Say it from memory</h2><div class="bank-quiz-cloze">' +
      (question.context?.title ? '<p class="bank-quiz-context">' + esc(question.context.title) + '</p>' : '') +
      '<p class="bank-quiz-spoken-cue">' + esc(model.translation) + '</p></div>' +
      '<p>Say this in Mandarin before you reveal the model.</p><div data-quiz-recorder></div>' +
      '<div class="bank-quiz-actions"><button type="button" class="button button-primary" data-quiz="show-model" ' +
      'aria-expanded="false" aria-controls="bank-quiz-model">Show a model answer</button></div>' +
      '<section class="bank-quiz-feedback" id="bank-quiz-model" hidden><h3 tabindex="-1" data-quiz-self-check>One way to say it</h3>' +
      modelLine(model, question.entry.word) + '<p>Different wording is fine if it communicates the same meaning. Did you recall it?</p>' +
      '<div class="bank-quiz-actions"><button type="button" class="button button-secondary" data-quiz="rate" data-remembered="false">Practice again later</button>' +
      '<button type="button" class="button button-primary" data-quiz="rate" data-remembered="true">I recalled it</button></div></section>';
  }

  function disposeRecorder() {
    if (!recorderMounted) return;
    recorderMounted = false;
    window.PinParagraphSpeech?.dispose();
  }

  function render(focus) {
    disposeRecorder();
    if (!game) return intro(focus);
    const question = game.queue[game.index];
    if (!question) return finish();
    host.innerHTML = '<article class="panel bank-quiz-card">' + progress(question) +
      (question.mode === "speak" ? speaking(question) : objective(question)) +
      '<p class="audio-message" role="status" data-audio-status></p></article>';
    const recorder = host.querySelector("[data-quiz-recorder]");
    if (recorder && window.PinParagraphSpeech?.mount) {
      const model = modelFor(question);
      window.PinParagraphSpeech.mount(recorder, { id: "bank-quiz-" + game.roundId + "-" + game.index,
        text: model.text, title: "Word Bank quiz", kind: "quiz" });
      recorderMounted = true;
    }
    if (focus) host.querySelector(game.answer ? "[data-quiz-feedback]" : "[data-quiz-focus]")?.focus();
  }

  function grade(correct, index = null) {
    if (!game || game.answer) return;
    const question = game.queue[game.index];
    if (!question) return;
    const { entry, retry } = question;
    game.answer = { correct, index };
    if (correct) {
      if (retry) game.unresolved.delete(entry.word);
      else game.firstCorrect += 1;
    } else {
      game.unresolved.add(entry.word);
      if (!retry && !game.misses.has(entry.word)) game.misses.set(entry.word, question);
    }
    if (question.mode === "speak") advance();
    else render(true);
  }

  function advance() {
    if (!game?.answer) return;
    window.speechSynthesis?.cancel();
    game.index += 1;
    game.answer = null;
    if (game.index === game.firstTotal && !game.retriesQueued) {
      game.retriesQueued = true;
      const missed = [...game.misses.values()];
      if (missed.length > 1 && missed[0].entry.word === game.queue[game.firstTotal - 1].entry.word) missed.push(missed.shift());
      game.queue.push(...missed.map((question) => {
        const mode = question.mode !== "cloze" && availableContexts(question.entry).some((line) => line.text !== question.context?.text) ? "cloze" :
          question.mode !== "picture" && cueFor(question.entry) ? "picture" : ["listen", "pinyin"].includes(question.mode) ? "speak" : "listen";
        return makeQuestion(question.entry, mode, game.bank, true, question);
      }));
    }
    if (game.index === game.queue.length) {
      const now = Date.now();
      for (const { word } of game.selected) {
        const record = window.PinReviewSchedule?.next(storage.reviews[word], !game.unresolved.has(word), now);
        if (record) storage.reviews[word] = record;
      }
      save();
      window.PinStudy?.markActive?.();
    }
    render(true);
  }

  function click(event) {
    const control = event.target.closest("button[data-quiz]");
    if (!control || control.disabled) return;
    const action = control.dataset.quiz;
    if (action === "start") return start();
    if (action === "picker-prev" || action === "picker-next") {
      picker.page += action === "picker-next" ? 1 : -1;
      renderPicker();
      if (control.disabled) (host.querySelector("[data-quiz-word]:not(:disabled)") || host.querySelector("[data-quiz-search]")).focus();
      return;
    }
    if (action === "remove-word") {
      picker.selected.delete(control.value);
      syncPicker();
      (host.querySelector("[data-quiz-picked] button") || host.querySelector("[data-quiz-search]")).focus();
      return;
    }
    if (action === "listen") {
      const feedback = host.querySelector("[data-audio-status]");
      if (feedback) feedback.textContent = "";
      if (window.PinStudy?.speak) void window.PinStudy.speak(control.dataset.quizAudio, control);
      else if (feedback) feedback.textContent = "Mandarin audio isn’t available on this device.";
      return;
    }
    if (action === "pinyin") {
      const pinyin = host.querySelector("#bank-quiz-pinyin");
      pinyin.hidden = !pinyin.hidden;
      control.setAttribute("aria-expanded", String(!pinyin.hidden));
      control.textContent = pinyin.hidden ? "Use pinyin" : "Hide pinyin";
      return;
    }
    if (action === "show-model") {
      host.querySelector("#bank-quiz-model").hidden = false;
      control.setAttribute("aria-expanded", "true");
      control.hidden = true;
      host.querySelector("[data-quiz-self-check]").focus();
      return;
    }
    if (action === "rate") return grade(control.dataset.remembered === "true");
    if (action === "next") return advance();
    if (action === "choose") {
      const question = game.queue[game.index];
      const index = Number(control.dataset.option);
      grade(question.options[index]?.word === question.entry.word, index);
    }
  }

  function hide() {
    if (!host) return;
    disposeRecorder();
    window.speechSynthesis?.cancel();
    host.removeEventListener("click", click);
    host.removeEventListener("input", onPickerInput);
    host.removeEventListener("submit", submitPicker);
    host = undefined;
    game = undefined;
    picker = undefined;
  }

  function show(element) {
    if (!element) return;
    if (host === element) return;
    hide();
    host = element;
    host.addEventListener("click", click);
    host.addEventListener("input", onPickerInput);
    host.addEventListener("submit", submitPicker);
    render(false);
  }

  window.PinBankQuiz = { show, hide };
})();
