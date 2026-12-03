(() => {
  "use strict";

  const lessonKey = "pin.lesson.v1";
  const lessonSize = 5;
  const reviewLimit = 20;
  const maxAttempts = 3;
  const deck = window.SPOKEN_WORDS || [];
  const engine = () => window.PinParagraphEngine;
  const schedule = () => window.PinReviewSchedule;
  const bank = () => window.PinWordBank;
  const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (mark) => escapes[mark]);
  const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
  const plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const text = (value) => typeof value === "string" && value.trim().length > 0;
  let lesson = null;
  let lessonResult = null;
  let review = null;
  let host = null;
  let mode = "";
  let dailyBeforeTarget = null;

  function shortGloss(gloss) {
    return String(gloss || "").split(";").slice(0, 2).join(";").trim();
  }

  function shuffle(items) {
    const list = [...items];
    for (let index = list.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [list[index], list[other]] = [list[other], list[index]];
    }
    return list;
  }

  const stopwords = new Set(["a", "an", "the", "to", "be", "of", "or", "and", "is", "it", "sth", "sb", "etc", "used", "with", "for", "as", "by"]);
  const senseWords = (gloss) => new Set(String(gloss || "").toLowerCase().match(/[a-z']+/g)?.filter((word) => !stopwords.has(word)) || []);
  const overlaps = (first, second) => [...first].some((word) => second.has(word));

  // Wrong options must not share a meaning word with the answer, so every
  // distractor is clearly wrong (在 "to be at" never sits beside "at; in").
  function choicesFor(entry, pool) {
    const answer = shortGloss(entry.gloss);
    const answerWords = senseWords(answer);
    const allWords = senseWords(entry.gloss);
    const used = new Set([answer.toLowerCase()]);
    const distractors = [];
    for (const candidate of shuffle(pool)) {
      if (distractors.length >= 3) break;
      const gloss = shortGloss(candidate.gloss);
      if (!gloss || candidate.word === entry.word || used.has(gloss.toLowerCase())) continue;
      if (overlaps(senseWords(gloss), allWords) || overlaps(senseWords(candidate.gloss), answerWords)) continue;
      used.add(gloss.toLowerCase());
      distractors.push(gloss);
    }
    return shuffle([answer, ...distractors]);
  }

  function distractorPool(extra = []) {
    return [...extra, ...deck.slice(0, 400)];
  }

  function entryFor(word) {
    const entry = bank()?.getEntry(word);
    return entry ? { word: entry.word, pinyin: entry.pinyin, gloss: entry.gloss, rank: entry.rank } : null;
  }

  function contextFor(entry) {
    return entry.context || engine()?.exampleFor(entry.word) || null;
  }

  function grade(entry, remembered) {
    bank()?.add(entry, "study");
    return schedule()?.grade("word", entry.word, remembered, { source: "study", evidence: "checked" });
  }

  // Lesson state survives a reload so an interrupted lesson can continue.
  function validEntry(entry) {
    return plain(entry) && text(entry.word) && text(entry.pinyin) && text(entry.gloss);
  }

  function readLesson() {
    try {
      const data = JSON.parse(localStorage.getItem(lessonKey));
      if (!plain(data) || !Array.isArray(data.words) || !data.words.length || !data.words.every(validEntry)) return null;
      const words = data.words.map(({ word, pinyin, gloss, rank }) => ({ word, pinyin, gloss, ...(Number.isInteger(rank) ? { rank } : {}) }));
      const known = new Set(words.map(({ word }) => word));
      const phase = data.phase === "check" ? "check" : "meet";
      const index = Number.isInteger(data.index) ? Math.max(0, Math.min(data.index, words.length - 1)) : 0;
      const queue = Array.isArray(data.queue) ? data.queue.filter((word) => known.has(word)) : [];
      const attempts = plain(data.attempts) ? Object.fromEntries(Object.entries(data.attempts)
        .filter(([word, count]) => known.has(word) && Number.isInteger(count) && count >= 0)) : {};
      const firstTry = Array.isArray(data.firstTry) ? data.firstTry.filter((word) => known.has(word)) : [];
      if (phase === "check" && !queue.length) return null;
      return { words, phase, index, queue, attempts, firstTry };
    } catch {
      return null;
    }
  }

  function saveLesson() {
    if (mode === "text-lesson") return;
    try {
      if (lesson) {
        const { words, phase, index, queue, attempts, firstTry } = lesson;
        localStorage.setItem(lessonKey, JSON.stringify({
          words: words.map(({ word, pinyin, gloss, rank }) => ({ word, pinyin, gloss, ...(rank ? { rank } : {}) })),
          phase, index, queue, attempts, firstTry,
        }));
      } else {
        localStorage.removeItem(lessonKey);
      }
    } catch { /* The lesson continues in this tab. */ }
  }

  function inProgress() {
    return Boolean((mode === "text-lesson" ? dailyBeforeTarget?.lesson : lesson) || readLesson());
  }

  function startLesson() {
    const words = engine()?.lessonWords(lessonSize) || [];
    if (!words.length) return null;
    lesson = { words, phase: "meet", index: 0, queue: [], attempts: {}, firstTry: [] };
    lessonResult = null;
    saveLesson();
    return lesson;
  }

  // Move focus without jumping the page, but keep the feedback on screen on small displays.
  function reveal(selector) {
    const target = host.querySelector(selector) || host.querySelector("h2, #study-word");
    if (!target) return;
    target.focus({ preventScroll: true });
    if (selector.includes("continue")) {
      target.closest(".study-feedback")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } else if (host.getBoundingClientRect().top < 0) {
      host.scrollIntoView({ block: "start" });
    }
  }

  function progressBar(label, value, max) {
    return '<div class="study-progress"><span>' + esc(label) + '</span><progress max="' + max + '" value="' + value +
      '" aria-label="' + esc(label) + '"></progress></div>';
  }

  function listenButton(chinese, label = "Listen") {
    return '<button type="button" class="button button-secondary" data-speak="' + esc(chinese) + '">' + icon("volume") + esc(label) + "</button>";
  }

  function highlight(sentence, word) {
    return String(sentence).split(word).map(esc).join("<mark>" + esc(word) + "</mark>");
  }

  function exampleBlock(entry) {
    const context = contextFor(entry);
    if (!context?.text) return "";
    return '<figure class="study-example"><figcaption>' + (context.title ? "From “" + esc(context.title) + "”" : "Example") +
      '</figcaption><p class="study-example-hanzi" lang="zh-Hans">' + highlight(context.text, context.term || entry.word) + "</p>" +
      (context.pinyin ? '<p class="study-example-pinyin" lang="zh-Latn-pinyin">' + esc(context.pinyin) + "</p>" : "") +
      (context.translation ? '<p class="study-example-english">' + esc(context.translation) + "</p>" : "") +
      listenButton(context.text, "Hear the sentence") + "</figure>";
  }

  function meetCard() {
    const entry = lesson.words[lesson.index];
    const last = lesson.index === lesson.words.length - 1;
    return '<section class="panel study-card" data-audio-scope aria-labelledby="study-word">' +
      progressBar("New word " + (lesson.index + 1) + " of " + lesson.words.length, lesson.index + 1, lesson.words.length) +
      '<div class="study-term"><p class="study-word" id="study-word" lang="zh-Hans" tabindex="-1">' + esc(entry.word) + "</p>" +
      '<p class="study-pinyin" lang="zh-Latn-pinyin">' + esc(entry.pinyin) + "</p>" +
      '<p class="study-gloss">' + esc(entry.gloss) + "</p>" + listenButton(entry.word) + "</div>" +
      exampleBlock(entry) +
      '<p class="audio-message" data-audio-status role="status"></p>' +
      '<div class="study-actions">' +
      (lesson.index ? '<button type="button" class="button button-secondary" data-study="previous">Previous</button>' : "") +
      '<button type="button" class="button button-primary" data-study="next">' + (last ? "Check yourself" : "Next word") + "</button></div></section>";
  }

  function choiceCard(entry, label, value, max, choices, state) {
    const answer = shortGloss(entry.gloss);
    const answered = state.answer != null;
    const correct = answered && state.answer === answer;
    const buttons = choices.map((choice, index) => {
      const mark = !answered ? "" : choice === answer ? ' data-result="correct"' : choice === state.answer ? ' data-result="wrong"' : "";
      return '<button type="button" class="study-choice" data-choice="' + index + '"' + mark + (answered ? " disabled" : "") +
        '><span class="study-key" aria-hidden="true">' + (index + 1) + "</span>" + esc(choice) + "</button>";
    }).join("");
    const feedback = answered ? '<div class="study-feedback" data-correct="' + correct + '"><p class="study-verdict">' +
      (correct ? "Right." : "Not quite.") + "</p>" +
      '<p><strong lang="zh-Latn-pinyin">' + esc(entry.pinyin) + "</strong> · " + esc(entry.gloss) + "</p>" +
      (correct ? "" : '<p class="study-again">You’ll see it again ' + (state.final ? "in your next review." : "before this session ends.") + "</p>") +
      '<div class="study-actions">' + listenButton(entry.word) +
      '<button type="button" class="button button-primary" data-study="continue">Continue</button></div></div>' : "";
    return '<section class="panel study-card" data-audio-scope aria-labelledby="study-word">' +
      progressBar(label, value, max) +
      '<p class="study-prompt">What does this word mean?</p>' +
      '<p class="study-word" id="study-word" lang="zh-Hans" tabindex="-1">' + esc(entry.word) + "</p>" +
      '<div class="study-choices" role="group" aria-label="Choose a meaning">' + buttons + "</div>" +
      '<div role="status" aria-live="polite">' + feedback + "</div>" +
      '<p class="audio-message" data-audio-status role="status"></p></section>';
  }

  function checkCard() {
    const word = lesson.queue[0];
    const entry = lesson.words.find((item) => item.word === word);
    lesson.choices ??= choicesFor(entry, distractorPool(lesson.words));
    const done = lesson.words.length - new Set(lesson.queue).size;
    return choiceCard(entry, "Check " + Math.min(done + 1, lesson.words.length) + " of " + lesson.words.length,
      done, lesson.words.length, lesson.choices, lesson);
  }

  function nextStepLinks(primaryFallback) {
    const step = window.PinApp?.nextStep?.() || primaryFallback;
    return '<div class="study-actions">' + (step ? '<a class="button button-primary" href="' + esc(step.href) + '">' + esc(step.label) + "</a>" : "") +
      '<a class="button button-secondary" href="#today">Back to Today</a></div>';
  }

  function targetCopy() {
    const state = engine()?.getState();
    if (!state) return "";
    const next = state.next;
    let copy = "You now know " + state.knownCount.toLocaleString() + (state.knownCount === 1 ? " word." : " words.");
    if (next) copy += " Learn " + next.totalNeeded + " more " + (next.totalNeeded === 1 ? "word" : "words") +
      " to read “" + next.title + "”.";
    else if (!state.reason && state.readableScenes >= state.totalScenes) copy += " You can read every scene in Pín.";
    return copy;
  }

  function lessonDone() {
    const { words, firstTry } = lessonResult;
    const remembered = new Set(firstTry);
    const checked = words.filter((entry) => bank()?.has(entry.word)).length;
    return '<section class="panel study-card study-done" aria-labelledby="study-done-title">' +
      '<h2 id="study-done-title" tabindex="-1">' + checked + " " + (checked === 1 ? "word" : "words") + " checked</h2>" +
      '<ul class="study-summary">' + words.map((entry) => '<li><strong lang="zh-Hans">' + esc(entry.word) + '</strong><span lang="zh-Latn-pinyin">' +
        esc(entry.pinyin) + "</span><span>" + esc(shortGloss(entry.gloss)) + '</span><span class="study-tag" data-first="' +
        remembered.has(entry.word) + '">' + (remembered.has(entry.word) ? "First try" : "Practiced") + "</span></li>").join("") + "</ul>" +
      (mode === "text-lesson" ? '<div class="study-actions"><a class="button button-primary" href="#paste">Back to your text</a></div>' :
        '<p class="study-target">' + esc(targetCopy()) + "</p>" +
        "<p>These words are scheduled for review.</p>" + nextStepLinks()) + "</section>";
  }

  function emptyLesson() {
    if (mode === "text-lesson") return '<section class="panel study-card study-done"><h2 tabindex="-1">Start with your text</h2>' +
      '<p>Open your text to see which words you still need.</p><a class="button button-primary" href="#paste">Open your text</a></section>';
    return '<section class="panel study-card study-done"><h2 tabindex="-1">No new words left</h2>' +
      "<p>You’ve started every word Pín teaches. Keep reviewing and reading.</p>" + nextStepLinks() + "</section>";
  }

  function renderLesson(focus) {
    if (lessonResult) host.innerHTML = lessonDone();
    else if (!lesson) host.innerHTML = emptyLesson();
    else host.innerHTML = lesson.phase === "meet" ? meetCard() : checkCard();
    if (focus) reveal(focus);
  }

  function answerLesson(choice) {
    const word = lesson.queue[0];
    const entry = lesson.words.find((item) => item.word === word);
    const correct = choice === shortGloss(entry.gloss);
    const attempts = (lesson.attempts[word] || 0) + 1;
    lesson.attempts[word] = attempts;
    if (correct && attempts === 1) lesson.firstTry.push(word);
    lesson.answer = choice;
    lesson.final = !correct && attempts >= maxAttempts;
    grade(entry, correct);
    saveLesson();
  }

  function continueLesson() {
    const word = lesson.queue.shift();
    if (lesson.answer !== shortGloss(lesson.words.find((item) => item.word === word).gloss) && !lesson.final) lesson.queue.push(word);
    lesson.answer = null;
    lesson.final = false;
    lesson.choices = null;
    if (!lesson.queue.length) {
      lessonResult = { words: lesson.words, firstTry: lesson.firstTry };
      window.PinApp?.record("learned", lesson.words.filter((entry) => bank()?.has(entry.word)).length);
      lesson = null;
    }
    saveLesson();
  }

  function showLesson(target) {
    host = target;
    mode = "lesson";
    if (!lessonResult) {
      lesson ??= readLesson();
      if (!lesson) startLesson();
    }
    renderLesson("#study-word");
  }

  function showTextLesson(target, words) {
    dailyBeforeTarget = { lesson, lessonResult };
    host = target;
    mode = "text-lesson";
    lesson = words.length ? { words, phase: "meet", index: 0, queue: [], attempts: {}, firstTry: [] } : null;
    lessonResult = null;
    renderLesson("#study-word");
  }

  function leave() {
    if (mode === "text-lesson") {
      ({ lesson, lessonResult } = dailyBeforeTarget);
      dailyBeforeTarget = null;
    }
    if (mode === "lesson" && lessonResult) lessonResult = null;
    if (mode === "review" && review?.done) review = null;
    mode = "";
    window.speechSynthesis?.cancel();
  }

  // Reviews use the same check as lessons: read the word, then pick its meaning.
  function dueWords() {
    return (schedule()?.getDue() || []).filter((card) => card.kind === "word" && entryFor(card.word));
  }

  function startReview() {
    const words = dueWords().slice(0, reviewLimit).map((card) => entryFor(card.word));
    review = { words, queue: words.map(({ word }) => word), attempts: {}, firstTry: [], answer: null, choices: null, done: !words.length };
  }

  function reviewCard() {
    const word = review.queue[0];
    const entry = review.words.find((item) => item.word === word);
    review.choices ??= choicesFor(entry, distractorPool(review.words));
    const done = review.words.length - new Set(review.queue).size;
    return choiceCard(entry, "Review " + Math.min(done + 1, review.words.length) + " of " + review.words.length,
      done, review.words.length, review.choices, review);
  }

  function reviewDone() {
    const total = review.words.length;
    const remaining = dueWords().length;
    if (!total) {
      return '<section class="panel study-card study-done"><h2 tabindex="-1">You’re caught up</h2>' +
        "<p>No words are due for review right now.</p>" + nextStepLinks() + "</section>";
    }
    return '<section class="panel study-card study-done" aria-labelledby="study-done-title">' +
      '<h2 id="study-done-title" tabindex="-1">' + total + (total === 1 ? " word" : " words") + " reviewed</h2>" +
      "<p>" + review.firstTry.length + " of " + total + " remembered on the first try. Missed words come back sooner.</p>" +
      (remaining ? '<p class="study-target">' + remaining + (remaining === 1 ? " more word is" : " more words are") + " due.</p>" : "") +
      nextStepLinks() + "</section>";
  }

  function renderReview(focus) {
    host.innerHTML = review.done ? reviewDone() : reviewCard();
    if (focus) reveal(focus);
  }

  function answerReview(choice) {
    const word = review.queue[0];
    const entry = review.words.find((item) => item.word === word);
    const correct = choice === shortGloss(entry.gloss);
    const attempts = (review.attempts[word] || 0) + 1;
    review.attempts[word] = attempts;
    if (attempts === 1) window.PinApp?.record("reviewed", 1);
    if (correct && attempts === 1) review.firstTry.push(word);
    review.answer = choice;
    review.final = !correct && attempts >= maxAttempts;
    grade(entry, correct);
  }

  function continueReview() {
    const word = review.queue.shift();
    const entry = review.words.find((item) => item.word === word);
    if (review.answer !== shortGloss(entry.gloss) && !review.final) review.queue.push(word);
    review.answer = null;
    review.final = false;
    review.choices = null;
    if (!review.queue.length) review.done = true;
  }

  function showReview(target) {
    host = target;
    mode = "review";
    if (!review || review.done) startReview();
    renderReview("#study-word");
  }

  function handle(action, choiceIndex) {
    if ((mode === "lesson" || mode === "text-lesson") && lesson) {
      if (action === "next") {
        if (lesson.index < lesson.words.length - 1) lesson.index += 1;
        else {
          lesson.phase = "check";
          lesson.queue = shuffle(lesson.words.map(({ word }) => word));
        }
        saveLesson();
        return renderLesson("#study-word");
      }
      if (action === "previous") {
        lesson.index = Math.max(0, lesson.index - 1);
        saveLesson();
        return renderLesson("#study-word");
      }
      if (action === "choice" && lesson.phase === "check" && lesson.answer == null) {
        answerLesson(lesson.choices[choiceIndex]);
        return renderLesson('[data-study="continue"]');
      }
      if (action === "continue" && lesson.answer != null) {
        continueLesson();
        return renderLesson("#study-word");
      }
    }
    if (mode === "review" && review && !review.done) {
      if (action === "choice" && review.answer == null) {
        answerReview(review.choices[choiceIndex]);
        return renderReview('[data-study="continue"]');
      }
      if (action === "continue" && review.answer != null) {
        continueReview();
        return renderReview("#study-word");
      }
    }
  }

  document.addEventListener("click", (event) => {
    if (!host || !mode || !host.contains(event.target)) return;
    const choice = event.target.closest("[data-choice]");
    if (choice && !choice.disabled) return handle("choice", Number(choice.dataset.choice));
    const control = event.target.closest("[data-study]");
    if (control) handle(control.dataset.study);
  });

  document.addEventListener("keydown", (event) => {
    if (!host || !mode || host.closest("[data-view]")?.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest?.("input, select, textarea")) return;
    if (/^[1-4]$/.test(event.key)) {
      const choice = host.querySelector('[data-choice="' + (Number(event.key) - 1) + '"]:not(:disabled)');
      if (choice) {
        event.preventDefault();
        choice.click();
      }
    } else if (event.key === "Enter" && !event.target.closest?.("button, a")) {
      const next = host.querySelector('[data-study="continue"], [data-study="next"]');
      if (next) {
        event.preventDefault();
        next.click();
      }
    }
  });

  window.PinLessons = { showLesson, showTextLesson, showReview, leave, inProgress, dueWords, choicesFor };
})();
