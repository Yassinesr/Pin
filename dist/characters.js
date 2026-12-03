(() => {
  "use strict";

  const entries = window.CURRICULUM || [];
  const corpus = window.CORPUS || {};
  const byRank = new Map(entries.map((entry) => [entry.rank, entry]));
  const byCharacter = new Map(entries.map((entry) => [entry.char, entry]));
  const progressKey = "pin.writing.v1";
  const chunkSize = 50;
  const pageSize = 30;
  const host = document.getElementById("characters-content");
  const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (mark) => escapes[mark]);
  const clean = (text) => String(text || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
  const chunks = new Map();
  const progress = loadProgress();
  let ui;
  let writer;
  let writerSize = 0;
  let currentData;
  let active;
  let resizeObserver;
  let page = 0;

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey));
      return {
        lastRank: byRank.has(saved?.lastRank) ? saved.lastRank : null,
        mode: saved?.mode === "memory" ? "memory" : "trace",
        written: new Set(Array.isArray(saved?.written) ? saved.written.filter((rank) => byRank.has(rank)) : []),
      };
    } catch {
      return { lastRank: null, mode: "trace", written: new Set() };
    }
  }

  function saveProgress() {
    try {
      const { lastRank, mode, written } = progress;
      localStorage.setItem(progressKey, JSON.stringify({ lastRank, mode, written: [...written] }));
      return true;
    } catch {
      return false;
    }
  }

  // Characters that appear in the learner's own words come first in the "In my words" view.
  function wordsByCharacter() {
    const map = new Map();
    for (const entry of window.PinWordBank?.getEntries() || []) {
      for (const han of new Set(Array.from(entry.word))) {
        if (!byCharacter.has(han)) continue;
        if (!map.has(han)) map.set(han, []);
        map.get(han).push(entry);
      }
    }
    return map;
  }

  function mount() {
    if (ui) return ui;
    host.innerHTML = `
      <div class="characters-layout">
        <section class="panel character-sheet" aria-labelledby="character-title" data-audio-scope>
          <div class="character-info">
            <div class="character-head">
              <h2 id="character-title" class="character-glyph" lang="zh-Hans" tabindex="-1"></h2>
              <div class="character-facts">
                <p class="character-pinyin" lang="zh-Latn-pinyin"></p>
                <p class="character-gloss"></p>
                <p class="character-rank"></p>
              </div>
            </div>
            <button type="button" class="button button-secondary character-listen" data-speak="">${icon("volume")}Listen</button>
            <figure class="character-example">
              <figcaption>In use</figcaption>
              <p class="character-example-hanzi" lang="zh-Hans"></p>
              <p class="character-example-pinyin" lang="zh-Latn-pinyin"></p>
              <p class="character-example-english"></p>
              <p class="character-note"></p>
              <button type="button" class="button button-secondary" data-speak="">${icon("volume")}Hear it</button>
            </figure>
            <div class="character-words"></div>
            <details class="character-families" hidden><summary>Character families</summary><div data-family-body></div></details>
            <p class="character-hidden-note" hidden>The character, its example and your words appear once you’ve written it.</p>
            <p class="audio-message" data-audio-status role="status"></p>
          </div>
          <div class="character-writing" aria-label="Writing practice" role="group">
            <div class="writing-modes" role="group" aria-label="Writing mode">
              <button type="button" class="button button-secondary" data-writing="trace" aria-pressed="true">Trace</button>
              <button type="button" class="button button-secondary" data-writing="memory" aria-pressed="false">From memory</button>
            </div>
            <p class="writing-help"></p>
            <div class="writing-board">
              <div class="writing-grid" aria-hidden="true"></div>
              <canvas class="writing-target" aria-hidden="true" hidden></canvas>
            </div>
            <p class="writing-progress"></p>
            <p class="writing-status" role="status" aria-atomic="true"></p>
            <div class="writing-actions">
              <button type="button" class="button button-secondary" data-writing="watch">Watch strokes</button>
              <button type="button" class="button button-secondary" data-writing="hint">Hint</button>
              <button type="button" class="button button-secondary" data-writing="reset">Start over</button>
              <button type="button" class="button button-primary" data-writing="retry" hidden>Try loading again</button>
            </div>
            <nav class="character-steps" aria-label="Neighbouring characters">
              <a class="button button-secondary" data-step-link="previous">Previous</a>
              <a class="button button-secondary" data-step-link="next">Next character</a>
            </nav>
          </div>
        </section>
        <section class="panel character-browser" aria-labelledby="character-browser-title">
          <div class="character-browser-head">
            <h2 id="character-browser-title">All characters</h2>
            <p class="character-browser-intro"></p>
          </div>
          <div class="character-tools">
            <label class="library-search">${icon("search")}<span class="sr-only">Find a character</span>
              <input type="search" placeholder="Character, pinyin, meaning or rank" autocomplete="off" data-character-search></label>
            <div class="character-filters" role="group" aria-label="Show">
              <button type="button" class="button button-secondary" data-character-filter="all" aria-pressed="true">All</button>
              <button type="button" class="button button-secondary" data-character-filter="mine" aria-pressed="false">In my words</button>
              <button type="button" class="button button-secondary" data-character-filter="written" aria-pressed="false">Written</button>
            </div>
          </div>
          <p class="library-count character-count" role="status" aria-live="polite"></p>
          <ol class="character-grid"></ol>
          <div class="pagination" hidden>
            <button class="button button-secondary" type="button" data-character-page="-1">Previous</button><span></span>
            <button class="button button-secondary" type="button" data-character-page="1">Next</button>
          </div>
        </section>
      </div>`;
    const $ = (selector) => host.querySelector(selector);
    ui = {
      sheet: $(".character-sheet"),
      glyph: $(".character-glyph"),
      pinyin: $(".character-pinyin"),
      gloss: $(".character-gloss"),
      rank: $(".character-rank"),
      listen: $(".character-listen"),
      example: $(".character-example"),
      exampleHanzi: $(".character-example-hanzi"),
      examplePinyin: $(".character-example-pinyin"),
      exampleEnglish: $(".character-example-english"),
      exampleAudio: $(".character-example button"),
      note: $(".character-note"),
      words: $(".character-words"),
      families: $(".character-families"),
      hiddenNote: $(".character-hidden-note"),
      board: $(".writing-board"),
      canvas: $(".writing-target"),
      help: $(".writing-help"),
      progress: $(".writing-progress"),
      status: $(".writing-status"),
      trace: $('[data-writing="trace"]'),
      memory: $('[data-writing="memory"]'),
      watch: $('[data-writing="watch"]'),
      hint: $('[data-writing="hint"]'),
      reset: $('[data-writing="reset"]'),
      retry: $('[data-writing="retry"]'),
      previous: $('[data-step-link="previous"]'),
      next: $('[data-step-link="next"]'),
      search: $("[data-character-search]"),
      intro: $(".character-browser-intro"),
      count: $(".character-count"),
      grid: $(".character-grid"),
      pagination: $(".pagination"),
    };
    ui.filter = "all";
    host.addEventListener("click", handleClick);
    ui.search.addEventListener("input", () => { page = 0; renderList(); });
    resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(resizeWriter) : null;
    if (!resizeObserver) window.addEventListener("resize", resizeWriter);
    return ui;
  }

  function href(entry) {
    return "#characters?char=" + encodeURIComponent(entry.char);
  }

  function highlight(text, character) {
    return String(text || "").split(character).map(esc).join("<mark>" + esc(character) + "</mark>");
  }

  // In memory mode the prompt is the sound and meaning only, so anything
  // that shows the character waits until it has been written.
  function renderInfo(session) {
    const { entry, mode, phase } = session;
    const reveal = mode === "trace" || ["complete", "watching", "preview"].includes(phase);
    ui.glyph.textContent = reveal ? entry.char : "？";
    ui.glyph.setAttribute("aria-label", reveal ? entry.char + ", " + entry.pinyin : "Hidden character, " + entry.pinyin);
    ui.pinyin.textContent = entry.pinyin;
    ui.gloss.textContent = entry.gloss;
    ui.listen.dataset.speak = entry.char;
    ui.listen.setAttribute("aria-label", "Listen to " + entry.pinyin);
    const coverage = Number(entry.cumulative);
    const share = coverage ? coverage.toFixed(coverage < 99 ? 1 : 2) + "%" : "";
    ui.rank.textContent = entry.rank === 1 ? "The most common character" + (share ? ", about " + share + " of written Chinese." : ".") :
      "#" + entry.rank.toLocaleString() + " most common." + (share ? " The top " + entry.rank.toLocaleString() + " make up " + share + " of written Chinese." : "");
    ui.example.hidden = !reveal || !entry.example;
    if (entry.example) {
      ui.exampleHanzi.innerHTML = highlight(entry.example, entry.char);
      ui.examplePinyin.textContent = entry.examplePinyin || "";
      ui.exampleEnglish.textContent = entry.translation || "";
      ui.note.textContent = entry.note || "";
      ui.note.hidden = !entry.note;
      ui.exampleAudio.dataset.speak = entry.example;
    }
    const words = wordsByCharacter().get(entry.char) || [];
    ui.words.hidden = !reveal;
    ui.families.hidden = !reveal || !window.PinCharacterFamilies;
    if (!ui.families.hidden) window.PinCharacterFamilies.show(ui.families, entry.char);
    ui.hiddenNote.hidden = reveal;
    ui.words.innerHTML = words.length ? '<h3>In your words</h3><ul class="character-word-list">' + words.slice(0, 8).map((word) =>
      '<li><a href="#word-bank?word=' + encodeURIComponent(word.word) + '"><strong lang="zh-Hans">' + esc(word.word) +
      '</strong><span lang="zh-Latn-pinyin">' + esc(word.pinyin) + "</span></a></li>").join("") + "</ul>" :
      '<h3>In your words</h3><p>None of your words use it yet.</p>';
  }

  function stepLink(link, rank) {
    const entry = byRank.get(rank);
    link.hidden = !entry;
    if (entry) link.href = href(entry);
    else link.removeAttribute("href");
  }

  function setStatus(message, kind = "info") {
    ui.status.dataset.state = kind;
    ui.status.textContent = message;
  }

  function sync(session) {
    const { phase, mode, strokes, accepted } = session;
    renderInfo(session);
    ui.help.textContent = mode === "trace" ? "Trace the grey outline. Lift after each stroke." :
      "Write it from the sound and meaning. Lift after each stroke.";
    ui.canvas.hidden = phase === "loading" || phase === "error";
    ui.progress.textContent = strokes ? accepted + " of " + strokes + " strokes" : "";
    ui.trace.setAttribute("aria-pressed", String(mode === "trace"));
    ui.memory.setAttribute("aria-pressed", String(mode === "memory"));
    ui.trace.disabled = ui.memory.disabled = phase === "loading";
    ui.watch.hidden = phase === "error" || phase === "watching";
    ui.watch.disabled = phase === "loading";
    ui.hint.hidden = phase !== "drawing";
    ui.reset.hidden = phase === "error";
    ui.reset.disabled = phase === "loading";
    ui.reset.textContent = phase === "watching" ? "Stop and write" : phase === "preview" ? "Start writing" :
      phase === "complete" ? "Write again" : "Start over";
    const start = phase === "watching" || phase === "preview";
    ui.reset.classList.toggle("button-primary", start);
    ui.reset.classList.toggle("button-secondary", !start);
    const completed = phase === "complete";
    ui.next.classList.toggle("button-primary", completed);
    ui.next.classList.toggle("button-secondary", !completed);
    ui.retry.hidden = phase !== "error" || !session.retryable;
  }

  async function loadData(entry) {
    const number = String(Math.floor((entry.rank - 1) / chunkSize)).padStart(3, "0");
    if (!chunks.has(number)) {
      const request = fetch("handwriting-data/" + number + ".json").then((response) => {
        if (!response.ok) throw new Error("Stroke data could not load");
        return response.json();
      }).catch((error) => {
        chunks.delete(number);
        throw error;
      });
      chunks.set(number, request);
    }
    return (await chunks.get(number))[entry.char];
  }

  function measureBoard() {
    return Math.min(ui.board.clientWidth, ui.board.clientHeight) || 300;
  }

  function resizeWriter() {
    if (!active || !writer) return;
    const size = measureBoard();
    if (size === writerSize) return;
    writerSize = size;
    writer.updateDimensions({ width: size, height: size, padding: Math.round(size * 0.1) });
  }

  function reportFailure(session, message, retryable = true) {
    if (active !== session) return;
    session.phase = "error";
    session.retryable = retryable;
    sync(session);
    setStatus(message, "error");
  }

  function finish(session, totalMistakes) {
    session.phase = "complete";
    session.accepted = session.strokes;
    const first = !progress.written.has(session.entry.rank);
    progress.written.add(session.entry.rank);
    const saved = saveProgress();
    sync(session);
    if (first) renderList();
    const retries = totalMistakes === 1 ? "1 retry." : totalMistakes + " retries.";
    setStatus((totalMistakes ? "Written with " + retries : "Written. Every stroke matched.") +
      (saved ? "" : " Writing progress is saved in this tab only."), "correct");
  }

  async function beginQuiz(session, resetModel = false) {
    const revision = ++session.revision;
    const current = () => active === session && session.revision === revision;
    session.phase = "loading";
    session.accepted = 0;
    sync(session);
    setStatus("Preparing the writing grid.");
    try {
      if (resetModel) await writer.setCharacter(session.entry.char);
      if (!current()) return;
      const outline = session.mode === "trace";
      await writer.hideCharacter({ duration: 0 });
      if (!current()) return;
      if (outline) await writer.showOutline({ duration: 0 });
      else await writer.hideOutline({ duration: 0 });
      if (!current()) return;
      await writer.quiz({
        leniency: 1.08,
        showHintAfterMisses: outline ? 3 : false,
        acceptBackwardsStrokes: false,
        highlightOnComplete: false,
        onCorrectStroke: ({ strokeNum }) => {
          if (!current()) return;
          session.accepted = strokeNum + 1;
          sync(session);
          if (session.accepted < session.strokes) setStatus("Stroke " + session.accepted + " matched.", "correct");
        },
        onMistake: ({ strokeNum, mistakesOnStroke }) => {
          if (!current()) return;
          const clue = outline && mistakesOnStroke >= 3 ? " Follow the highlighted stroke." : " Check its direction and where it starts.";
          setStatus("Try stroke " + (strokeNum + 1) + " again." + clue, "retry");
        },
        onComplete: ({ totalMistakes }) => {
          if (current()) finish(session, totalMistakes);
        },
      });
      if (!current()) return;
      session.phase = "drawing";
      sync(session);
      setStatus("Draw the first stroke.");
    } catch {
      if (current()) reportFailure(session, "The writing grid couldn’t start. Try loading it again.");
    }
  }

  async function watch(session) {
    const revision = ++session.revision;
    session.phase = "watching";
    session.accepted = 0;
    sync(session);
    setStatus("Showing the strokes in order.");
    try {
      writer.cancelQuiz();
      await writer.hideOutline({ duration: 0 });
      if (active !== session || revision !== session.revision) return;
      await writer.animateCharacter();
      if (active !== session || revision !== session.revision) return;
      session.phase = "preview";
      sync(session);
      setStatus("That’s the stroke order. Select Start writing to try it yourself.");
    } catch {
      if (active === session && revision === session.revision) reportFailure(session, "The stroke preview couldn’t play. Try loading it again.");
    }
  }

  async function select(entry) {
    hideWriter();
    const session = { entry, mode: progress.mode, phase: "loading", strokes: 0, accepted: 0, revision: 0 };
    active = session;
    progress.lastRank = entry.rank;
    saveProgress();
    stepLink(ui.previous, entry.rank - 1);
    stepLink(ui.next, entry.rank + 1);
    sync(session);
    setStatus("Loading the stroke model.");
    renderList();
    if (!window.HanziWriter) {
      reportFailure(session, "Writing practice couldn’t load. Reload the page to try again.", false);
      return;
    }
    try {
      const data = await loadData(entry);
      if (active !== session) return;
      if (!data || !Array.isArray(data.strokes) || !data.strokes.length) {
        reportFailure(session, "Stroke data isn’t available for this character. Choose another one to keep practicing.", false);
        return;
      }
      currentData = data;
      session.strokes = data.strokes.length;
      if (writer) {
        resizeWriter();
        await writer.setCharacter(entry.char);
      } else {
        const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        writerSize = measureBoard();
        writer = window.HanziWriter.create(ui.canvas, entry.char, {
          renderer: "canvas",
          width: writerSize,
          height: writerSize,
          padding: Math.round(writerSize * 0.1),
          showCharacter: false,
          showOutline: false,
          charDataLoader: () => currentData,
          strokeColor: "#1b50b5",
          drawingColor: "#172c47",
          outlineColor: "#6d8ab4",
          highlightColor: "#3074cb",
          drawingWidth: 5,
          strokeFadeDuration: reducedMotion ? 0 : 120,
          drawingFadeDuration: reducedMotion ? 0 : 140,
          strokeAnimationSpeed: 1.25,
          delayBetweenStrokes: reducedMotion ? 125 : 275,
          strokeHighlightSpeed: reducedMotion ? 4 : 2,
        });
      }
      if (active !== session) return;
      resizeObserver?.observe(ui.board);
      await beginQuiz(session);
    } catch {
      reportFailure(session, "The stroke model couldn’t load. Try again.");
    }
  }

  function matches() {
    const raw = ui.search.value.trim();
    const query = clean(raw).replace(/([a-z])[1-5]\b/g, "$1");
    const rank = /^#?\d+$/.test(query) ? Number(query.replace("#", "")) : null;
    const terms = query ? query.split(/\s+/) : [];
    const mine = ui.filter === "mine" ? wordsByCharacter() : null;
    return entries.filter((entry) => {
      if (ui.filter === "written" && !progress.written.has(entry.rank)) return false;
      if (mine && !mine.has(entry.char)) return false;
      if (rank !== null) return entry.rank === rank;
      if (!terms.length) return true;
      const text = clean([entry.char, entry.pinyin, entry.gloss].join(" "));
      return terms.every((term) => text.includes(term)) || raw.includes(entry.char);
    });
  }

  function renderList() {
    if (!ui) return;
    const results = matches();
    const pages = Math.max(1, Math.ceil(results.length / pageSize));
    page = Math.max(0, Math.min(page, pages - 1));
    ui.intro.textContent = entries.length.toLocaleString() + " characters, most common first. The top " +
      Number(corpus.coreCount || 2000).toLocaleString() + " cover " + Number(corpus.coreCoverage || 97).toFixed(0) + "% of written Chinese.";
    for (const button of host.querySelectorAll("[data-character-filter]")) {
      button.setAttribute("aria-pressed", String(button.dataset.characterFilter === ui.filter));
    }
    const written = progress.written.size;
    ui.count.textContent = results.length.toLocaleString() + (results.length === 1 ? " character" : " characters") +
      (written ? " · " + written.toLocaleString() + " written" : "");
    const current = active?.entry.rank;
    ui.grid.innerHTML = results.length ? results.slice(page * pageSize, (page + 1) * pageSize).map((entry) =>
      '<li><a class="character-tile" href="' + href(entry) + '"' + (entry.rank === current ? ' aria-current="true"' : "") +
      ' data-written="' + progress.written.has(entry.rank) + '"><span class="character-tile-rank">#' + entry.rank +
      '</span><strong lang="zh-Hans">' + esc(entry.char) + '</strong><span class="character-tile-pinyin" lang="zh-Latn-pinyin">' +
      esc(entry.pinyin) + '</span><span class="character-tile-gloss">' + esc(entry.gloss) + "</span>" +
      (progress.written.has(entry.rank) ? '<span class="sr-only">, written</span>' : "") + "</a></li>").join("") :
      '<li class="results-empty">' + (ui.filter === "mine" && !ui.search.value.trim() ?
        "<strong>No characters yet</strong><p>Characters from the words you learn appear here.</p>" :
        ui.filter === "written" && !ui.search.value.trim() ? "<strong>Nothing written yet</strong><p>Trace a character above to start.</p>" :
        '<strong>No matching characters</strong><p>Try another search.</p>') + "</li>";
    ui.pagination.hidden = pages <= 1;
    ui.pagination.querySelector("span").textContent = "Page " + (page + 1) + " of " + pages;
    ui.pagination.querySelector('[data-character-page="-1"]').disabled = page === 0;
    ui.pagination.querySelector('[data-character-page="1"]').disabled = page + 1 === pages;
  }

  function pickFromParams(params) {
    const char = params.get("char");
    const rank = Number(params.get("rank"));
    if (char && byCharacter.has(char)) return byCharacter.get(char);
    if (byRank.has(rank)) return byRank.get(rank);
    if (byRank.has(progress.lastRank)) return byRank.get(progress.lastRank);
    const mine = [...wordsByCharacter().keys()].map((han) => byCharacter.get(han))
      .filter((entry) => !progress.written.has(entry.rank)).sort((a, b) => a.rank - b.rank);
    return mine[0] || entries[0];
  }

  function show(params = new URLSearchParams()) {
    if (!entries.length) {
      host.innerHTML = '<p class="panel load-error" role="status">Character data couldn’t load. <a class="text-link" href="?view=characters" data-reload>Reload the page</a></p>';
      return;
    }
    mount();
    const entry = pickFromParams(params);
    const page0 = Math.floor((entry.rank - 1) / pageSize);
    if (!ui.search.value.trim() && ui.filter === "all") page = page0;
    if (active?.entry.rank === entry.rank && active.phase !== "error") {
      renderList();
      return;
    }
    void select(entry);
  }

  function hideWriter() {
    active = null;
    resizeObserver?.disconnect();
    if (!writer) return;
    writer.cancelQuiz();
    void Promise.resolve(writer.pauseAnimation()).catch(() => {});
  }

  function hide() {
    hideWriter();
  }

  function handleClick(event) {
    const filter = event.target.closest("[data-character-filter]");
    if (filter) {
      ui.filter = filter.dataset.characterFilter;
      page = 0;
      renderList();
      return;
    }
    const pager = event.target.closest("[data-character-page]");
    if (pager) {
      page += Number(pager.dataset.characterPage);
      renderList();
      ui.grid.querySelector("a")?.focus();
      return;
    }
    if (event.target.closest(".character-tile, [data-step-link]")) {
      // The router loads the character. Bring the sheet into view on small screens.
      requestAnimationFrame(() => {
        if (ui.sheet.getBoundingClientRect().top < 0) ui.sheet.scrollIntoView({ block: "start", behavior: "smooth" });
      });
      return;
    }
    const button = event.target.closest("[data-writing]");
    const session = active;
    if (!button || button.disabled || !session) return;
    const action = button.dataset.writing;
    if (action === "trace" || action === "memory") {
      if (session.mode === action) return;
      session.mode = action;
      progress.mode = action;
      saveProgress();
      if (session.phase === "error") sync(session);
      else void beginQuiz(session, true);
    } else if (action === "reset") {
      void beginQuiz(session, true);
    } else if (action === "watch") {
      void watch(session);
    } else if (action === "hint") {
      setStatus("Follow the highlighted path for stroke " + (session.accepted + 1) + ".");
      void Promise.resolve(writer.highlightStroke(session.accepted)).catch(() => {
        if (active === session && session.phase === "drawing") setStatus("Try drawing the next stroke again.", "retry");
      });
    } else if (action === "retry") {
      void select(session.entry);
    }
  }

  window.addEventListener("pin:bank", () => {
    if (!ui || host.closest("[data-view]").hidden) return;
    if (active) renderInfo(active);
    renderList();
  });

  window.PinCharacters = { show, hide, has: (han) => byCharacter.has(han) };
})();
