(() => {
  "use strict";

  const host = document.getElementById("paragraph-content");
  const engine = window.PinParagraphEngine;
  const bank = window.PinWordBank;
  const speech = window.PinParagraphSpeech;
  const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (text) => String(text ?? "").replace(/[&<>"']/g, (match) => escapes[match]);
  const icon = (id) => '<svg class="icon" aria-hidden="true"><use href="#icon-' + id + '"/></svg>';
  let reason;
  let pinyinVisible = true;
  let translationVisible = false;
  let retelling = false;
  let helpOpen = false;
  let contextOpen = false;
  let feedback = "";
  let speechCardId;
  let focusWord = "";
  let savedPrompt;
  let routeRevision = 0;
  let displayedKnown;
  let lookupWords = new Map();

  function control(label, action, kind = "secondary", attributes = "") {
    return '<button type="button" class="button button-' + kind + '" data-paragraph="' + action +
      '"' + attributes + ">" + esc(label) + "</button>";
  }

  function listen(text, label = "Listen") {
    return '<button type="button" class="button button-secondary" data-speak="' + esc(text) +
      '">' + icon("volume") + esc(label) + "</button>";
  }

  function renderTokens(tokens) {
    return tokens.map((token, index) => {
      if (!token.word || token.known || !token.entry) return esc(token.text);
      const { pinyin, gloss } = token.entry;
      const word = esc(token.word);
      const label = pinyinVisible && pinyin ? '<ruby class="paragraph-ruby"><span>' + esc(token.text) +
        '</span><rt lang="zh-Latn-pinyin">' + esc(pinyin) + "</rt></ruby>" : esc(token.text);
      return '<span class="paragraph-term"><button type="button" class="paragraph-unknown" data-paragraph="pronounce" data-speak="' +
        word + '" data-lookup-word="' + word + '" aria-describedby="paragraph-tip-' + index + '" aria-label="Look up ' + word +
        '">' + label + '</button><span class="paragraph-tooltip" role="tooltip" id="paragraph-tip-' +
        index + '"><strong lang="zh-Latn-pinyin">' + esc(pinyin) + '</strong><span lang="en">' +
        esc(gloss) + "</span></span></span>";
    }).join("");
  }

  function glossary(words, reading = false) {
    if (!words.length) return "";
    return '<dl class="paragraph-glossary">' + words.map((word) =>
      '<div class="paragraph-glossary-row"><dt><button class="paragraph-word-audio" type="button" lang="zh-Hans" data-speak="' +
      esc(word.word) + (reading ? '" data-paragraph="lookup" data-lookup-word="' + esc(word.word) : "") +
      '" aria-label="Pronounce ' + esc(word.word) + '">' + esc(word.word) + " " + icon("volume") +
      '</button></dt><dd><strong lang="zh-Latn-pinyin">' + esc(word.pinyin) + '</strong><p>' + esc(word.gloss) +
      "</p></dd></div>"
    ).join("") + "</dl>";
  }

  function renderGate(state) {
    if (reason === "unavailable" || !engine) {
      return '<section class="panel paragraph-card paragraph-start"><h2 id="paragraph-scene" tabindex="-1">Reading practice couldn’t load</h2>' +
        '<p>Reload the page to try again.</p><a class="button button-primary" href="?view=read" data-reload>Reload page</a></section>';
    }
    if (reason === "no-focus") {
      return '<section class="panel paragraph-card paragraph-start"><h2 id="paragraph-scene" tabindex="-1">Try another passage</h2>' +
        '<p>Learn a few more words to read a passage with <b lang="zh-Hans">' + esc(focusWord) + '</b>.</p>' +
        '<a class="button button-primary" href="#read">See all passages</a></section>';
    }
    const locked = state.knownCount < state.minimumKnown;
    const next = state.next;
    const familiarPercent = Math.floor((state.coverage || 0) * 100);
    const progress = locked
      ? '<progress aria-label="Words learned" max="' + state.minimumKnown + '" value="' + Math.min(state.knownCount, state.minimumKnown) +
        '"></progress><strong>' + state.knownCount.toLocaleString() + " of " + state.minimumKnown + " words learned</strong>"
      : '<progress aria-label="Words you know in the closest passage" max="70" value="' + Math.min(70, familiarPercent) +
        '"></progress><strong>You know ' + familiarPercent + "% of the words in the closest passage</strong>";
    const planCopy = next ? "<p>Learn " + next.totalNeeded + (next.totalNeeded === 1 ? " more word" : " more words") +
      " to read <strong>" + esc(next.title) + "</strong>. Lessons teach them first.</p>" : "";
    return '<section class="panel paragraph-card paragraph-start"><h2 id="paragraph-scene" tabindex="-1">Your first passage is almost ready</h2>' +
      "<p>A passage opens when you know at least " + state.minimumKnown + " words and 70% of the words in it.</p>" +
      '<div class="paragraph-gate-meter">' + progress + "</div>" + planCopy +
      '<div class="paragraph-controls"><a class="button button-primary" href="#lesson">' +
      (window.PinLessons?.inProgress() ? "Continue lesson" : "Learn 5 new words") + "</a></div>" +
      (next?.words.length ? '<details class="paragraph-suggestions"' + (contextOpen ? " open" : "") + "><summary>Words you’ll learn</summary>" +
        glossary(next.words) + "</details>" : "") +
      '<p class="audio-message" data-audio-status role="status" aria-atomic="true"></p></section>';
  }

  function renderParagraph(state) {
    const card = state.current;
    const context = card.contextWords || [];
    const reading = '<p class="paragraph-text" lang="zh-Hans">' + renderTokens(card.tokens) + "</p>" +
      (context.length ? '<p class="paragraph-context-hint">Tap a highlighted word to hear it, see its meaning, and add it to Review.</p>' : "") +
      '<div class="paragraph-controls">' + listen(card.text) + '</div>';
    const speaking = '<div class="paragraph-speaking"><p>' + esc(card.prompt) + "</p></div>" +
      '<div class="paragraph-controls">' + control("Show passage", "retell", "secondary", ' aria-pressed="true"') + "</div>";
    const wordNotes = context.length ? '<details class="paragraph-help"' +
      (contextOpen ? " open" : "") + '><summary>New words</summary>' + glossary(context, true) + "</details>" : "";
    const readingHelp = card.translation || card.prompt || context.length ?
      '<details class="paragraph-reading-help"' + (helpOpen ? " open" : "") +
      '><summary>Reading help</summary><div class="paragraph-controls">' +
      (context.length ? control("Pinyin for new words", "pinyin", "secondary", ' aria-pressed="' + pinyinVisible + '"') : "") +
      (card.translation ? control(translationVisible ? "Hide English" : "Show English", "translation", "secondary", ' aria-pressed="' + translationVisible + '"') : "") +
      (card.prompt ? control("Try from memory", "retell", "secondary", ' aria-pressed="false"') : "") + '</div>' +
      '<p class="paragraph-translation"' + (translationVisible ? "" : " hidden") + ">" + esc(card.translation) + "</p>" +
      wordNotes + '</details>' : "";
    const alternatives = !savedPrompt && (focusWord ? engine.availableFor(focusWord) : state.eligibleParagraphs) > 1;
    const finishedActions = '<a class="button button-primary" href="#today">Back to Today</a>' +
      (alternatives ? control("Read another passage", "next") : focusWord ? '<a class="button button-secondary" href="#read">See all passages</a>' : "");
    const focusNote = savedPrompt ? '<p class="voice-repeat-note">From My recordings</p>' :
      focusWord ? '<div class="flow-bridge paragraph-focus-bridge"><span>Practice <b lang="zh-Hans">' +
      esc(focusWord) + '</b></span><a class="text-link" href="#read">See all passages</a></div>' : "";
    return focusNote + '<article class="paragraph-layout paragraph-card"><div class="panel paragraph-sheet">' +
      '<h2 id="paragraph-scene" tabindex="-1">' + esc(card.title) + '</h2>' +
      (card.totalTokenCount ? '<p class="paragraph-step">You know ' + card.knownTokenCount + " of " + card.totalTokenCount + " words.</p>" : "") +
      (retelling ? speaking : reading) + '<p class="audio-message" data-audio-status role="status" aria-atomic="true"></p></div>' +
      '<div id="paragraph-speech"></div><div class="panel paragraph-tools">' +
      (retelling ? "" : readingHelp) + '<div class="paragraph-footer">' +
      (savedPrompt ? '<a class="button button-secondary" href="#voice-album">Back to My recordings</a>' :
        card.completed ? finishedActions :
        control("I’ve read it", "complete", "primary") + (alternatives ? control("Show a different passage", "next") : "")) +
      '</div></div></article>';
  }

  function render(focusSelector) {
    const state = savedPrompt ? { current: savedCard(savedPrompt), storageAvailable: true } : engine.getState();
    if (focusWord && !matchesFocus(state.current)) state.current = null;
    displayedKnown = readKnown();
    lookupWords = new Map((state.current?.contextWords || []).map((entry) => [entry.word, entry]));
    const oldSpeech = host.querySelector("#paragraph-speech");
    const preserve = oldSpeech && state.current && speechCardId === state.current.id;
    if (!preserve) speech?.dispose();
    host.innerHTML = (state.current ? renderParagraph(state) : renderGate(state)) +
      '<p class="paragraph-feedback" role="status" aria-atomic="true">' + esc(feedback) + "</p>";
    host.querySelector(".paragraph-reading-help")?.addEventListener("toggle", (event) => { helpOpen = event.currentTarget.open; });
    host.querySelector(".paragraph-help, .paragraph-suggestions")?.addEventListener("toggle", (event) => { contextOpen = event.currentTarget.open; });
    if (!state.storageAvailable) host.insertAdjacentHTML("beforeend", '<p class="paragraph-note">Paragraph progress is available in this tab only.</p>');
    const nextSpeech = host.querySelector("#paragraph-speech");
    if (preserve) nextSpeech.replaceWith(oldSpeech);
    else if (nextSpeech && speech) {
      speech.mount(nextSpeech, state.current);
      speechCardId = state.current.id;
    }
    if (focusSelector) host.querySelector(focusSelector)?.focus({ preventScroll: true });
  }

  function resetPractice() {
    translationVisible = false;
    retelling = false;
    helpOpen = false;
    contextOpen = false;
    feedback = "";
  }

  function nextParagraph() {
    const result = engine.generate(focusWord);
    reason = result.reason;
    resetPractice();
  }

  function savedCard(prompt) {
    const known = readKnown();
    const source = prompt.tokens?.length ? prompt.tokens : engine?.tokenize(prompt.text) || [{ text: prompt.text }];
    const contextWords = new Map();
    const tokens = source.map((token) => {
      if (!token.word) return token;
      const learned = known.has(token.word);
      if (!learned && token.entry) contextWords.set(token.word, token.entry);
      return { ...token, known: learned };
    });
    return {
      ...prompt,
      id: "saved:" + JSON.stringify([prompt.kind, prompt.id, prompt.text]),
      combinationId: prompt.id,
      tokens,
      contextWords: [...contextWords.values()],
      totalTokenCount: tokens.filter((token) => token.word).length,
      knownTokenCount: tokens.filter((token) => token.word && token.known).length,
    };
  }

  async function showSaved(takeId, revision) {
    speech?.dispose();
    speechCardId = undefined;
    focusWord = "";
    resetPractice();
    host.innerHTML = '<p class="voice-album-status" role="status">Loading your saved passage…</p>';
    try {
      const prompt = await window.PinVoiceAlbum?.readPrompt(takeId);
      if (revision !== routeRevision) return;
      if (!prompt) {
        host.innerHTML = '<section class="panel paragraph-card paragraph-start"><h2>Saved passage unavailable</h2>' +
          '<p>This recording may have been removed or saved on another device.</p>' +
          '<a class="button button-primary" href="#voice-album">Open My recordings</a></section>';
        return;
      }
      savedPrompt = prompt;
      render();
    } catch {
      if (revision !== routeRevision) return;
      host.innerHTML = '<section class="panel paragraph-card paragraph-start"><h2>Couldn’t load your saved passage</h2>' +
        '<p>Check that this browser allows site storage, then try from your album again.</p>' +
        '<a class="button button-primary" href="#voice-album">Open My recordings</a></section>';
    }
  }

  function matchesFocus(card) {
    return Boolean(card && (!focusWord || (bank.has(focusWord) && card.tokens.some((token) => token.word === focusWord))));
  }

  function show(params = new URLSearchParams()) {
    const revision = ++routeRevision;
    savedPrompt = undefined;
    displayedKnown = undefined;
    lookupWords.clear();
    const takeId = params.get("take");
    if (takeId) return void showSaved(takeId, revision);
    if (!engine || !bank) {
      reason = "unavailable";
      host.innerHTML = renderGate({});
      return;
    }
    focusWord = (params.get("word") || "").trim();
    reason = null;
    if (!matchesFocus(engine.getState().current)) nextParagraph();
    render();
  }

  function hide() {
    routeRevision += 1;
    savedPrompt = undefined;
    displayedKnown = undefined;
    lookupWords.clear();
    speech?.dispose();
    speechCardId = undefined;
  }

  function readKnown() {
    return new Set((bank?.getWords() || []).map(({ word }) => word));
  }

  function reconcileKnown() {
    if (!displayedKnown) return;
    const current = readKnown();
    if (current.size === displayedKnown.size && [...current].every((word) => displayedKnown.has(word))) return;
    if (!savedPrompt && !matchesFocus(engine.getState().current)) nextParagraph();
    render();
  }

  window.addEventListener("pin:bank", reconcileKnown);
  window.addEventListener("pin:progress", reconcileKnown);
  window.addEventListener("storage", (event) => {
    if (!event.key || event.key === "pin.learning.v1" || event.key === "pin.wordBank.v1") reconcileKnown();
  });

  function fitTooltip(token) {
    const tooltip = token.querySelector(".paragraph-tooltip");
    tooltip.style.setProperty("--tip-shift", "0px");
    const bounds = tooltip.getBoundingClientRect();
    if (!bounds.width) return;
    const inset = 12;
    const rightEdge = document.documentElement.clientWidth - inset;
    const shift = bounds.left < inset ? inset - bounds.left :
      bounds.right > rightEdge ? rightEdge - bounds.right : 0;
    tooltip.style.setProperty("--tip-shift", shift + "px");
  }

  function revealTooltip(event) {
    const token = event.target.closest(".paragraph-term");
    if (!token) return;
    token.removeAttribute("data-dismissed");
    fitTooltip(token);
  }

  function scheduleLookup(button) {
    const entry = lookupWords.get(button.dataset.lookupWord);
    if (!entry || bank?.has(entry.word)) return;
    const result = window.PinReviewSchedule?.queueLookup(entry);
    if (!result) return;
    feedback = entry.word + (result.saved === false ? " added to Review for this session." : " added to Review.");
    const status = host.querySelector(".paragraph-feedback");
    if (status) status.textContent = feedback;
  }
  host.addEventListener("pointerover", revealTooltip);
  host.addEventListener("focusin", revealTooltip);

  host.addEventListener("click", (event) => {
    const button = event.target.closest("[data-paragraph]");
    if (!button || button.disabled) return;
    const action = button.dataset.paragraph;
    if (action === "lookup" || action === "pronounce") scheduleLookup(button);
    if (action === "lookup") return;
    if (action === "pronounce") {
      const token = button.closest(".paragraph-term");
      token.removeAttribute("data-dismissed");
      const open = token.hasAttribute("data-open");
      host.querySelectorAll(".paragraph-term[data-open]").forEach((element) => element.removeAttribute("data-open"));
      if (!open) {
        token.setAttribute("data-open", "");
        fitTooltip(token);
      }
      return;
    }
    const readingHelp = host.querySelector(".paragraph-reading-help");
    const wordNotes = host.querySelector(".paragraph-help, .paragraph-suggestions");
    if (readingHelp) helpOpen = readingHelp.open;
    if (wordNotes) contextOpen = wordNotes.open;
    let focus = '[data-paragraph="' + action + '"]';
    if (action === "pinyin") pinyinVisible = !pinyinVisible;
    if (action === "translation") translationVisible = !translationVisible;
    if (action === "retell") retelling = !retelling;
    if (action === "next") {
      nextParagraph();
      focus = "#paragraph-scene";
      host.scrollIntoView({ block: "nearest" });
    }
    if (action === "complete") {
      const previous = engine.getState();
      const result = engine.complete(previous.current?.id);
      if (result.completed > previous.completed) window.PinApp?.record("read");
      feedback = "Passage complete.";
      focus = ".paragraph-footer a, .paragraph-footer button";
    }
    render(focus);
  });
  document.addEventListener("click", (event) => {
    if (event.target.closest(".paragraph-term")) return;
    host.querySelectorAll(".paragraph-term[data-open]").forEach((element) => element.removeAttribute("data-open"));
  });
  host.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    host.querySelectorAll(".paragraph-term:is([data-open], :hover, :focus-within)").forEach((element) => {
      element.removeAttribute("data-open");
      element.setAttribute("data-dismissed", "");
    });
  });
  window.PinParagraphs = { show, hide };
})();
