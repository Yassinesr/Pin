(() => {
  "use strict";

  const entries = window.CURRICULUM || [];
  const entriesByRank = new Map(entries.map((entry) => [entry.rank, entry]));
  const entriesByCharacter = new Map(entries.map((entry) => [entry.char, entry]));
  const spokenWords = new Map((window.SPOKEN_WORDS || []).map((entry) => [entry.word, entry]));
  const corpus = window.CORPUS || {};
  const $ = (selector) => document.querySelector(selector);
  const setText = (selector, text) => { $(selector).textContent = text; };
  const modes = new Set(["learn", "review", "tones"]);
  const spoken = new Set(["words", "sentences"]);
  const scenes = new Set(["friend", "cafe"]);
  const gameRoutes = new Set(["signs", "quiz", ...scenes]);
  const routes = new Set(["today", "characters", "methods", "writing", "paragraphs", "word-bank", "play", "voice-album", "backup", ...modes, ...spoken, ...gameRoutes]);
  const practiceTitles = {
    learn: "Learn characters",
    review: "Review",
    tones: "Practice tones",
  };
  const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (mark) => escapes[mark]);
  const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
  const displayRank = (rank) => "#" + String(rank).padStart(2, "0");
  const study = window.PinStudy;
  const coreCount = corpus.coreCount || entries.length;
  const hasExtension = entries.length > coreCount;
  const extensionKey = "pin.characterExtension.v1";
  const flowKey = "pin.flow.v1";
  const flowSteps = new Set(["characters", "words", "writing", "paragraphs"]);
  const pageSize = 32;
  const emptyStats = { seen: 0, due: 0, streak: 0, nextRank: 1, goal: 5, practicedToday: 0 };
  let currentRoute = "";
  let currentSearch = "";
  let libraryPage = 0;
  let lookedUpRank = false;
  let extensionEnabled = false;
  let inMemoryFlow = {};
  try { extensionEnabled = hasExtension && localStorage.getItem(extensionKey) === "true"; } catch { /* Use the core deck. */ }
  const characterLimit = () => extensionEnabled ? entries.length : coreCount;

  const methods = [
    {
      title: "Recall before you reveal",
      action: "Look at the character and try to say its pinyin and a meaning aloud. Reveal the answer and compare it with what you remembered.",
      basis: "Repeated retrieval improved long-term retention of foreign-language word pairs in an experiment by Karpicke and Roediger.",
      source: "Karpicke & Roediger, 2008",
      url: "https://doi.org/10.1126/science.1152408",
    },
    {
      title: "Space your reviews",
      action: "Review due characters, words, and sentences. After a successful recall, try again on a later day. A missed card returns sooner.",
      basis: "Rawson and Dunlosky found that recalling material across sessions helped learners retain it. Pín spaces successful reviews progressively farther apart, including intervals beyond 30 days. A missed card returns sooner.",
      moreSource: "Rawson & Dunlosky, 2011",
      moreUrl: "https://doi.org/10.1037/a0023956",
      source: "Cepeda et al., 2008",
      url: "https://escholarship.org/uc/item/0kp5q19x",
    },
    {
      title: "Read the character in context",
      action: "Read the example aloud as a whole. Check the pinyin and translation to see what the character contributes in that phrase or sentence.",
      basis: "In a study of Mandarin learners, more informative contexts helped readers infer unfamiliar word meanings.",
      source: "Zhu et al., 2026",
      url: "https://pubmed.ncbi.nlm.nih.gov/42223698/",
    },
    {
      title: "Listen for the four tones",
      action: "Compare the four tones with recorded syllables and pitch sketches. In the quiz, listen, make a choice, then check and imitate the answer.",
      basis: "Wang and colleagues found that identification practice with feedback helped learners recognize Mandarin tones. In a study with Mandarin beginners, pitch sketches and tone numbers had a small advantage over color cues.",
      source: "Wang et al., 1999",
      url: "https://doi.org/10.1121/1.428217",
      moreSource: "Godfroid et al., 2017",
      moreUrl: "https://doi.org/10.1111/lang.12246",
    },
    {
      title: "Check every answer",
      action: "After you reveal the card, compare both the reading and the meaning. Mark it Again when either part is hard to recall.",
      basis: "Butler and Roediger found that showing answers after a quiz improved later recall and reduced mistaken answers.",
      source: "Butler & Roediger, 2008",
      url: "https://doi.org/10.3758/MC.36.3.604",
    },
    {
      title: "Write from memory",
      action: "In Writing practice, watch the stroke order and trace the character once. Switch to memory practice and draw it from its pinyin and meaning.",
      basis: "Experiments with adult Mandarin learners found that handwriting supported recognition and links between characters and their meanings. Pín checks strokes against a model and gives feedback during practice.",
      source: "Guan et al., 2011",
      url: "https://sites.pitt.edu/~perfetti/PDF/Writing%20strengthens%20Guan%20JEP.pdf",
    },
    {
      title: "Learn phrases you can reuse",
      action: "Listen to a line, say it from its English prompt, then swap in a word you’d actually use. Short turns such as 对啊 are useful replies in their own right.",
      basis: "In a small study of English learners, drawing attention to recurring word combinations led to higher ratings in a speaking interview.",
      source: "Boers et al., 2006",
      url: "https://doi.org/10.1191/1362168806lr195oa",
    },
    {
      title: "Say it before you check",
      action: "On a spoken card, say the Mandarin from the prompt before you listen to the model. After checking, say the complete line again.",
      basis: "In two experiments with Hebrew vocabulary, learners who retrieved words aloud before hearing the model remembered better than learners who copied it immediately. Swain and Lapkin also documented how output can help learners notice gaps.",
      source: "Swain & Lapkin, 1995",
      url: "https://doi.org/10.1093/applin/16.3.371",
      moreSource: "Kang et al., 2013",
      moreUrl: "https://doi.org/10.3758/s13423-013-0450-z",
    },
    {
      title: "Read and retell everyday Mandarin",
      action: "Read a paragraph that uses your Word Bank for at least 70% of its words. Open pinyin and meanings for unfamiliar words as you need them. Read it aloud to compare your transcript or try retelling the situation.",
      basis: "Nation’s four-strands framework gives time to understanding messages, producing them, and becoming more fluent with familiar language. Pín uses original conversational scenarios, and 70% is its practice cutoff.",
      source: "Nation, 2007",
      url: "https://www.wgtn.ac.nz/lals/resources/paul-nations-resources/paul-nations-publications/publications/documents/2007-Four-strands.pdf",
      moreSource: "Zhou & Day, 2020",
      moreUrl: "https://doi.org/10.64152/10125/67379",
    },
  ];

  function soundButton(text, label, large = false) {
    return '<button type="button" class="' + (large ? "button button-secondary" : "icon-button") +
      '" data-speak="' + escape(text) + '" aria-label="' + escape(label) + '">' + icon("volume") +
      (large ? "Play example" : "") + "</button>";
  }

  function dayKey() {
    const today = new Date();
    return [today.getFullYear(), today.getMonth() + 1, today.getDate()].join("-");
  }

  function readFlow() {
    let value = inMemoryFlow;
    try { value = JSON.parse(localStorage.getItem(flowKey)) || inMemoryFlow; } catch { /* Use this tab’s progress. */ }
    const today = dayKey();
    const done = value.day === today && value.done && typeof value.done === "object" ? value.done : {};
    return { ...value, day: today, done: { ...done } };
  }

  function matchingSpokenWord(entry, word) {
    return entry && spokenWords.has(word) && word.includes(entry.char) ? spokenWords.get(word) : null;
  }

  function recordStep(step, detail = {}) {
    if (!flowSteps.has(step)) return;
    study?.markActive?.();
    const flow = readFlow();
    flow.done[step] = true;
    const entry = entriesByRank.get(detail.rank);
    if (entry) {
      const connected = step === "writing" && (matchingSpokenWord(entry, detail.word) || matchingSpokenWord(entry, flow.word));
      flow.rank = entry.rank;
      flow.word = connected?.word || window.PinWordBank?.characterWord(entry)?.word || "";
    } else if (step === "words" && spokenWords.has(detail.word)) {
      flow.word = detail.word;
      if (!matchingSpokenWord(entriesByRank.get(flow.rank), detail.word)) {
        const character = Array.from(detail.word).map((han) => entriesByCharacter.get(han))
          .find((entry) => entry && entry.rank <= characterLimit());
        if (character) flow.rank = character.rank;
      }
    }
    inMemoryFlow = flow;
    try { localStorage.setItem(flowKey, JSON.stringify(flow)); } catch { /* Continue in memory. */ }
  }

  function wordDestination(entry, word) {
    const target = word || (entry && window.PinWordBank?.characterWord(entry));
    const ranked = target && spokenWords.get(target.word);
    if (ranked) return "#words?rank=" + ranked.rank;
    if (entry && window.PinSpoken?.wordLinksFor(entry.char).length) return "#words?char=" + encodeURIComponent(entry.char);
    return "?view=words";
  }

  function paragraphDestination(word) {
    const text = typeof word === "string" ? word : word?.word;
    return text && window.PinParagraphEngine?.availableFor?.(text) ?
      "#paragraphs?word=" + encodeURIComponent(text) : "?view=paragraphs";
  }

  function paragraphConnection(word) {
    const path = paragraphDestination(word);
    return path.startsWith("#") ? '<a class="text-link" href="' + path + '">Use it in a paragraph</a>' : "";
  }

  function renderPracticeLinks(focus, focusWord, primary, readingStatus) {
    const paths = {
      characters: "#learn",
      words: wordDestination(focus, focusWord),
      writing: focus ? writingDestination(focus.rank, focusWord?.word) : "#writing",
      paragraphs: paragraphDestination(focusWord),
    };
    document.querySelectorAll("[data-flow-action]").forEach((link) => {
      const step = link.dataset.flowAction;
      link.href = paths[step];
      link.closest("li").hidden = step === primary;
    });
    setText('[data-flow-status="paragraphs"]', readingStatus);
  }

  function renderLessonPreview(item) {
    const preview = $("#lesson-preview");
    const term = item?.char || item?.word;
    const example = $("#preview-example");
    const phrase = term && item.example;
    preview.hidden = !term;
    setText("#preview-term", term || "");
    setText("#preview-pinyin", item?.pinyin || "");
    const highlight = '<mark>' + escape(term) + '</mark>';
    example.innerHTML = phrase ? phrase.split(term).map(escape).join(highlight) : "";
    example.hidden = !phrase;
    setText("#preview-meaning", item?.translation || item?.exampleTranslation || item?.gloss || "");
    preview.classList.toggle("word-preview", Boolean(item?.word));
  }

  function renderDashboard() {
    const statistics = study?.getStats() || emptyStats;
    const { seen, streak, nextRank, goal, practicedToday } = statistics;
    const due = reviewQueue().length;
    setText("#stat-seen", seen);
    setText("#stat-due", due);
    setText("#stat-streak", streak);
    const navDue = $("#nav-due");
    navDue.hidden = due === 0;
    navDue.textContent = due;
    const meter = $("#daily-meter");
    meter.max = goal;
    meter.value = Math.min(practicedToday, goal);
    setText("#daily-number", practicedToday + " of " + goal + " new characters today");

    const nextCount = nextRank == null ? 0 : Math.min(goal, Math.max(0, characterLimit() - nextRank + 1));
    const lessonInProgress = study?.isActive("learn");
    const flow = readFlow();
    const focus = entriesByRank.get(flow.rank) || entriesByRank.get(nextRank - 1) || entriesByRank.get(nextRank) || entries[0];
    const focusWord = spokenWords.get(flow.word) || (focus && window.PinWordBank?.characterWord(focus));
    const paragraphs = window.PinParagraphEngine?.getState() ||
      { knownCount: 0, eligibleParagraphs: 0, reason: "unavailable" };
    const { knownCount, plan } = paragraphs;
    const ready = !paragraphs.reason && paragraphs.eligibleParagraphs > 0;
    setText("#flow-bank-count", knownCount.toLocaleString());
    setText("#home-bank-label", knownCount === 1 ? "word recalled" : "words recalled");
    setText("#flow-bank-note", ready ? "A paragraph is ready with words you know." :
      plan ? "Read Aloud shows the words to practice for your first passage." : "See reading practice.");
    let primary = "characters";
    let nextTask = {
      heading: "Learn " + nextCount + (nextCount === 1 ? " character" : " characters"),
      description: seen ? "Pick up with the next characters on your list." : "Hear each character in a phrase, then try to recall it.",
      label: "Start lesson",
      href: "#learn",
      preview: entriesByRank.get(nextRank),
    };
    if (due) {
      primary = "review";
      nextTask = {
        heading: "Review " + due + (due === 1 ? " card" : " cards"),
        description: "",
        label: "Review now",
        href: "#review",
      };
    } else if (lessonInProgress) {
      nextTask = { heading: "Your lesson is in progress", description: "", label: "Continue lesson", href: "#learn" };
    } else if (practicedToday >= goal || !nextCount) {
      if (!flow.done.words) {
        primary = "words";
        nextTask = {
          heading: "Practice a word",
          description: "Listen, then say it yourself.",
          label: "Start practice", href: wordDestination(focus, focusWord),
          preview: spokenWords.get(focusWord?.word),
        };
      } else if (!flow.done.writing) {
        primary = "writing";
        nextTask = { heading: "Write a character", description: "Trace the strokes or try from memory.", label: "Start writing", href: focus ? writingDestination(focus.rank, focusWord?.word) : "#writing" };
      } else if (!flow.done.paragraphs) {
        primary = "paragraphs";
        if (ready) {
          nextTask = { heading: "Read a short paragraph", description: "Read it aloud and see what Pín heard.", label: "Read aloud", href: paragraphDestination(focusWord) };
        } else {
          nextTask = { heading: "Practice words for your first passage", description: plan ?
            plan.totalNeeded + (plan.totalNeeded === 1 ? " suggested word to practice." : " suggested words to practice.") : "",
            label: "See suggested words", href: "?view=paragraphs" };
        }
      } else {
        nextTask = { heading: "You’re done for today", description: "",
          label: nextCount ? "Learn more characters" : "Browse characters", href: nextCount ? "#learn" : "#characters" };
      }
    }
    setText("#hero-title", nextTask.heading);
    $("#hero-action").href = nextTask.href;
    setText("#hero-action span", nextTask.label);
    setText("#hero-description", nextTask.description);
    $("#hero-description").hidden = !nextTask.description;
    renderLessonPreview(nextTask.preview);
    const readingStatus = ready ? "A passage is ready" : "See suggested words";
    $(".shortcut-lock").hidden = ready;
    renderPracticeLinks(seen ? focus : null, seen ? focusWord : null, primary, readingStatus);
  }

  const reviewPageSize = 12;
  const reviewRetries = new Map();
  let reviewVisible = reviewPageSize;

  function dueCards() {
    return window.PinReviewSchedule?.getDue?.() || [];
  }

  function reviewKey(kind, id) {
    return kind + ":" + id;
  }

  function reviewQueue() {
    const due = dueCards();
    const dueKeys = new Set(due.map(({ kind, rank, word }) => reviewKey(kind, word || rank)));
    return due.concat([...reviewRetries].filter(([key, card]) => !dueKeys.has(key) &&
      window.PinReviewSchedule?.get(card.kind, card.word || card.rank)?.stage === -1).map(([, card]) => card));
  }

  function recordReviewResult(kind, id, remembered) {
    const key = reviewKey(kind, id);
    const again = (reviewRetries.get(key)?.again || 0) + 1;
    reviewRetries.delete(key);
    if (remembered || again >= 3) return;
    const card = kind === "word" ? { kind, word: id, rank: spokenWords.get(id)?.rank } : { kind, rank: id };
    reviewRetries.set(key, { ...card, again });
  }

  function reviewHref({ kind, rank, word, again }) {
    const params = new URLSearchParams(kind === "character" ? {} : { due: "1" });
    if (rank) params.set("rank", rank);
    else if (word) params.set("word", word);
    if (again) params.set("again", again);
    const route = kind === "character" ? "review" : kind === "word" ? "words" : "sentences";
    return "#" + route + "?" + params.toString();
  }

  function renderReviewList() {
    const due = reviewQueue();
    setText("#daily-review-count", due.length ? due.length + (due.length === 1 ? " card to review" : " cards to review") : "You’re caught up.");
    $("#daily-review-start").hidden = !due.length;
    $("#daily-review-more").hidden = due.length <= reviewVisible;
    $("#daily-review-list").innerHTML = due.slice(0, reviewVisible).map((card) => {
      const kind = card.kind[0].toUpperCase() + card.kind.slice(1);
      const label = (card.again ? "Try again · " : "") + (card.rank ? kind + " #" + card.rank : kind + " review");
      return '<li><a class="text-link" href="' + escape(reviewHref(card)) + '">' + escape(label) + "</a></li>";
    }).join("");
  }

  function normalize(value) {
    return String(value || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  }

  function renderLibrary() {
    const rawQuery = $("#search").value.trim();
    const query = normalize(rawQuery).replace(/([a-z])[1-5]\b/g, "$1");
    const terms = query ? query.split(/\s+/) : [];
    const filter = $("#filter").value;
    const directRank = /^#?\d+$/.test(query) ? Number(query.replace("#", "")) : null;
    const limit = lookedUpRank && directRank ? entries.length : characterLimit();
    const results = entries.filter((item) => {
      if (item.rank > limit) return false;
      const state = study?.getEntryState(item.rank);
      if (filter === "seen" && (!state || state === "new")) return false;
      if (filter === "due" && state !== "due") return false;
      if (directRank !== null) return item.rank === directRank;
      if (!terms.length) return true;
      const searchable = normalize([item.char, item.pinyin, item.gloss, item.example, item.examplePinyin, item.translation].join(" "));
      return terms.every((term) => searchable.includes(term));
    });
    setText("#library-intro", characterLimit().toLocaleString() + " characters, most common first.");
    $("#coverage-panel").hidden = !hasExtension;
    $("#character-extension").checked = extensionEnabled;
    const coreCoverage = Number(corpus.coreCoverage || corpus.coverage);
    if (hasExtension) {
      setText("#coverage-primary", extensionEnabled ? "99% written-corpus coverage" : coreCoverage.toFixed(2) + "% written-corpus coverage");
      setText("#coverage-description", extensionEnabled ? "Core and extension · ranks 1–" + entries.length.toLocaleString() :
        "Core course · ranks 1–" + coreCount.toLocaleString() + ". The extension reaches rank " + entries.length.toLocaleString() + ".");
    }
    const pageCount = Math.ceil(results.length / pageSize);
    libraryPage = Math.min(libraryPage, Math.max(0, pageCount - 1));
    const page = results.slice(libraryPage * pageSize, (libraryPage + 1) * pageSize);
    setText("#result-count", results.length.toLocaleString() + (results.length === 1 ? " character" : " characters"));
    $("#character-pages").hidden = pageCount < 2;
    $("#character-prev").disabled = libraryPage === 0;
    $("#character-next").disabled = libraryPage >= pageCount - 1;
    setText("#character-page", (libraryPage + 1) + " of " + pageCount);
    $("#character-results").innerHTML = results.length ? page.map((item) =>
      '<details class="character-row"' + (directRank === item.rank && lookedUpRank ? " open" : "") + '><summary><span class="rank">' + displayRank(item.rank) +
      '</span><span class="upcoming-han" lang="zh-Hans">' + escape(item.char) + '</span><strong lang="zh-Latn-pinyin">' +
      escape(item.pinyin) + '</strong><span class="character-gloss">' + escape(item.gloss) + "</span>" + icon("chevron") +
      '</summary><div class="character-detail"><strong class="character-example" lang="zh-Hans">' + escape(item.example) +
      '</strong><span lang="zh-Latn-pinyin">' + escape(item.examplePinyin) + "</span><p>" + escape(item.translation) +
      "</p>" + (item.note ? "<p>" + escape(item.note) + "</p>" : "") +
      '<div class="detail-actions">' + soundButton(item.example, "Hear " + item.examplePinyin, true) +
      writingConnection(item.rank) + wordConnection(item.char, item.rank) + "</div>" +
      '<p class="audio-message" data-audio-status role="status"></p></div></details>'
    ).join("") : '<div class="results-empty"><p>' + (rawQuery ? "No characters match your search." : filter === "due" ?
      "You have no characters due for review." : "Start a lesson to add characters to your study history.") + "</p>" +
      (rawQuery ? '<button type="button" class="button button-secondary" id="clear-character-search">Clear search</button>' :
        filter === "seen" ? '<a class="button button-primary" href="#learn">Start lesson</a>' : "") + "</div>";
  }

  function wordConnection(character, rank, focusWord) {
    const entry = entriesByRank.get(rank) || entriesByCharacter.get(character);
    const word = matchingSpokenWord(entry, focusWord) || (entry && window.PinWordBank?.characterWord(entry));
    const target = word && spokenWords.get(word.word);
    if (target) return '<a class="text-link" href="#words?rank=' + target.rank +
      '">Practice the word <span lang="zh-Hans">' + escape(target.word) + "</span></a>";
    if (word && window.PinWordBank?.has(word.word)) return '<a class="text-link" href="#word-bank?word=' +
      encodeURIComponent(word.word) + '">Find <span lang="zh-Hans">' + escape(word.word) + "</span> in your Word Bank</a>";
    const links = window.PinSpoken?.wordLinksFor(character) || [];
    if (!links.length) return "";
    return '<a class="text-link" href="#words?char=' + encodeURIComponent(character) +
      '">Common words with <span lang="zh-Hans">' + escape(character) + "</span></a>";
  }

  function writingDestination(rank, focusWord) {
    const entry = entriesByRank.get(rank);
    const word = matchingSpokenWord(entry, focusWord);
    const suffix = word && word.word !== window.PinWordBank?.characterWord(entry)?.word ?
      "&word=" + encodeURIComponent(word.word) : "";
    return "#writing?rank=" + encodeURIComponent(rank) + suffix;
  }

  function writingConnection(rank, focusWord) {
    return '<a class="text-link writing-connection" href="' + escape(writingDestination(rank, focusWord)) + '">' +
      icon("writing") + "Practice writing</a>";
  }

  function sourceLink(url, label) {
    return '<a class="text-link" target="_blank" rel="noopener noreferrer" href="' + escape(url) + '">' + escape(label) + "</a>";
  }

  function renderMethods() {
    const url = corpus.url || "https://lingua.mtsu.edu/chinese-computing/statistics/index.html";
    const coverage = Number(corpus.coreCoverage || corpus.coverage) || Number(entries.at(-1)?.cumulative);
    const coverageCopy = coverage ? "The top " + coreCount.toLocaleString() + " characters account for " +
      coverage.toFixed(2) + "% of the character occurrences in that corpus." +
      (hasExtension ? " The optional extension through rank " + entries.length.toLocaleString() + " reaches 99%." : "") : "";
    const wordCorpus = window.WORD_CORPUS || {};
    const sentenceCorpus = window.SENTENCE_CORPUS || {};
    const dictionary = corpus.dictionary || {};
    const sourceReading = '<section><h2>Characters</h2><p>Pín starts with the most common characters in Jun Da’s collection of written Chinese. ' +
      escape(coverageCopy) + "</p>" +
      '<div class="corpus-links">' + sourceLink(url, "Jun Da’s character frequency lists") +
      (corpus.dataUrl ? sourceLink(corpus.dataUrl, "Download the corpus ranking") : "") +
      (corpus.paperUrl ? sourceLink(corpus.paperUrl, "Corpus methodology") : "") +
      '</div></section><section><h2>Words</h2><p>' +
      escape(wordCorpus.description || "Word order follows the number of occurrences in SUBTLEX-CH film and TV subtitles.") +
      "</p><p>" + escape(wordCorpus.selection || "") + "</p>" +
      '<div class="corpus-links">' + (wordCorpus.url ? sourceLink(wordCorpus.url, "Cai & Brysbaert, 2010") : "") +
      (wordCorpus.dataUrl ? sourceLink(wordCorpus.dataUrl, "Subtitle frequency data") : "") + "</div></section>" +
      '<section><h2>Sentences</h2><p>' +
      escape(sentenceCorpus.description || "Examples are drawn from a corpus of unscripted Mandarin speech.") +
      "</p><p>" + escape(sentenceCorpus.method || "") + "</p>" +
      (sentenceCorpus.credit ? "<p>" + escape(sentenceCorpus.credit) + "</p>" : "") +
      "<p>Playback uses your device’s Mandarin text-to-speech voice.</p>" + '<div class="corpus-links">' +
      (sentenceCorpus.url ? sourceLink(sentenceCorpus.url, sentenceCorpus.name || "Spoken corpus") : "") +
      (sentenceCorpus.licenseUrl ? sourceLink(sentenceCorpus.licenseUrl, sentenceCorpus.license || "Data licence") : "") +
      "</div></section>" +
      (dictionary.url ? '<section><h2>Dictionary</h2><p>' + sourceLink(dictionary.url, dictionary.name || "CC-CEDICT") +
        " supplies definitions for lessons and paragraphs.</p>" +
        (dictionary.licenseUrl ? sourceLink(dictionary.licenseUrl, dictionary.license || "Dictionary licence") : "") + "</section>" : "");
    const research = methods.map((item) => '<section><h2>' + escape(item.title) +
      "</h2><p>" + escape(item.action) + "</p><p>" + escape(item.basis) + '</p><div class="corpus-links">' +
      sourceLink(item.url, item.source) + (item.moreUrl ? sourceLink(item.moreUrl, item.moreSource) : "") + "</div></section>").join("");
    const writingCredits = '<section>' +
      '<p>Stroke matching uses Hanzi Writer. Its character graphics come from Make Me a Hanzi and are based on fonts by Arphic Technology.</p>' +
      '<div class="corpus-links">' + sourceLink("https://hanziwriter.org/license.html", "Hanzi Writer and data licenses") +
      sourceLink("https://github.com/skishore/makemeahanzi", "Make Me a Hanzi") +
      sourceLink("handwriting-data/ARPHICPL.TXT", "Arphic Public License") + "</div></section>";
    const topics = [
      ["Where the words come from", sourceReading],
      ["Why these exercises help", research],
      ["Handwriting credits", writingCredits],
    ];
    $("#method-content").innerHTML =
      '<section class="panel method-steps"><h2>Your study routine</h2><ol>' +
      '<li><a href="#learn">Learn a common character</a><span>Say its meaning before you reveal it.</span></li>' +
      '<li><a href="?view=words">Use it in a word</a><span>Listen to the word in context and repeat it.</span></li>' +
      '<li><a href="#writing">Write it from memory</a><span>Follow the stroke order, then try without a guide.</span></li>' +
      '<li><a href="?view=paragraphs">Read a paragraph aloud</a><span>Use familiar words in a new conversation.</span></li></ol>' +
      '<p>Pín brings items back when they’re due for <a class="text-link" href="#review">review</a>.</p></section>' +
      '<section class="method-topics" aria-labelledby="method-topics-heading"><h2 id="method-topics-heading">Sources and research</h2>' +
      topics.map(([title, content]) => '<details class="today-details"><summary>' + escape(title) + icon("chevron") +
        '</summary><div class="method-sections">' + content + "</div></details>").join("") + "</section>";
  }

  function closeMenu(restoreFocus = false) {
    const sidebar = $("#sidebar");
    if (!sidebar.classList.contains("is-open")) return;
    const toggle = $(".mobile-menu");
    sidebar.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    if (restoreFocus) toggle.focus();
  }

  function showRoute(route, params = new URLSearchParams(), focus = true) {
    if (route === "review" && params.get("next") === "1") {
      const next = reviewQueue()[0];
      const url = new URL(next ? reviewHref(next) : "#review", location.href);
      history.replaceState(null, "", url);
      const target = routeFromUrl(url);
      return showRoute(target.name, target.params, focus);
    }
    if (route === currentRoute && params.toString() === currentSearch) return;
    if ((currentRoute === "writing" || currentRoute === "signs") && route !== currentRoute) window.PinWriting?.hide();
    if (currentRoute === "paragraphs" && route !== "paragraphs") window.PinParagraphs?.hide();
    if (scenes.has(currentRoute) && currentRoute !== route) window.PinSceneGames?.hide();
    if (currentRoute === "quiz" && route !== "quiz") window.PinBankQuiz?.hide();
    if (currentRoute === "voice-album" && route !== "voice-album") window.PinVoiceAlbum?.hide();
    if (currentRoute === "backup" && route !== "backup") window.PinProgressBackup?.hide();
    currentRoute = route;
    currentSearch = params.toString();
    closeMenu();
    const reviewList = route === "review" && !params.has("rank");
    const view = reviewList ? "review" : modes.has(route) ? "practice" : spoken.has(route) ? "spoken" :
      scenes.has(route) ? "scene" : route === "signs" ? "writing" : route;
    const spokenReview = view === "spoken" && params.get("due") === "1";
    document.querySelectorAll("[data-view]").forEach((element) => { element.hidden = element.id !== "view-" + view; });
    const navRoute = spokenReview ? "review" : spoken.has(route) ? "words" : gameRoutes.has(route) ? "play" : route === "voice-album" ? "paragraphs" : route;
    const mobileHome = $(".mobile-home");
    if (route === "today") mobileHome.setAttribute("aria-current", "page");
    else mobileHome.removeAttribute("aria-current");
    document.querySelectorAll(".nav-link[data-route]").forEach((link) => {
      if (link.dataset.route === navRoute) {
        link.setAttribute("aria-current", "page");
        const more = link.closest("details");
        if (more) more.open = true;
      } else link.removeAttribute("aria-current");
    });
    if (reviewList) {
      reviewVisible = reviewPageSize;
      renderReviewList();
    }
    if (view === "practice") {
      setText("#practice-heading", practiceTitles[route]);
      $("#tone-attribution").hidden = route !== "tones";
      if (study) study.start(route, params);
      else setText("#practice-content", "Practice could not load. Reload the page to try again.");
    }
    if (view === "spoken") {
      $("#spoken-tabs").hidden = spokenReview;
      $("#spoken-reading-return").hidden = spokenReview || params.get("from") !== "reading";
      setText("#spoken-heading", spokenReview ? "Review" : "Words and sentences");
      document.querySelectorAll("[data-spoken-tab]").forEach((link) => {
        const tab = link.dataset.spokenTab;
        if (tab === route) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
        link.href = "#" + tab + (params.has("char") ? "?" + new URLSearchParams({ char: params.get("char") }) : "");
      });
      const content = $("#spoken-content");
      const error = $("#spoken-load-error");
      content.hidden = true;
      error.hidden = true;
      try {
        if (!window.PinSpoken?.show(route, params)) throw new Error("Spoken lessons unavailable");
        content.hidden = false;
      } catch (failure) {
        console.error(failure);
        error.querySelector("a").href = "?" + new URLSearchParams({ ...Object.fromEntries(params), view: route, retry: Date.now() });
        error.hidden = false;
      }
    }
    if (view === "writing") {
      const isSign = route === "signs";
      setText("#writing-heading", isSign ? "Fix the sign" : "Write characters");
      $("#sign-game-back").hidden = !isSign;
      $("#sign-game-link").hidden = isSign;
      if (window.PinWriting) window.PinWriting.show(params, isSign);
      else $("#writing-content").innerHTML = '<p class="panel writing-error" role="status">Writing practice couldn’t load. ' +
        '<a class="text-link" href="?view=writing" data-reload>Reload writing practice</a></p>';
    }
    if (view === "scene") {
      setText("#scene-heading", route === "friend" ? "Find your friend" : "Take the café order");
      window.PinSceneGames?.show($("#scene-content"), route);
    }
    if (view === "quiz") window.PinBankQuiz?.show($("#quiz-content"));
    if (view === "voice-album") window.PinVoiceAlbum?.show($("#voice-album-content"), params);
    if (view === "backup") window.PinProgressBackup?.show($("#backup-content"));
    if (view === "paragraphs") {
      if (window.PinParagraphs) window.PinParagraphs.show(params);
      else $("#paragraph-content").innerHTML = '<p class="panel writing-error" role="status">Paragraph practice couldn’t load. ' +
        '<a class="text-link" href="?view=paragraphs" data-reload>Reload paragraph practice</a></p>';
    }
    if (view === "word-bank") window.PinWordBankPage?.show(params);
    if (view === "methods" && !$("#method-content").hasChildNodes()) renderMethods();
    if (route === "today") {
      renderDashboard();
      window.PinDailyConversation?.render($("#today-conversation"));
    }
    if (route === "characters") {
      const rank = params.get("rank");
      if (rank && /^\d+$/.test(rank)) {
        $("#search").value = "#" + rank;
        $("#filter").value = "all";
        lookedUpRank = true;
        libraryPage = 0;
      } else if (lookedUpRank) {
        $("#search").value = "";
        lookedUpRank = false;
        libraryPage = 0;
      }
      renderLibrary();
    }
    const heading = $("#view-" + view + " h1");
    document.title = (heading?.textContent || "Study") + " · Pín";
    if (focus) {
      window.scrollTo(0, 0);
      heading?.setAttribute("tabindex", "-1");
      (heading || $("#main")).focus({ preventScroll: true });
    }
  }

  function routeFromUrl(url) {
    const [route, search] = url.hash.slice(1).split("?", 2);
    if (route === "main") return null;
    const name = route || url.searchParams.get("view");
    const params = new URLSearchParams(search || (route ? "" : url.searchParams));
    params.delete("view");
    params.delete("retry");
    return { name, params };
  }

  function followRoute(url, route) {
    if (url.href !== location.href) history.pushState(null, "", url);
    if (route.name === currentRoute && route.params.toString() === currentSearch) {
      closeMenu($("#sidebar").contains(document.activeElement));
      return;
    }
    showRoute(route.name, route.params);
  }

  function navigate(route) {
    const url = new URL("#" + (routes.has(route) ? route : "today"), location.href);
    followRoute(url, routeFromUrl(url));
  }

  function readRoute(focus = true) {
    const route = routeFromUrl(new URL(location.href));
    if (route) showRoute(routes.has(route.name) ? route.name : "today", route.params, focus);
  }

  window.PinApp = { navigate, characterLimit, wordConnection, writingConnection, paragraphConnection, recordStep, recordReviewResult };
  window.addEventListener("hashchange", () => {
    readRoute();
  });
  window.addEventListener("popstate", () => readRoute());
  window.addEventListener("pin:progress", () => {
    renderDashboard();
    if (currentRoute === "characters") renderLibrary();
    if (!$("#view-review").hidden) renderReviewList();
  });
  window.addEventListener("pin:bank", () => {
    if (currentRoute === "today") renderDashboard();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    renderDashboard();
    if (currentRoute === "characters") renderLibrary();
    if (!$("#view-review").hidden) renderReviewList();
    if (currentRoute === "today") window.PinDailyConversation?.render($("#today-conversation"));
  });
  $("#daily-review-more").addEventListener("click", () => {
    const previous = reviewVisible;
    reviewVisible += reviewPageSize;
    renderReviewList();
    $("#daily-review-list").children[previous]?.querySelector("a")?.focus();
  });
  $(".mobile-menu").addEventListener("click", (event) => {
    const opened = $("#sidebar").classList.toggle("is-open");
    event.currentTarget.setAttribute("aria-expanded", String(opened));
    if (opened) ($("#sidebar [aria-current]") || $("#sidebar .nav-link"))?.focus();
  });
  window.matchMedia?.("(max-width: 820px)")?.addEventListener?.("change", (event) => {
    if (!event.matches) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && $("#sidebar").classList.contains("is-open")) {
      event.preventDefault();
      closeMenu(true);
    }
  });
  document.addEventListener("focusin", (event) => {
    if (!event.target.closest?.("#sidebar, .mobile-menu")) closeMenu();
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest("#clear-character-search")) {
      $("#search").value = "";
      lookedUpRank = false;
      libraryPage = 0;
      renderLibrary();
      $("#search").focus();
      return;
    }
    const anchor = event.target.closest("a[href]");
    if (anchor && !anchor.hasAttribute("data-reload") && !anchor.target && !anchor.hasAttribute("download") &&
        !event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
      const url = new URL(anchor.href);
      const route = routeFromUrl(url);
      if (url.origin === location.origin && url.pathname === location.pathname && routes.has(route?.name)) {
        try {
          followRoute(url, route);
          event.preventDefault();
          return;
        } catch (failure) {
          console.error(failure);
        }
      }
    }
    const audio = event.target.closest("[data-speak]");
    if (audio && study) {
      const feedback = audio.closest(".character-detail, .spoken-card, .paragraph-card, .bank-library, .home-conversation")?.querySelector("[data-audio-status]");
      if (feedback) feedback.textContent = "";
      study.speak(audio.dataset.speak, audio).then((played) => {
        if (!played && feedback) feedback.textContent = "Mandarin audio is unavailable. Check your device’s speech settings and try again.";
      });
    }
    if (!event.target.closest("#sidebar, .mobile-menu") || event.target.closest("#sidebar a")) {
      closeMenu($("#sidebar").contains(document.activeElement));
    }
  });
  $("#search").addEventListener("input", () => {
    lookedUpRank = false;
    libraryPage = 0;
    renderLibrary();
  });
  $("#filter").addEventListener("change", () => {
    libraryPage = 0;
    renderLibrary();
  });
  $("#character-extension").addEventListener("change", (event) => {
    extensionEnabled = event.target.checked;
    try { localStorage.setItem(extensionKey, String(extensionEnabled)); } catch { /* Keep the current selection in this tab. */ }
    libraryPage = 0;
    renderLibrary();
    renderDashboard();
  });
  $("#character-prev").addEventListener("click", () => {
    libraryPage -= 1;
    renderLibrary();
    $("#character-results summary")?.focus();
  });
  $("#character-next").addEventListener("click", () => {
    libraryPage += 1;
    renderLibrary();
    $("#character-results summary")?.focus();
  });

  renderDashboard();
  if (location.hash === "#main") showRoute("today", new URLSearchParams(), false);
  else readRoute(false);
})();
