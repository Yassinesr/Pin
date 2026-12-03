(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const setText = (selector, text) => { $(selector).textContent = text; };
  const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (mark) => escapes[mark]);
  const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
  const routes = new Set(["today", "lesson", "text-lesson", "review", "read", "paste", "reading-check", "word-bank", "characters", "voice-album", "backup", "offline", "methods"]);
  // Earlier versions used these addresses. Send saved links to the closest page.
  const aliases = new Map([["paragraphs", "read"], ["words", "word-bank"], ["learn", "lesson"], ["writing", "characters"], ["signs", "characters"]]);
  const navFor = { lesson: "today", review: "today", "voice-album": "read", "text-lesson": "read", paste: "read", "reading-check": "read" };
  const logKey = "pin.today.v1";
  const dailyWords = 5;
  let currentRoute = "";
  let currentSearch = "";
  let memoryLog = null;

  const methods = [
    {
      title: "Recall, then check",
      action: "Each check shows only the Chinese word. Recall what it means, pick the meaning, and see the answer straight away.",
      basis: "Repeated retrieval improved long-term retention of foreign-language word pairs in an experiment by Karpicke and Roediger.",
      source: "Karpicke & Roediger, 2008",
      url: "https://doi.org/10.1126/science.1152408",
    },
    {
      title: "Feedback on every answer",
      action: "After each choice, Pín shows the right meaning with its pinyin. A missed word comes back later in the same session.",
      basis: "Butler and Roediger found that showing answers after a quiz improved later recall and reduced mistaken answers.",
      source: "Butler & Roediger, 2008",
      url: "https://doi.org/10.3758/MC.36.3.604",
    },
    {
      title: "Spaced reviews",
      action: "A word you remember comes back after 1, 3, 7, 14 and 30 days, then at longer intervals. A missed word returns sooner.",
      basis: "Rawson and Dunlosky found that recalling material across sessions helped learners retain it.",
      source: "Cepeda et al., 2008",
      url: "https://escholarship.org/uc/item/0kp5q19x",
      moreSource: "Rawson & Dunlosky, 2011",
      moreUrl: "https://doi.org/10.1037/a0023956",
    },
    {
      title: "Words in context",
      action: "Each new word comes with a sentence. Most come from the passage the word helps you read.",
      basis: "In a study of Mandarin learners, more informative contexts helped readers infer unfamiliar word meanings.",
      source: "Zhu et al., 2026",
      url: "https://pubmed.ncbi.nlm.nih.gov/42223698/",
    },
    {
      title: "Write characters from memory",
      action: "On the Characters page, watch the stroke order and trace a character. Then switch to From memory and write it from its sound and meaning.",
      basis: "Experiments with adult Mandarin learners found that handwriting supported recognition and links between characters and their meanings. Pín checks each stroke against a model as you write.",
      source: "Guan et al., 2011",
      url: "https://sites.pitt.edu/~perfetti/PDF/Writing%20strengthens%20Guan%20JEP.pdf",
    },
    {
      title: "Read passages you can mostly understand",
      action: "A passage opens when you know at least 70% of its words. Tap the rest for pinyin and meaning, read it aloud, then try retelling it.",
      basis: "Nation’s four-strands framework gives time to understanding messages, producing them, and becoming more fluent with familiar language. 70% is Pín’s practice cutoff.",
      source: "Nation, 2007",
      url: "https://www.wgtn.ac.nz/lals/resources/paul-nations-resources/paul-nations-publications/publications/documents/2007-Four-strands.pdf",
      moreSource: "Zhou & Day, 2020",
      moreUrl: "https://doi.org/10.64152/10125/67379",
    },
  ];

  function dayKey(date = new Date()) {
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
  }

  function readLog() {
    const today = dayKey();
    let saved = memoryLog;
    try { saved = JSON.parse(localStorage.getItem(logKey)) ?? memoryLog; } catch { /* Use this tab’s count. */ }
    const count = (value) => Number.isSafeInteger(value) && value > 0 ? value : 0;
    if (saved?.day !== today) return { day: today, learned: 0, reviewed: 0, read: 0 };
    return { day: today, learned: count(saved.learned), reviewed: count(saved.reviewed), read: count(saved.read) };
  }

  function record(field, amount = 1) {
    if (!["learned", "reviewed", "read"].includes(field)) return;
    const log = readLog();
    log[field] += amount;
    memoryLog = log;
    try { localStorage.setItem(logKey, JSON.stringify(log)); } catch { /* Keep the count in this tab. */ }
  }

  function readingState() {
    return window.PinParagraphEngine?.getState() ||
      { knownCount: 0, eligibleParagraphs: 0, reason: "unavailable", completed: 0, readableScenes: 0, totalScenes: 0, minimumKnown: 18 };
  }

  function steps() {
    const due = window.PinLessons?.dueWords().length || 0;
    const log = readLog();
    const reading = readingState();
    const open = !reading.reason && reading.eligibleParagraphs > 0;
    const lessonOpen = window.PinLessons?.inProgress();
    const next = reading.next;
    const review = due ?
      { state: "todo", status: due + (due === 1 ? " word due" : " words due"), href: "#review", label: "Review " + due + (due === 1 ? " word" : " words") } :
      { state: "done", status: log.reviewed ? log.reviewed + " reviewed today" : "Nothing due", href: "#review" };
    const learn = lessonOpen ? { state: "todo", status: "Lesson in progress", href: "#lesson", label: "Continue lesson" } :
      log.learned >= dailyWords ? { state: "done", status: log.learned + " learned today", href: "#lesson" } :
      { state: "todo", status: log.learned + " of " + dailyWords + " today", href: "#lesson", label: "Learn " + dailyWords + " new words" };
    const read = !open ? {
      state: "locked",
      status: reading.reason === "unavailable" ? "Reading couldn’t load" : next ?
        "Learn " + next.totalNeeded + " more " + (next.totalNeeded === 1 ? "word" : "words") + " to unlock “" + next.title + "”" : "Learn more words to unlock",
      href: "#read",
    } : log.read ? { state: "done", status: log.read + (log.read === 1 ? " passage read" : " passages read") + " today", href: "#read" } :
      { state: "todo", status: "A passage is ready", href: "#read", label: "Read a passage" };
    return { review, learn, read, reading, log, due };
  }

  function nextStep() {
    const plan = steps();
    const active = ["review", "learn", "read"].find((name) => plan[name].state === "todo");
    if (active) return { name: active, ...plan[active] };
    return { name: "done", href: "#lesson", label: "Learn " + dailyWords + " more words" };
  }

  function renderToday() {
    const plan = steps();
    const step = nextStep();
    const { reading, log } = plan;
    const fresh = !reading.knownCount && !log.learned && !window.PinWordBank?.getEntries().length;
    $("#today-intro").hidden = !fresh;
    document.querySelectorAll("[data-step]").forEach((item) => {
      const name = item.dataset.step;
      const info = plan[name];
      const active = step.name === name;
      item.dataset.state = active ? "active" : info.state;
      item.querySelector("[data-step-status]").textContent = info.status;
      const action = item.querySelector("[data-step-action]");
      action.hidden = !active;
      if (active) {
        action.href = info.href;
        action.textContent = info.label;
        item.setAttribute("aria-current", "step");
      } else item.removeAttribute("aria-current");
    });
    const done = step.name === "done";
    $("#today-done").hidden = !done;
    if (done) {
      setText("#today-done-copy", reading.next ? "Come back tomorrow for your reviews, or learn more words to unlock “" +
        reading.next.title + "” sooner." : "Come back tomorrow for your reviews.");
    }
    setText("#stat-known", reading.knownCount.toLocaleString());
    setText("#stat-scenes", reading.readableScenes + " of " + reading.totalScenes);
    setText("#stat-read", (reading.completed || 0).toLocaleString());
    const next = reading.next;
    $("#today-target").hidden = !next;
    if (next) {
      const goal = reading.reason === "locked" ? Math.max(reading.minimumKnown, reading.knownCount + next.totalNeeded) : 0;
      setText("#target-title", next.title);
      setText("#target-note", next.totalNeeded + " more " + (next.totalNeeded === 1 ? "word" : "words") + " to unlock it.");
      const meter = $("#target-meter");
      meter.hidden = !goal;
      if (goal) {
        meter.max = goal;
        meter.value = reading.knownCount;
      }
    }
  }

  function renderNavCount() {
    const due = window.PinLessons?.dueWords().length || 0;
    const badge = $("#nav-due");
    badge.hidden = due === 0;
    badge.textContent = due;
    badge.setAttribute("aria-label", due + (due === 1 ? " word due" : " words due"));
  }

  function sourceLink(url, label) {
    return '<a class="text-link" target="_blank" rel="noopener noreferrer" href="' + escape(url) + '">' + escape(label) + "</a>";
  }

  function characterCoverage() {
    const corpus = window.CORPUS || {};
    const total = (window.CURRICULUM || []).length;
    const core = Number(corpus.coreCount);
    const coverage = Number(corpus.coreCoverage);
    return core && coverage ? "The top " + core.toLocaleString() + " characters account for " + coverage.toFixed(1) +
      "% of character occurrences in that corpus, and all " + total.toLocaleString() + " reach " + Number(corpus.coverage || 99).toFixed(0) + "%." : "";
  }

  function renderMethods() {
    const words = window.WORD_CORPUS || {};
    const corpus = window.CORPUS || {};
    const sources = "<section><h2>Words</h2><p>" +
      escape(words.description || "Words follow their frequency in SUBTLEX-CH film and TV subtitles.") + "</p><p>" +
      escape(words.selection || "") + '</p><div class="corpus-links">' +
      (words.url ? sourceLink(words.url, "Cai & Brysbaert, 2010") : "") +
      (words.dataUrl ? sourceLink(words.dataUrl, "Subtitle frequency data") : "") + "</div></section>" +
      "<section><h2>Dictionary</h2><p>Pinyin and meanings are adapted from CC-CEDICT, published by MDBG, under CC BY-SA 4.0.</p>" +
      '<div class="corpus-links">' + sourceLink(words.dictionaryUrl || "https://www.mdbg.net/chinese/dictionary?page=cc-cedict", "CC-CEDICT") +
      sourceLink(words.licenseUrl || "https://creativecommons.org/licenses/by-sa/4.0/", "CC BY-SA 4.0") + "</div></section>" +
      "<section><h2>Characters</h2><p>The character list follows Jun Da’s frequency list of modern written Chinese. " +
      escape(characterCoverage()) + "</p>" + '<div class="corpus-links">' +
      sourceLink(corpus.url || "https://lingua.mtsu.edu/chinese-computing/statistics/index.html", "Jun Da’s character frequency lists") +
      (corpus.paperUrl ? sourceLink(corpus.paperUrl, "Corpus methodology") : "") + "</div></section>" +
      "<section><h2>Passages</h2><p>The reading scenes are original everyday situations written for Pín.</p></section>" +
      "<section><h2>Audio and speech</h2><p>Playback uses your device’s Mandarin text-to-speech voice. " +
      "Read aloud transcribes your recording on this device. Recordings stay in this browser unless you back them up.</p></section>" +
      "<section><h2>Reading your own text</h2><p>Pín counts familiar word occurrences and suggests the fewest checkable words needed for its 70% practice threshold. Word segmentation and dictionary meanings are estimates.</p>" +
      '<div class="corpus-links">' + sourceLink("reading-data/CREDITS.md", "Reading dictionary attribution") + "</div></section>";
    const research = methods.map((item) => "<section><h2>" + escape(item.title) + "</h2><p>" + escape(item.action) + "</p><p>" +
      escape(item.basis) + '</p><div class="corpus-links">' + sourceLink(item.url, item.source) +
      (item.moreUrl ? sourceLink(item.moreUrl, item.moreSource) : "") + "</div></section>").join("");
    const writing = "<section><p>Stroke matching uses Hanzi Writer. Its character graphics come from Make Me a Hanzi and are based on fonts by Arphic Technology.</p>" +
      '<div class="corpus-links">' + sourceLink("https://hanziwriter.org/license.html", "Hanzi Writer and data licences") +
      sourceLink("https://github.com/skishore/makemeahanzi", "Make Me a Hanzi") +
      sourceLink("handwriting-data/ARPHICPL.TXT", "Arphic Public License") + "</div></section>";
    $("#method-content").innerHTML =
      '<section class="panel method-steps"><h2>Your daily practice</h2><ol>' +
      '<li><a href="#review">Review</a><span>Words you learned earlier come back when they’re due.</span></li>' +
      '<li><a href="#lesson">Learn 5 new words</a><span>Each lesson teaches words from the next passage you can unlock.</span></li>' +
      '<li><a href="#read">Read a passage</a><span>Read a short everyday scene, tap any word you don’t know, and read it aloud.</span></li></ol>' +
      "<p>Your first passage opens once you know at least 18 words and at least 70% of a passage. " +
      'Any time, open <a class="text-link" href="#characters">Characters</a> to look up a character and practice writing it.</p></section>' +
      '<section class="method-topics" aria-labelledby="method-topics-heading"><h2 id="method-topics-heading">Sources and research</h2>' +
      [["Why this routine helps", research], ["Where the words come from", sources], ["Handwriting credits", writing]].map(([title, content]) =>
        '<details class="today-details"><summary>' + escape(title) + icon("chevron") +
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

  function leave(route) {
    if (route === "read") window.PinParagraphs?.hide();
    if (route === "voice-album") window.PinVoiceAlbum?.hide();
    if (route === "backup") window.PinProgressBackup?.hide();
    if (route === "characters") window.PinCharacters?.hide();
    if (route === "reading-check") window.PinReadingCheck?.hide();
    if (route === "offline") window.PinOffline?.hide?.();
    if (route === "lesson" || route === "text-lesson" || route === "review") window.PinLessons?.leave();
  }

  function unavailable(host, name, route) {
    host.innerHTML = '<p class="panel load-error" role="status">' + escape(name) + " couldn’t load. " +
      '<a class="text-link" href="?view=' + route + '" data-reload>Reload the page</a></p>';
  }

  function showRoute(route, params = new URLSearchParams(), focus = true) {
    if (route === currentRoute && params.toString() === currentSearch) return;
    const previous = currentRoute;
    if (currentRoute && currentRoute !== route) leave(currentRoute);
    currentRoute = route;
    currentSearch = params.toString();
    closeMenu();
    document.querySelectorAll("[data-view]").forEach((element) => { element.hidden = element.id !== "view-" + route; });
    const navRoute = navFor[route] || route;
    document.querySelectorAll(".nav-link[data-route]").forEach((link) => {
      if (link.dataset.route === navRoute) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    const mobileHome = $(".mobile-home");
    if (route === "today") mobileHome.setAttribute("aria-current", "page");
    else mobileHome.removeAttribute("aria-current");

    if (route === "today") renderToday();
    if (route === "lesson") {
      if (window.PinLessons) window.PinLessons.showLesson($("#lesson-content"));
      else unavailable($("#lesson-content"), "Lessons", "lesson");
    }
    if (route === "text-lesson") {
      if (window.PinLessons && window.PinPasteReader) {
        window.PinLessons.showTextLesson($("#text-lesson-content"), window.PinPasteReader.lessonWords());
      } else unavailable($("#text-lesson-content"), "Lessons for your text", "text-lesson");
    }
    if (route === "review") {
      if (window.PinLessons) window.PinLessons.showReview($("#review-content"));
      else unavailable($("#review-content"), "Reviews", "review");
    }
    if (route === "read") {
      const check = window.PinReadingCheck?.status();
      setText("#reading-check-link", check === "ready" ? "Reading check ready" : check === "active" ? "Continue reading check" : "Reading check");
      if (window.PinParagraphs) window.PinParagraphs.show(params);
      else unavailable($("#paragraph-content"), "Reading practice", "read");
    }
    if (route === "paste") {
      if (window.PinPasteReader) window.PinPasteReader.show($("#paste-content"));
      else unavailable($("#paste-content"), "The text reader", "paste");
    }
    if (route === "reading-check") {
      if (window.PinReadingCheck) window.PinReadingCheck.show($("#reading-check-content"));
      else unavailable($("#reading-check-content"), "Reading check", "reading-check");
    }
    if (route === "word-bank") window.PinWordBankPage?.show(params);
    if (route === "characters") {
      if (window.PinCharacters) window.PinCharacters.show(params);
      else unavailable($("#characters-content"), "Characters", "characters");
    }
    if (route === "voice-album") window.PinVoiceAlbum?.show($("#voice-album-content"), params);
    if (route === "backup") window.PinProgressBackup?.show($("#backup-content"));
    if (route === "offline") window.PinOffline?.show($("#offline-content"));
    if (route === "methods" && !$("#method-content").hasChildNodes()) renderMethods();
    renderNavCount();

    const heading = $("#view-" + route + " h1");
    document.title = (heading?.textContent || "Today") + " · Pín";
    if (focus) {
      window.scrollTo(0, 0);
      const study = route === "lesson" || route === "text-lesson" || route === "review" ?
        $("#view-" + route + " #study-word") || $("#view-" + route + " h2[tabindex]") :
        route === "characters" && previous === "characters" ? $("#character-title") : null;
      if (!study) heading?.setAttribute("tabindex", "-1");
      (study || heading || $("#main")).focus({ preventScroll: true });
    }
  }

  function routeFromUrl(url) {
    const [route, search] = url.hash.slice(1).split("?", 2);
    if (route === "main") return null;
    const raw = route || url.searchParams.get("view") || "today";
    const params = new URLSearchParams(search || (route ? "" : url.searchParams));
    params.delete("view");
    params.delete("retry");
    const name = aliases.get(raw) || raw;
    return { name: routes.has(name) ? name : "today", params, known: routes.has(name) || aliases.has(raw) };
  }

  function followRoute(url, route) {
    if (url.href !== location.href) history.pushState(null, "", url);
    if (route.name === currentRoute && route.params.toString() === currentSearch) {
      closeMenu($("#sidebar").contains(document.activeElement));
      return;
    }
    showRoute(route.name, route.params);
  }

  function readRoute(focus = true) {
    const route = routeFromUrl(new URL(location.href));
    if (!route) return;
    if (!route.known && location.hash) history.replaceState(null, "", location.pathname + "#today");
    showRoute(route.name, route.params, focus);
  }

  window.PinApp = { nextStep, record };

  window.addEventListener("hashchange", () => readRoute());
  window.addEventListener("popstate", () => readRoute());
  window.addEventListener("pin:bank", () => {
    if (currentRoute === "today") renderToday();
    renderNavCount();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) return;
    if (currentRoute === "today") renderToday();
    renderNavCount();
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
    const anchor = event.target.closest("a[href]");
    if (anchor && !anchor.hasAttribute("data-reload") && !anchor.target && !anchor.hasAttribute("download") &&
        !event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
      const url = new URL(anchor.href);
      const route = url.origin === location.origin && url.pathname === location.pathname && routeFromUrl(url);
      if (route?.known) {
        event.preventDefault();
        followRoute(url, route);
        return;
      }
    }
    const audio = event.target.closest("[data-speak]");
    if (audio) window.PinSpeech?.speak(audio.dataset.speak, audio);
    if (!event.target.closest("#sidebar, .mobile-menu") || event.target.closest("#sidebar a")) {
      closeMenu($("#sidebar").contains(document.activeElement));
    }
  });

  if (location.hash === "#main") showRoute("today", new URLSearchParams(), false);
  else readRoute(false);
})();
