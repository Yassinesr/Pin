(() => {
  "use strict";

  const entries = window.CURRICULUM || [];
  const byRank = new Map(entries.map((entry) => [entry.rank, entry]));
  const byCharacter = new Map(entries.map((entry) => [entry.char, entry]));
  const spokenWords = new Map((window.SPOKEN_WORDS || []).map((entry) => [entry.word, entry]));
  const progressKey = "pin.writing.v1";
  const chunks = new Map();
  const chunkSize = 50;
  const signs = [
    { id: "exit", place: "At the station", label: "出口", char: "口", word: { word: "出口", pinyin: "chūkǒu", gloss: "exit" }, line: "我在出口等你。", meaning: "I’ll wait for you at the exit.", connection: "The same 口 appears in 门口 (ménkǒu), meaning entrance or doorway." },
    { id: "entrance", place: "At the station", label: "入口", char: "入", word: { word: "入口", pinyin: "rùkǒu", gloss: "entrance" }, line: "入口在那边。", meaning: "The entrance is over there." },
    { id: "stairs", place: "At the steps", label: "小心台阶", char: "心", word: { word: "小心", pinyin: "xiǎoxīn", gloss: "be careful" }, line: "慢点儿，小心台阶。", meaning: "Slow down. Watch the steps." },
    { id: "parking", place: "Outside the market", label: "停车场", char: "停", word: { word: "停车场", pinyin: "tíngchēchǎng", gloss: "parking lot" }, line: "停车场就在前面。", meaning: "The parking lot is just ahead." },
    { id: "ticket", place: "At the station", label: "售票处", char: "票", word: { word: "售票处", pinyin: "shòupiàochù", gloss: "ticket office" }, line: "去售票处买票吧。", meaning: "Let’s get tickets at the ticket office." },
    { id: "water", place: "At the water dispenser", label: "开水", char: "开", word: { word: "开水", pinyin: "kāishuǐ", gloss: "boiled water" }, line: "这儿有开水。", meaning: "There’s boiled water here." },
  ];
  const progress = loadProgress();
  let active;
  let ui;
  let writer;
  let writerSize = 0;
  let currentData;
  let resizeObserver;
  let signPlaylist;

  function loadProgress() {
    try {
      const saved = JSON.parse(localStorage.getItem(progressKey));
      return {
        lastRank: saved?.lastRank,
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

  function mount() {
    if (ui) return ui;
    const host = document.getElementById("writing-content");
    if (!host) return null;
    host.innerHTML = `
      <section class="panel sign-task" aria-labelledby="sign-place" hidden>
        <div class="sign-copy">
          <h2 id="sign-place"></h2>
          <p class="sign-task-instruction">A character is missing. Listen to the word, then fill in the sign.</p>
          <button type="button" class="button button-secondary" data-sign-audio="word">Hear the word</button>
          <details class="sign-clue">
            <summary>Show pinyin and meaning</summary>
            <p class="sign-word-clue"></p>
          </details>
        </div>
        <div class="sign-board" role="img"></div>
        <div class="sign-context" hidden>
          <p class="sign-context-hanzi" lang="zh-Hans"></p>
          <p class="sign-context-english"></p>
          <p class="sign-context-connection" hidden></p>
          <button type="button" class="button button-secondary" data-sign-audio="line">Hear the sentence</button>
        </div>
      </section>
      <div class="writing-layout">
        <section class="panel writing-practice" aria-label="Drawing exercise">
          <div class="writing-modes" role="group" aria-label="Writing mode">
            <button type="button" class="button button-secondary" data-writing="trace" aria-pressed="true">Trace</button>
            <button type="button" class="button button-secondary" data-writing="memory" aria-pressed="false">From memory</button>
          </div>
          <p class="writing-help"></p>
          <p class="writing-mobile-cue"><strong lang="zh-Latn-pinyin"></strong><span></span></p>
          <div class="writing-board">
            <div class="writing-grid" aria-hidden="true"></div>
            <canvas class="writing-target" aria-hidden="true" hidden></canvas>
          </div>
          <div class="writing-feedback">
            <p class="writing-progress"></p>
            <p class="writing-status" role="status" aria-atomic="true"></p>
          </div>
          <div class="writing-actions">
            <button type="button" class="button button-secondary" data-writing="watch">Watch strokes</button>
            <button type="button" class="button button-secondary" data-writing="hint">Hint</button>
            <button type="button" class="button button-secondary" data-writing="reset">Start over</button>
            <button type="button" class="button button-primary" data-writing="retry" hidden>Retry loading</button>
          </div>
          <details class="sign-choice-help" hidden>
            <summary>Choose the character instead</summary>
            <div class="sign-choices" role="group" aria-label="Choices for the missing character"></div>
          </details>
        </section>
        <aside class="panel writing-aside" aria-labelledby="writing-reference-title">
          <section class="writing-details">
            <div class="writing-reference-heading">
              <h2 id="writing-reference-title">Current character</h2>
              <p class="writing-rank"></p>
            </div>
            <div class="writing-reference">
              <p class="writing-hanzi" lang="zh-Hans"></p>
              <div>
                <p class="writing-pinyin" lang="zh-Latn-pinyin"></p>
                <p class="writing-caption"></p>
              </div>
            </div>
            <p class="writing-caption writing-bank" hidden><strong>In this word</strong> <span lang="zh-Hans"></span> <span lang="zh-Latn-pinyin"></span><span class="writing-bank-gloss"></span></p>
            <div class="flow-bridge writing-bridge" hidden></div>
          </section>
          <nav class="writing-nav" aria-label="Move between characters">
            <a class="button button-secondary" data-writing-link="previous">Previous</a>
            <a class="button button-secondary" data-writing-link="next">Next character</a>
          </nav>
          <details class="exercise-details writing-find">
            <summary>Find another character</summary>
            <form class="writing-jump">
              <label for="writing-search">Character or rank</label>
              <div class="writing-jump-fields">
                <input id="writing-search" type="text" required autocomplete="off" maxlength="8" placeholder="人 or 7">
                <button class="button button-secondary" type="submit">Find</button>
              </div>
            </form>
          </details>
          <p class="writing-written" hidden></p>
        </aside>
      </div>`;
    const $ = (selector) => host.querySelector(selector);
    ui = {
      host,
      board: $(".writing-board"),
      canvas: $(".writing-target"),
      help: $(".writing-help"),
      mobilePinyin: $(".writing-mobile-cue strong"),
      mobileGloss: $(".writing-mobile-cue span"),
      progress: $(".writing-progress"),
      status: $(".writing-status"),
      rank: $(".writing-rank"),
      glyph: $(".writing-hanzi"),
      pinyin: $(".writing-pinyin"),
      caption: $(".writing-caption"),
      bankWord: $(".writing-bank"),
      bankHanzi: $('.writing-bank [lang="zh-Hans"]'),
      bankPinyin: $('.writing-bank [lang="zh-Latn-pinyin"]'),
      bankGloss: $(".writing-bank-gloss"),
      bridge: $(".writing-bridge"),
      written: $(".writing-written"),
      actions: $(".writing-actions"),
      navigation: $(".writing-nav"),
      previous: $('[data-writing-link="previous"]'),
      next: $('[data-writing-link="next"]'),
      input: $("#writing-search"),
      trace: $('[data-writing="trace"]'),
      memory: $('[data-writing="memory"]'),
      watch: $('[data-writing="watch"]'),
      hint: $('[data-writing="hint"]'),
      reset: $('[data-writing="reset"]'),
      retry: $('[data-writing="retry"]'),
      signTask: $(".sign-task"),
      signPlace: $("#sign-place"),
      signClue: $(".sign-clue"),
      signWordClue: $(".sign-word-clue"),
      signBoard: $(".sign-board"),
      signContext: $(".sign-context"),
      signHanzi: $(".sign-context-hanzi"),
      signEnglish: $(".sign-context-english"),
      signConnection: $(".sign-context-connection"),
      signChoiceHelp: $(".sign-choice-help"),
      signChoices: $(".sign-choices"),
    };
    host.addEventListener("click", handleAction);
    $(".writing-jump").addEventListener("submit", jumpToCharacter);
    ui.input.addEventListener("input", () => ui.input.setCustomValidity(""));
    if (typeof ResizeObserver === "function") {
      resizeObserver = new ResizeObserver(resizeWriter);
    } else {
      window.addEventListener("resize", resizeWriter);
    }
    return ui;
  }

  function characterLimit() {
    return window.PinApp?.characterLimit() ?? window.CORPUS?.coreCount ?? entries.length;
  }

  function rankLink(rank) {
    return "#writing?rank=" + rank;
  }

  function updateLink(link, rank, limit) {
    const allowed = rank >= 1 && rank <= limit && byRank.has(rank);
    link.hidden = !allowed;
    if (allowed) link.href = rankLink(rank);
    else link.removeAttribute("href");
  }

  function jumpToCharacter(event) {
    event.preventDefault();
    const value = ui.input.value.trim();
    const candidate = /^\s*#?\d+$/.test(value) ? byRank.get(Number(value.replace("#", ""))) : byCharacter.get(value);
    if (!candidate || candidate.rank > characterLimit()) {
      const end = characterLimit().toLocaleString();
      ui.input.setCustomValidity("Enter a character in your deck or a rank between 1 and " + end + ".");
      ui.input.reportValidity();
      return;
    }
    if (candidate.rank === active?.entry.rank) {
      ui.input.value = "";
      return;
    }
    const link = rankLink(candidate.rank);
    if (window.location.hash === link) show(new URLSearchParams({ rank: candidate.rank }));
    else window.location.hash = link;
  }

  function setStatus(message, kind = "info") {
    ui.status.dataset.state = kind;
    ui.status.textContent = message;
  }

  function sync(session) {
    const { entry, context, bankWord, phase, mode, strokes, accepted } = session;
    const bridgePhase = phase === "complete" ? phase : mode === "trace" ? mode : "";
    const reveal = bridgePhase || phase === "watching" || phase === "preview";
    ui.glyph.hidden = !reveal;
    ui.glyph.textContent = reveal ? entry.char : "";
    const word = context || bankWord;
    const contextualWord = bridgePhase && word && word.word !== entry.char;
    ui.bankWord.hidden = !contextualWord;
    ui.bankHanzi.textContent = contextualWord ? word.word : "";
    ui.bankPinyin.textContent = contextualWord ? word.pinyin : "";
    ui.bankGloss.textContent = contextualWord ? " · " + word.gloss : "";
    if (session.bridgePhase !== bridgePhase) {
      session.bridgePhase = bridgePhase;
      const wordLink = bridgePhase ? window.PinApp?.wordConnection(entry.char, entry.rank, context?.word) || "" : "";
      const paragraphLink = bridgePhase && word && window.PinWordBank?.has(word.word)
        ? window.PinApp?.paragraphConnection?.(word.word) || "" : "";
      ui.bridge.hidden = !(wordLink || paragraphLink);
      ui.bridge.innerHTML = wordLink + paragraphLink;
    }
    ui.help.textContent = mode === "trace" ? "Trace the lines. Lift after each stroke." :
      "Write from memory. Lift after each stroke.";
    ui.canvas.hidden = phase === "loading" || phase === "error";
    ui.progress.textContent = strokes ? accepted + " of " + strokes + " strokes" : "";
    ui.trace.setAttribute("aria-pressed", String(mode === "trace"));
    ui.memory.setAttribute("aria-pressed", String(mode === "memory"));
    ui.trace.disabled = phase === "loading";
    ui.memory.disabled = phase === "loading";
    ui.watch.disabled = phase === "loading" || phase === "watching" || phase === "error";
    ui.hint.disabled = phase !== "drawing";
    ui.reset.disabled = phase === "loading" || phase === "error";
    ui.watch.hidden = phase === "error" || phase === "watching";
    ui.hint.hidden = phase !== "drawing";
    ui.reset.hidden = phase === "error";
    ui.reset.textContent = phase === "watching" ? "Stop and write" : phase === "preview" ? "Start writing" :
      phase === "complete" ? "Write again" : "Start over";
    const completed = phase === "complete";
    const nextParent = completed ? ui.actions : ui.navigation;
    if (ui.next.parentElement !== nextParent) {
      if (completed) nextParent.prepend(ui.next);
      else nextParent.append(ui.next);
    }
    ui.next.classList.toggle("button-primary", completed);
    ui.next.classList.toggle("button-secondary", !completed);
    const start = phase === "watching" || phase === "preview" || (completed && ui.next.hidden);
    ui.reset.classList.toggle("button-primary", start);
    ui.reset.classList.toggle("button-secondary", !start);
    ui.retry.hidden = phase !== "error" || !session.retryable;
    if (session.sign) {
      ui.signTask.classList.toggle("is-fixed", completed);
      ui.signBoard.replaceChildren(...Array.from(session.sign.label, (character) => {
        const tile = document.createElement("span");
        tile.lang = "zh-Hans";
        const missing = character === entry.char && !completed;
        tile.className = missing ? "sign-missing" : "";
        tile.textContent = missing ? "?" : character;
        return tile;
      }));
      ui.signBoard.setAttribute("aria-label", completed ? session.sign.label : session.sign.label.replace(entry.char, " missing character "));
      ui.signContext.hidden = !completed;
      ui.signChoiceHelp.hidden = completed;
      for (const button of ui.signChoices.children) button.disabled = phase === "loading";
    }
    const written = progress.written.size;
    ui.written.hidden = !written;
    ui.written.textContent = written.toLocaleString() + (written === 1 ? " character written" : " characters written");
  }

  async function loadData(entry) {
    const number = String(Math.floor((entry.rank - 1) / chunkSize)).padStart(3, "0");
    if (!chunks.has(number)) {
      const request = fetch("handwriting-data/" + number + ".json").then((response) => {
        if (!response.ok) throw new Error("Handwriting data could not load");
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
    progress.written.add(session.entry.rank);
    const saved = saveProgress();
    const word = session.bankWord;
    const result = session.sign ? window.PinWordBank?.add([word, session.sign.word], "writing") :
      word ? window.PinWordBank.add(word, "writing") : null;
    window.PinApp?.recordStep?.("writing", { rank: session.entry.rank, word: session.context?.word });
    sync(session);
    const retries = totalMistakes === 1 ? "1 retry." : totalMistakes + " retries.";
    const feedback = totalMistakes ? "Character complete with " + retries : "Character complete. All strokes matched.";
    const wordFeedback = result?.added ? (session.sign ? " Your Word Bank was updated." : " " + word.word + " added to your Word Bank.") : "";
    const persistence = !saved || result?.saved === false ? " Progress is saved in this tab only." : "";
    setStatus((session.sign ? "Sign fixed. " : "") + feedback + wordFeedback + persistence, "correct");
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
      const visibleOutline = session.mode === "trace";
      await writer.hideCharacter({ duration: 0 });
      if (!current()) return;
      if (visibleOutline) await writer.showOutline({ duration: 0 });
      else await writer.hideOutline({ duration: 0 });
      if (!current()) return;
      await writer.quiz({
        leniency: 1.08,
        showHintAfterMisses: visibleOutline ? 3 : false,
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
          const number = strokeNum + 1;
          const clue = visibleOutline && mistakesOnStroke >= 3 ? " Follow the highlighted stroke." : " Check its direction and where it starts.";
          setStatus("Try stroke " + number + " again." + clue, "retry");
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

  function configureSign(sign, nextSign) {
    ui.host.classList.toggle("sign-game", Boolean(sign));
    ui.host.classList.remove("is-assisted");
    ui.signTask.hidden = !sign;
    ui.signChoiceHelp.hidden = !sign;
    ui.mobilePinyin.parentElement.hidden = Boolean(sign);
    ui.signChoiceHelp.open = false;
    ui.next.textContent = sign ? "Next sign" : "Next character";
    if (!sign) return;
    ui.signPlace.textContent = sign.place;
    ui.signClue.open = false;
    ui.signWordClue.textContent = sign.word.pinyin + " · " + sign.word.gloss;
    ui.signHanzi.textContent = sign.line;
    ui.signEnglish.textContent = sign.meaning;
    ui.signConnection.textContent = sign.connection || "";
    ui.signConnection.hidden = !sign.connection;
    const choices = signs.filter((option) => option !== sign).map((option) => option.char).slice(0, 2);
    choices.splice(Math.floor(Math.random() * (choices.length + 1)), 0, sign.char);
    ui.signChoices.replaceChildren(...choices.map((choice) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "button button-secondary";
      button.lang = "zh-Hans";
      button.dataset.signChoice = choice;
      button.textContent = choice;
      return button;
    }));
    ui.next.hidden = false;
    ui.next.href = "#signs?sign=" + nextSign.id;
  }

  async function show(params = new URLSearchParams(), playSign = false) {
    if (!entries.length || !mount()) return;
    hide(true);
    const explicit = params.get("rank");
    const saved = byRank.get(progress.lastRank);
    const limit = characterLimit();
    const sign = playSign ? signs.find(({ id }) => id === params.get("sign")) || signs[0] : null;
    const entry = (sign && byCharacter.get(sign.char)) || (explicit && byRank.get(Number(explicit))) ||
      (saved?.rank <= limit ? saved : entries[0]);
    const requestedWord = spokenWords.get(params.get("word"));
    const context = requestedWord?.word.includes(entry.char) ? requestedWord : null;
    const bankWord = window.PinWordBank?.characterWord(entry);
    const session = { entry, context, bankWord, sign, mode: sign ? "memory" : progress.mode, phase: "loading", strokes: 0, accepted: 0, revision: 0 };
    active = session;
    if (!sign) {
      progress.lastRank = entry.rank;
      saveProgress();
    }
    ui.rank.textContent = "Frequency #" + entry.rank.toLocaleString();
    ui.pinyin.textContent = entry.pinyin;
    ui.caption.textContent = entry.gloss;
    ui.mobilePinyin.textContent = entry.pinyin;
    ui.mobileGloss.textContent = " · " + entry.gloss;
    ui.input.value = "";
    ui.input.setCustomValidity("");
    updateLink(ui.previous, entry.rank - 1, limit);
    updateLink(ui.next, entry.rank + 1, limit);
    if (sign && !signPlaylist) {
      const priority = (item) => Number(Boolean(window.PinWordBank?.has(item.word.word))) * 2 +
        Number(window.PinStudy?.getEntryState(byCharacter.get(item.char)?.rank) !== "new");
      signPlaylist = [signs[0], ...signs.slice(1).sort((a, b) =>
        priority(b) - priority(a) || byCharacter.get(a.char).rank - byCharacter.get(b.char).rank)];
    }
    if (!sign) signPlaylist = null;
    configureSign(sign, sign && signPlaylist[(signPlaylist.indexOf(sign) + 1) % signPlaylist.length]);
    sync(session);
    setStatus("Loading the stroke model.");
    if (!window.HanziWriter) {
      reportFailure(session, "The writing tool couldn’t load. Reload the page to try again.", false);
      return;
    }
    try {
      const data = await loadData(entry);
      if (active !== session) return;
      if (!data || !Array.isArray(data.strokes) || !data.strokes.length) {
        reportFailure(session, "Stroke data is unavailable for this character. Choose another character to keep practicing.", false);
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

  function hide(keepSignPlaylist = false) {
    active = null;
    if (!keepSignPlaylist) signPlaylist = null;
    resizeObserver?.disconnect();
    if (!writer) return;
    writer.cancelQuiz();
    void Promise.resolve(writer.pauseAnimation()).catch(() => {});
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
      setStatus("Stroke order shown. Select Start writing to try it yourself.");
    } catch {
      if (active === session && revision === session.revision) {
        reportFailure(session, "The stroke preview couldn’t play. Try loading the grid again.");
      }
    }
  }

  function handleAction(event) {
    const button = event.target.closest("[data-writing]");
    const session = active;
    const audio = event.target.closest("[data-sign-audio]");
    const choice = event.target.closest("[data-sign-choice]");
    if (session?.sign && audio) {
      const prompt = audio.dataset.signAudio === "word" ? session.sign.word.word : session.sign.line;
      void window.PinStudy?.speak(prompt, audio).then((played) => {
        if (!played && active === session) {
          ui.signClue.open = true;
          setStatus("Mandarin audio is unavailable on this device. The clue is open.");
        }
      });
      return;
    }
    if (session?.sign && choice && session.phase !== "complete") {
      if (choice.dataset.signChoice !== session.entry.char) {
        setStatus("That character doesn’t fit. Listen again or open the clue.", "retry");
        return;
      }
      ++session.revision;
      writer?.cancelQuiz();
      session.phase = "complete";
      ui.host.classList.add("is-assisted");
      sync(session);
      ui.next.focus();
      setStatus("Sign fixed. You recognized the missing character.", "correct");
      return;
    }
    if (!button || button.disabled || !session) return;
    switch (button.dataset.writing) {
      case "trace":
      case "memory": {
        const mode = button.dataset.writing;
        if (session.mode === mode) return;
        session.mode = mode;
        if (!session.sign) {
          progress.mode = mode;
          saveProgress();
        }
        if (session.phase === "error") sync(session);
        else void beginQuiz(session, true);
        break;
      }
      case "reset":
        ui.host.classList.remove("is-assisted");
        void beginQuiz(session, true);
        break;
      case "watch":
        void watch(session);
        break;
      case "hint":
        setStatus("Follow the highlighted path for stroke " + (session.accepted + 1) + ".");
        void Promise.resolve(writer.highlightStroke(session.accepted)).catch(() => {
          if (active === session && session.phase === "drawing") setStatus("Try drawing the next stroke again.", "retry");
        });
        break;
      case "retry": {
        const params = new URLSearchParams({ rank: session.entry.rank });
        if (session.context) params.set("word", session.context.word);
        if (session.sign) params.set("sign", session.sign.id);
        void show(params, Boolean(session.sign));
        break;
      }
    }
  }

  window.PinWriting = { show, hide };
})();
