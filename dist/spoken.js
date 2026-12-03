(() => {
  "use strict";

  const words = window.SPOKEN_WORDS || [];
  const sentences = window.SPOKEN_SENTENCES || [];
  const characters = new Map((window.CURRICULUM || []).map((entry) => [entry.char, entry]));
  const container = document.getElementById("spoken-content");
  const markup = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (ch) => markup[ch]);
  const icon = (id) => '<svg class="icon" aria-hidden="true"><use href="#icon-' + id + '"/></svg>';
  const normalize = (value) => String(value || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const han = (item) => item.word ?? item.text ?? item.sentence ?? item.hanzi ?? item.zh ?? item.chinese ?? "";
  const english = (item) => item.gloss ?? item.translation ?? item.english ?? item.meaning ?? item.en ?? "";
  const rankOf = (item) => item.rank;
  const wordByText = new Map(words.map((item) => [han(item), item]));
  const wordByRank = new Map(words.map((item) => [rankOf(item), item]));
  const sentenceByRank = new Map(sentences.map((item) => [rankOf(item), item]));
  const ignore = new Set("a an the of to by on at or be it its as for from with into about in and one".split(" "));
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh-Hans", { granularity: "word" }) : null;
  const lineTokens = new Map(sentences.map((item) => [
    item,
    new Set([...(item.tokens || item.words || []),
      ...(segmenter ? Array.from(segmenter.segment(han(item)), (part) => part.segment) : [])]),
  ]));
  const listSize = 7;
  const lessonKey = "pin.spoken.v1";
  let mode = "words";
  let scope;
  let position = 0;
  let results = [];
  let scopedItems = [];
  let query = "";
  let listPage = 0;
  let recalling = false;
  let revealed = false;
  let rated = false;
  let reviewing = false;
  let singleReview = false;
  let reviewTotal = 0;
  let reviewMisses = new Map();
  let wordChoices = [];
  let wordResult;

  const patterns = [
    { match: "你要", frame: "你要…吗？", pinyin: "Nǐ yào… ma?", prompt: "Ask if someone wants something. Swap in 茶 (tea) or 水 (water).", model: "你要茶吗？", reading: "Nǐ yào chá ma?", meaning: "Do you want tea?" },
    { match: "我想", frame: "我想…", pinyin: "Wǒ xiǎng…", prompt: "Say something you’d like to do. Use 回家 (go home) or 吃饭 (eat).", model: "我想回家。", reading: "Wǒ xiǎng huí jiā.", meaning: "I want to go home." },
    { match: "你能", frame: "你能…吗？", pinyin: "Nǐ néng… ma?", prompt: "Ask if someone can do something. Use 帮我 (help me) or 等一下 (wait a second).", model: "你能帮我吗？", reading: "Nǐ néng bāng wǒ ma?", meaning: "Can you help me?" },
    { match: "可以", frame: "可以…吗？", pinyin: "Kěyǐ… ma?", prompt: "Ask permission. Use 坐这儿 (sit here) or 进去 (go in).", model: "可以坐这儿吗？", reading: "Kěyǐ zuò zhèr ma?", meaning: "Can I sit here?" },
    { match: "不知道", frame: "我不知道…", pinyin: "Wǒ bù zhīdào…", prompt: "Say something you don’t know. Try 他在哪儿 (where he is).", model: "我不知道他在哪儿。", reading: "Wǒ bù zhīdào tā zài nǎr.", meaning: "I don’t know where he is." },
    { match: "没有", frame: "我没有…", pinyin: "Wǒ méiyǒu…", prompt: "Say something you don’t have. Use 时间 (time) or 钱 (money).", model: "我没有时间。", reading: "Wǒ méiyǒu shíjiān.", meaning: "I don’t have time." },
    { match: "不是", frame: "不是…", pinyin: "Bú shì…", prompt: "Correct a misunderstanding. Use 我 (me) or 这里 (here).", model: "不是我。", reading: "Bú shì wǒ.", meaning: "It wasn’t me." },
    { match: "要不要", frame: "要不要…？", pinyin: "Yào bu yào…?", prompt: "Offer to do something together. Try 喝咖啡 (get coffee).", model: "要不要一起喝咖啡？", reading: "Yào bu yào yìqǐ hē kāfēi?", meaning: "Want to get coffee together?" },
    { match: "怎么样", frame: "…怎么样？", pinyin: "…zěnmeyàng?", prompt: "Ask for someone’s opinion. Use 这个 (this one) or 这家店 (this shop).", model: "这家店怎么样？", reading: "Zhè jiā diàn zěnmeyàng?", meaning: "How is this place?" },
    { match: "怎么", frame: "…怎么…？", pinyin: "…zěnme…?", prompt: "Ask how to do something. Ask how to say it or how to get there.", model: "这个怎么说？", reading: "Zhège zěnme shuō?", meaning: "How do you say this?" },
  ];

  function loadPosition() {
    try { return JSON.parse(localStorage.getItem(lessonKey)) || {}; }
    catch { return {}; }
  }

  function remember(item) {
    if (reviewing || scope.char || scope.word || !item) return;
    try { localStorage.setItem(lessonKey, JSON.stringify({ ...loadPosition(), [mode]: rankOf(item) })); }
    catch { /* Study still works in this tab. */ }
  }

  function getWordKnowledge() {
    const entries = window.PinWordBank?.getEntries() || [];
    return {
      known: entries.filter(({ status }) => status === "known").map(({ word }) => word),
      learning: entries.filter(({ status }) => status === "learning").map(({ word }) => word),
    };
  }

  // Seed a separate browser profile for the handover smoke test.
  function markWordsKnown(ranks) {
    const checked = new Set(ranks);
    const attempts = words.filter((item) => checked.has(rankOf(item)) && !window.PinWordBank?.has(han(item)))
      .map((item) => ({ kind: "word", id: han(item), remembered: true, source: "spoken", evidence: "checked" }));
    const updated = window.PinReviewSchedule.gradeMany(attempts);
    window.dispatchEvent(new CustomEvent("pin:bank"));
    window.dispatchEvent(new CustomEvent("pin:progress"));
    return updated.every((review) => review.saved);
  }

  function dueItems(tab) {
    const wantWords = tab === "words";
    return window.PinReviewSchedule.getDue()
      .filter(({ kind }) => kind === (wantWords ? "word" : "sentence"))
      .map(({ word, rank }) => wantWords ? wordByText.get(word) || window.PinWordBank?.getEntry(word) : sentenceByRank.get(rank))
      .filter(Boolean);
  }

  function getReviewCounts() {
    return {
      words: dueItems("words").length,
      sentences: dueItems("sentences").length,
    };
  }

  function renderReviewNav() {
    const due = getReviewCounts()[mode];
    const current = reviewTotal - scopedItems.length + 1;
    const nav = container.querySelector("#spoken-review-nav");
    nav.hidden = reviewing ? !scopedItems.length : !due;
    if (nav.hidden) return;
    const label = reviewing ? "Review " + current + " of " + reviewTotal :
      due + (due === 1 ? (mode === "words" ? " word" : " sentence") : " " + mode) + " to review";
    nav.innerHTML = '<span class="spoken-review-label">' + label + '</span><a class="text-link" href="' +
      '#review">' + (reviewing ? "Review list" : "Open Review") + "</a>";
  }

  function reviewInterval(milliseconds) {
    const minutes = Math.max(1, Math.ceil(milliseconds / 60000));
    const amount = minutes < 60 ? minutes : minutes < 1440 ? Math.ceil(minutes / 60) : Math.ceil(minutes / 1440);
    const unit = minutes < 60 ? "minute" : minutes < 1440 ? "hour" : "day";
    return amount + " " + unit + (amount === 1 ? "" : "s");
  }

  function nextInDeck(remembered) {
    const [done] = scopedItems.splice(position, 1);
    let requeued = false;
    if (!remembered && !singleReview) {
      const id = mode === "words" ? han(done) : rankOf(done);
      const misses = (reviewMisses.get(id) || 0) + 1;
      reviewMisses.set(id, misses);
      if (misses < 3) {
        scopedItems.push(done);
        reviewTotal += 1;
        requeued = true;
      }
    }
    select(0);
    renderReviewNav();
    return requeued;
  }

  function rate(remembered, evidence = "self") {
    const item = scopedItems[position];
    if (!item || !revealed || rated) return;
    const isWord = mode === "words";
    const now = Date.now();
    const record = window.PinReviewSchedule.grade(isWord ? "word" : "sentence", isWord ? han(item) : rankOf(item), remembered,
      { now, evidence, source: "spoken" });
    if (!record) return;
    if (isWord && remembered && evidence === "checked") {
      window.PinApp?.recordStep?.("words", { word: han(item) });
    }
    if (singleReview) window.PinApp?.recordReviewResult?.(isWord ? "word" : "sentence", isWord ? han(item) : rankOf(item), remembered);
    rated = true;
    window.PinStudy?.markActive?.();
    let requeued = false;
    if (reviewing && !isWord) {
      requeued = nextInDeck(remembered);
    } else {
      if (isWord) wordResult = remembered;
      renderCard(true);
      if (!reviewing) container.querySelector('[data-spoken-action="next"]:not(:disabled)')?.focus({ preventScroll: true });
    }
    renderReviewNav();
    container.querySelector("#spoken-review-status").textContent =
      (isWord ? remembered ? "Correct. " : "Keep this word in practice. " : "") +
      (singleReview && !remembered ? "Marked for another review." : requeued ? "You’ll see it again before this review ends." :
        (remembered ? "Next review in " : "Try again in ") + reviewInterval(record.dueAt - now) + ".") +
      (record.saved ? "" : " Review progress is available in this tab only.");
    if (isWord) window.dispatchEvent(new CustomEvent("pin:bank"));
    window.dispatchEvent(new CustomEvent("pin:progress"));
  }

  const characterLink = (entry) => "#characters?rank=" + encodeURIComponent(entry.rank);
  const spokenLink = (tab, parameter, value) => "#" + tab + "?" + new URLSearchParams({ [parameter]: value });

  function sound(text, label = "Play Mandarin audio") {
    return '<button type="button" class="button button-secondary" data-speak="' + esc(text) +
      '" aria-label="' + esc(label) + '">' + icon("volume") + "Listen</button>";
  }

  function includesWord(item, word) {
    return lineTokens.get(item)?.has(word) || (!segmenter && han(item).includes(word));
  }

  function highlight(text, target) {
    if (!target || !text.includes(target)) return esc(text);
    return text.split(target).map(esc).join("<mark>" + esc(target) + "</mark>");
  }

  function characterConnections(item) {
    const chars = [...new Set(han(item))].map((ch) => characters.get(ch)).filter(Boolean).slice(0, 10);
    if (!chars.length) return "";
    return '<div class="spoken-connections"><h3>Characters in this ' + (mode === "words" ? "word" : "sentence") +
      '</h3><div class="character-chips">' + chars.map((entry) =>
        '<a href="' + characterLink(entry) + '"><b lang="zh-Hans">' + esc(entry.char) +
        '</b><span>' + esc(entry.pinyin) + '</span><small>#' + entry.rank.toLocaleString() + "</small></a>"
      ).join("") + "</div></div>";
  }

  function wordPracticeLinks(word) {
    const limit = window.PinApp?.characterLimit?.() ?? window.CORPUS?.coreCount ?? Infinity;
    const choices = [...new Set(word)].map((char) => characters.get(char))
      .filter((entry) => entry && entry.rank <= limit).sort((a, b) => a.rank - b.rank);
    const chosen = choices.find((entry) => entry.char === word || window.PinWordBank?.characterWord(entry)?.word === word) ?? choices[0];
    const writing = chosen ? window.PinApp?.writingConnection(chosen.rank, word) : "";
    const paragraph = window.PinWordBank?.has(word) ? window.PinApp?.paragraphConnection?.(word) : "";
    if (!writing && !paragraph) return "";
    return '<div class="flow-bridge">' + (writing
      ? '<span lang="zh-Hans" class="flow-bridge-character">' + esc(chosen.char) + '</span>' + writing : "") +
      (paragraph || "") + "</div>";
  }

  function examples(item) {
    const word = han(item);
    const related = sentences.filter((line) => includesWord(line, word)).slice(0, 2);
    const authored = item.example && !related.length ? [{
      text: item.example, pinyin: item.examplePinyin, translation: item.exampleTranslation ?? item.exampleMeaning ?? item.translation
    }] : [];
    const lines = related.length ? related : authored;
    if (!lines.length) return "";
    return '<div class="spoken-connections"><h3>Hear it in a sentence</h3>' + lines.map((line) =>
      '<div class="spoken-example"><div><strong lang="zh-Hans">' + highlight(han(line), word) +
      '</strong><span lang="zh-Latn-pinyin">' + esc(line.pinyin) + "</span><span>" + esc(english(line)) +
      "</span></div>" + sound(han(line), "Listen to " + line.pinyin) + "</div>"
    ).join("") + (related.length ? '<a class="text-link" href="' + spokenLink("sentences", "word", word) +
      '">Practice sentences with <span lang="zh-Hans">' + esc(word) + "</span></a>" : "") + "</div>";
  }

  function sentenceWords(item) {
    const known = [...(lineTokens.get(item) || [])].map((word) => wordByText.get(word)).filter(Boolean)
      .sort((a, b) => rankOf(a) - rankOf(b));
    const selected = [...new Set(known)].slice(0, 4);
    if (!selected.length) return "";
    return '<div class="spoken-connections"><h3>Words to reuse</h3><div class="character-chips">' +
      selected.map((word) => '<a href="' + spokenLink("words", "rank", rankOf(word)) +
        '"><b lang="zh-Hans">' + esc(han(word)) + "</b><span>" + esc(word.pinyin) + "</span></a>").join("") +
      "</div></div>";
  }

  function swapPractice(item) {
    const pattern = patterns.find((candidate) => han(item).includes(candidate.match));
    const usage = item.pattern || item.note;
    const prompt = usage || "Say the line aloud. Then say it again in a situation of your own.";
    if (!pattern) return '<p class="spoken-tip">' + esc(prompt) + "</p>";
    return '<div class="spoken-connections"><h3>Make it your own</h3><div class="spoken-pattern"><strong lang="zh-Hans">' +
      esc(pattern.frame) + '</strong><span lang="zh-Latn-pinyin">' + esc(pattern.pinyin) + "</span><p>" +
      esc(pattern.prompt) + '</p><details><summary>See one possible answer</summary><div class="spoken-example"><div>' +
      '<strong lang="zh-Hans">' + esc(pattern.model) + '</strong><span lang="zh-Latn-pinyin">' + esc(pattern.reading) +
      "</span><span>" + esc(pattern.meaning) + "</span></div>" + sound(pattern.model, "Listen to the sample reply") +
      "</div></details></div></div>";
  }

  function chooseWords(item) {
    const tokens = (entry) => normalize(english(entry)).match(/[a-z]+/g)?.filter((token) => !ignore.has(token)) || [];
    const targetTokens = new Set(tokens(item));
    const hanzi = han(item);
    const candidates = words.filter((candidate) => han(candidate) !== hanzi &&
      normalize(english(candidate)) !== normalize(english(item)) && !tokens(candidate).some((token) => targetTokens.has(token)));
    const sameLength = candidates.filter((candidate) => han(candidate).length === hanzi.length);
    const eligible = sameLength.length >= 3 ? sameLength : candidates;
    const options = [item];
    while (options.length < 4 && eligible.length) {
      options.push(...eligible.splice(Math.floor(Math.random() * eligible.length), 1));
    }
    const index = Math.floor(Math.random() * options.length);
    [options[0], options[index]] = [options[index], options[0]];
    return options;
  }

  function wordQuestion(item) {
    if (!wordChoices.length) wordChoices = chooseWords(item);
    return '<div class="spoken-actions" role="group" aria-label="Mandarin choices">' +
      wordChoices.map((option, index) => '<button type="button" lang="zh-Hans" class="button button-secondary" ' +
        'data-spoken-action="word-choice" data-spoken-choice="' + index + '">' + esc(han(option)) + '</button>').join("") +
      '<button type="button" class="button button-secondary" data-spoken-action="unsure">Not sure</button></div>';
  }

  function reviewLinks(next = true) {
    return '<div class="spoken-actions">' + (next ? '<a class="button button-primary" href="#review?next=1">Next review</a>' : '') +
      '<a class="button button-secondary" href="#review">' + (next ? "Review list" : "Back to Review") + '</a></div>';
  }

  function renderCard(focus = false) {
    const target = container.querySelector("#spoken-card");
    const promptOnly = recalling && !revealed;
    const checking = revealed && !rated;
    const focusedPractice = promptOnly || checking;
    target.classList.toggle("spoken-card-recall", promptOnly);
    const browser = container.querySelector(".spoken-browser");
    if (browser) browser.hidden = focusedPractice;
    const filter = container.querySelector(".spoken-filter");
    if (filter) filter.hidden = focusedPractice;
    const item = scopedItems[position];
    if (!item) {
      const heading = reviewing ? (reviewTotal ? "Review complete" : "No " + mode + " due") : "No matching lessons";
      const detail = reviewing ? (reviewTotal ? "Your next review times are set." :
        "Practice from memory and rate a lesson to schedule its next review.") : "Clear the filter to return to the full list.";
      target.innerHTML = '<div class="spoken-review-empty"><h2 class="spoken-term" tabindex="-1" id="spoken-focus">' +
        heading + "</h2><p>" + detail + "</p>" +
        (reviewing ? reviewLinks(singleReview && reviewTotal > 0) : "") +
        "</div>";
      if (focus) target.querySelector("#spoken-focus")?.focus({ preventScroll: true });
      return;
    }
    const wordMode = mode === "words";
    const corpus = wordMode ? window.WORD_CORPUS : window.SENTENCE_CORPUS;
    const rankLabel = corpus?.rankLabel || (wordMode ? "Subtitle word rank" : "Spoken example rank");
    const displayedRank = rankOf(item);
    const count = item.count ?? item.occurrences ?? item.frequency;
    const stageLabel = promptOnly ? (wordMode ? "Check recognition" : "From memory") :
      revealed ? "Model answer" : displayedRank ? rankLabel + " #" + displayedRank.toLocaleString() : "Word review";
    const canContinue = position + 1 < scopedItems.length;
    const practiceLabel = rated ? "Practice again" : "Practice this " + (wordMode ? "word" : "sentence");
    const practiceControl = '<button type="button" class="button button-' + (rated && canContinue ? "secondary" : "primary") +
      '" data-spoken-action="recall">' + practiceLabel + '</button>';
    const nextLabel = wordMode ? "Next word" : "Next sentence";
    const extraPractice = focusedPractice ? "" : (wordMode ? examples(item) + wordPracticeLinks(han(item)) : sentenceWords(item) + swapPractice(item)) +
      characterConnections(item);
    target.innerHTML = '<div class="spoken-sheet"><div class="spoken-prompt"><p class="spoken-stage-label">' +
      esc(stageLabel) + '</p>' +
      (promptOnly ? '<h2 class="spoken-term" tabindex="-1" id="spoken-focus">' + esc(english(item)) +
        (wordMode ? "</h2><p>Choose the Mandarin word that matches.</p>" : "</h2><p>Say this in Mandarin. Then check.</p>") :
        '<h2 class="spoken-term" lang="zh-Hans" tabindex="-1" id="spoken-focus">' +
        highlight(han(item), scope.word || scope.char) + "</h2>" +
        '<p class="spoken-pinyin" lang="zh-Latn-pinyin">' + esc(item.pinyin) +
        '</p><p class="spoken-meaning">' + esc(english(item)) + "</p>") +
      '</div>' + (promptOnly ? '' : '<div class="spoken-audio">' + sound(han(item)) + '</div>') + '</div>' +
      (promptOnly && wordMode ? wordQuestion(item) : !checking && !(wordMode && reviewing && rated) ? '<div class="spoken-actions">' +
      (promptOnly ? '<button type="button" class="button button-primary" data-spoken-action="reveal">Show answer</button>' :
        practiceControl) + '</div>' : '') +
      '<p class="audio-message" data-audio-status role="status"></p>' +
      (checking ? '<div class="spoken-review-controls"><p>Did you remember it?</p>' +
        '<div class="spoken-actions"><button type="button" class="button button-secondary" data-spoken-action="again">Try again</button>' +
        '<button type="button" class="button button-primary" data-spoken-action="remembered">Remembered</button></div></div>' : "") +
      (wordMode && reviewing && rated ? (singleReview ? reviewLinks() :
        '<div class="spoken-actions"><button type="button" class="button button-primary" data-spoken-action="review-next">Continue</button></div>') : '') +
      (!reviewing && focusedPractice ? '<button type="button" class="text-link spoken-cancel" data-spoken-action="cancel">Back to lesson</button>' : "") +
      (!reviewing && !focusedPractice ? '<div class="pagination spoken-pager" aria-label="Step through lessons">' +
      '<button type="button" class="button button-secondary" data-spoken-action="previous"' + (position === 0 ? " disabled" : "") +
      '>Previous</button><span>' + (position + 1).toLocaleString() + " of " + scopedItems.length.toLocaleString() +
      '</span><button type="button" class="button button-' + (rated && canContinue ? "primary" : "secondary") +
      '" data-spoken-action="next"' + (canContinue ? "" : " disabled") + ">" + nextLabel + "</button></div>" : "") +
      (extraPractice ? '<details class="exercise-details spoken-extra"><summary>Examples and more practice' +
        icon("chevron") + '</summary>' + extraPractice + (count ? '<p class="spoken-rank-meta">' +
        Number(count).toLocaleString() + (Number(count) === 1 ? " corpus occurrence" : " corpus occurrences") + '</p>' : '') + '</details>' : '');
    if (focus) target.querySelector("#spoken-focus").focus({ preventScroll: true });
  }

  function renderList() {
    const target = container.querySelector("#spoken-list-results");
    const search = normalize(query).trim();
    results = scopedItems.filter((item) => /^#?\d+$/.test(search) ?
      rankOf(item) === Number(search.replace("#", "")) :
      normalize([han(item), item.pinyin, english(item)].join(" ")).includes(search));
    const lastPage = Math.max(0, Math.ceil(results.length / listSize) - 1);
    listPage = Math.min(listPage, lastPage);
    const current = scopedItems[position];
    const page = results.slice(listPage * listSize, (listPage + 1) * listSize);
    const label = results.length === 1 ? (mode === "words" ? "word" : "sentence") : mode;
    target.innerHTML = '<p class="library-count" aria-live="polite">' + results.length.toLocaleString() +
      " " + label + "</p>" +
      (page.length ? '<ul class="spoken-list">' + page.map((item) =>
        '<li><button type="button" data-spoken-rank="' + rankOf(item) + '"' + (item === current ? ' aria-current="true"' : "") +
        '><span class="rank">#' + rankOf(item).toLocaleString() + '</span><span class="spoken-list-text"><span lang="zh-Hans">' + esc(han(item)) +
        "</span><small>" + esc(english(item)) + "</small></span></button></li>").join("") + "</ul>" :
        '<p class="results-empty">No matches. Try a different word, pinyin, meaning, or rank.</p>') +
      (lastPage ? '<div class="pagination"><button type="button" class="button button-secondary" data-spoken-action="list-prev"' +
        (listPage ? "" : " disabled") + ">Previous</button><span>" + (listPage + 1) + " / " + (lastPage + 1) +
        '</span><button type="button" class="button button-secondary" data-spoken-action="list-next"' +
        (listPage === lastPage ? " disabled" : "") + ">Next</button></div>" : "");
  }

  function select(index, focus = true) {
    position = Math.max(0, index);
    recalling = reviewing;
    revealed = false;
    rated = false;
    wordChoices = [];
    wordResult = undefined;
    container.querySelector("#spoken-review-status").textContent = "";
    remember(scopedItems[position]);
    if (!query) listPage = Math.floor(position / listSize);
    renderCard(focus);
    if (!reviewing) renderList();
  }

  function show(nextMode, params) {
    mode = nextMode;
    const isWords = mode === "words";
    const all = isWords ? words : sentences;
    reviewing = params.get("due") === "1";
    const reviewRank = reviewing && Number(params.get("rank"));
    const reviewWord = reviewing && isWords && params.get("word");
    singleReview = Boolean(reviewRank || reviewWord);
    scope = reviewing ? {} : { char: params.get("char"), word: params.get("word") };
    const filtered = scope.char || scope.word;
    scopedItems = reviewing ? dueItems(mode).filter((item) => !singleReview ||
      (reviewWord ? han(item) === reviewWord : rankOf(item) === reviewRank)) : all.filter((item) => scope.char ? han(item).includes(scope.char) :
      scope.word && !isWords ? includesWord(item, scope.word) : true);
    if (singleReview && params.has("again") && !scopedItems.length) {
      const item = isWords ? (reviewWord ? wordByText.get(reviewWord) || window.PinWordBank?.getEntry(reviewWord) : wordByRank.get(reviewRank)) :
        sentenceByRank.get(reviewRank);
      const record = item && window.PinReviewSchedule.get(isWords ? "word" : "sentence", isWords ? han(item) : rankOf(item));
      if (record?.stage === -1) scopedItems = [item];
    }
    reviewTotal = scopedItems.length;
    reviewMisses = new Map();
    if (!all.length || !window.PinReviewSchedule?.grade) {
      return false;
    }
    query = "";
    const filters = filtered ? '<div class="spoken-filter"><div>Showing ' + (isWords ? "words" : "sentences") +
      ' with <strong lang="zh-Hans">' + esc(filtered) + '</strong></div><a class="text-link" href="#' + mode +
      '">Clear filter</a></div>' : "";
    const heading = isWords ? "Find a word" : "Find a sentence";
    const browserOpen = window.matchMedia?.("(min-width: 65rem)").matches ? ' open' : '';
    container.innerHTML = '<div class="spoken-review-nav" id="spoken-review-nav"></div>' +
      '<p class="spoken-review-status" id="spoken-review-status" role="status"></p>' + filters +
      '<div class="spoken-grid' + (reviewing ? ' spoken-review-grid' : '') + '" data-spoken-deck="' + mode +
      '"><article class="panel spoken-card" id="spoken-card"></article>' +
      (!reviewing ?
      '<details class="panel spoken-browser exercise-details"' + browserOpen + '><summary>' + heading + icon("chevron") +
      '</summary><label class="library-search">' +
      icon("search") + '<span class="sr-only">Search ' + (isWords ? "words" : "sentences") +
      '</span><input type="search" placeholder="Search or enter a rank" autocomplete="off"></label>' +
      '<div id="spoken-list-results"></div><a href="#methods" class="text-link spoken-source-link">How these are ranked</a></details>' : '') + '</div>';
    const wanted = reviewing ? null : Number(params.get("rank")) || (!filtered ? loadPosition()[mode] : null);
    select(scopedItems.findIndex((item) => rankOf(item) === wanted), false);
    renderReviewNav();
    return true;
  }

  container.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.spokenRank) {
      select(scopedItems.findIndex((item) => rankOf(item) === Number(button.dataset.spokenRank)));
      container.querySelector("#spoken-focus")?.scrollIntoView?.({ block: "nearest" });
      return;
    }
    const action = button.dataset.spokenAction;
    if (action === "previous" || action === "next") select(position + (action === "next" ? 1 : -1));
    if (action === "cancel" && !reviewing) {
      recalling = false;
      revealed = false;
      renderCard(true);
    }
    if (action === "list-prev" || action === "list-next") {
      listPage += action === "list-next" ? 1 : -1;
      renderList();
      container.querySelector(".spoken-list button")?.focus({ preventScroll: true });
    }
    if (action === "recall" || action === "reveal") {
      recalling = true;
      revealed = action === "reveal";
      if (!revealed) {
        rated = false;
        wordChoices = [];
        container.querySelector("#spoken-review-status").textContent = "";
      }
      renderCard(true);
    }
    if (mode === "words" && recalling && !revealed && (action === "word-choice" || action === "unsure")) {
      const selected = wordChoices[Number(button.dataset.spokenChoice)];
      if (action === "word-choice" && !selected) return;
      revealed = true;
      rate(Boolean(selected && han(selected) === han(scopedItems[position])), "checked");
    }
    if (action === "review-next" && reviewing && rated) nextInDeck(wordResult);
    if (action === "remembered" || action === "again") rate(action === "remembered");
  });

  container.addEventListener("input", (event) => {
    if (event.target.type !== "search") return;
    query = event.target.value;
    listPage = 0;
    renderList();
  });

  window.PinSpoken = {
    show,
    getReviewCounts,
    getWordKnowledge,
    markWordsKnown,
    wordLinksFor(character, max = 3) {
      return words.filter((item) => han(item).includes(character)).slice(0, max)
        .map((item) => ({ text: han(item), pinyin: item.pinyin, meaning: english(item), rank: rankOf(item) }));
    },
  };
})();
