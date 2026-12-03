(() => {
  "use strict";

  const host = document.getElementById("word-bank-content");
  const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (text) => String(text ?? "").replace(/[&<>"']/g, (match) => escapes[match]);
  const clean = (text) => String(text || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const day = 24 * 60 * 60 * 1000;
  const statusLabels = { known: "Known", learning: "Practicing", seen: "Not checked yet" };
  const pageSize = 30;
  let page = 0;
  let linkedWord = "";

  function reviewNote(entry, now = Date.now()) {
    const review = window.PinReviewSchedule?.get("word", entry.word);
    if (!review) return "";
    const days = Math.ceil((review.dueAt - now) / day);
    if (review.dueAt <= now) return "Review due";
    return days <= 1 ? "Review tomorrow" : "Review in " + days + " days";
  }

  function row(entry) {
    const word = esc(entry.word);
    const passage = window.PinParagraphEngine?.availableFor(entry.word) ?
      '<a class="text-link" href="#read?word=' + encodeURIComponent(entry.word) + '">Read it in a passage</a>' : "";
    const note = reviewNote(entry);
    const characters = [...new Set(Array.from(entry.word))].filter((han) => window.PinCharacters?.has(han));
    const write = characters.length ? '<span class="bank-write">Write ' + characters.map((han) =>
      '<a class="text-link" lang="zh-Hans" href="#characters?char=' + encodeURIComponent(han) + '" aria-label="Write ' + esc(han) + '">' +
      esc(han) + "</a>").join("") + "</span>" : "";
    return '<li class="bank-row" data-audio-scope><div class="bank-term"><div class="bank-reading"><strong lang="zh-Hans">' + word +
      '</strong><span lang="zh-Latn-pinyin">' + esc(entry.pinyin) + "</span></div><p>" + esc(entry.gloss) + "</p>" +
      '<p class="bank-meta"><span class="bank-status" data-status="' + esc(entry.status) + '">' + esc(statusLabels[entry.status]) + "</span>" +
      (note ? "<span>" + esc(note) + "</span>" : "") + passage + write + "</p></div>" +
      '<button type="button" class="button button-secondary bank-listen" data-speak="' + word +
      '" aria-label="Listen to ' + word + '"><svg class="icon" aria-hidden="true"><use href="#icon-volume"/></svg>Listen</button></li>';
  }

  function render() {
    const search = clean(host.querySelector("input").value).trim();
    const words = window.PinWordBank?.getEntries() || [];
    const known = words.filter(({ status }) => status === "known").length;
    const results = words.filter((entry) => !search || clean([entry.word, entry.pinyin, entry.gloss].join(" ")).includes(search));
    const pages = Math.max(1, Math.ceil(results.length / pageSize));
    page = Math.max(0, Math.min(page, pages - 1));
    host.querySelector(".bank-search-tools").hidden = !words.length;
    const count = host.querySelector("#bank-count");
    count.hidden = !words.length;
    count.textContent = search ? results.length + " of " + words.length + " words" :
      known + (known === 1 ? " word known" : " words known") + (words.length > known ? " · " + (words.length - known) + " practicing" : "");
    host.querySelector("#bank-results").innerHTML = results.length ?
      results.slice(page * pageSize, (page + 1) * pageSize).map(row).join("") :
      '<li class="results-empty">' + (words.length ?
        '<strong>No matching words</strong><p>Try another search.</p><button type="button" class="button button-secondary" data-bank-clear>Clear search</button>' :
        '<strong>No words yet</strong><p>Your first lesson adds five words you’ll meet in your first passage.</p>' +
        '<a class="button button-primary" href="#lesson">Learn 5 new words</a>') + "</li>";
    const pagination = host.querySelector(".pagination");
    pagination.hidden = pages <= 1;
    pagination.querySelector("span").textContent = "Page " + (page + 1) + " of " + pages;
    pagination.querySelector('[data-bank-page="-1"]').disabled = page === 0;
    pagination.querySelector('[data-bank-page="1"]').disabled = page + 1 === pages;
  }

  function show(params = new URLSearchParams()) {
    if (!host.querySelector(".bank-library")) {
      host.innerHTML = '<div class="bank-library"><section class="panel bank-collection" aria-label="Your words">' +
        '<div class="bank-search-tools"><label class="library-search">' +
        '<svg class="icon" aria-hidden="true"><use href="#icon-search"/></svg><span class="sr-only">Find a word</span>' +
        '<input type="search" placeholder="Find a word, pinyin or meaning" autocomplete="off"></label></div>' +
        '<p id="bank-count" class="library-count" role="status" aria-live="polite"></p>' +
        '<p class="audio-message" data-audio-status role="status" aria-atomic="true"></p>' +
        '<ul id="bank-results" class="bank-results"></ul><div class="pagination" hidden>' +
        '<button class="button button-secondary" type="button" data-bank-page="-1">Previous</button><span></span>' +
        '<button class="button button-secondary" type="button" data-bank-page="1">Next</button></div></section></div>';
    }
    const word = params.get("word") || "";
    if (word || linkedWord) {
      host.querySelector("input").value = word;
      page = 0;
    }
    linkedWord = word;
    render();
  }

  host.addEventListener("input", () => { page = 0; render(); });
  host.addEventListener("click", (event) => {
    if (event.target.closest("[data-bank-clear]")) {
      const search = host.querySelector("input");
      search.value = "";
      page = 0;
      render();
      search.focus();
      return;
    }
    const button = event.target.closest("[data-bank-page]");
    if (!button) return;
    page += Number(button.dataset.bankPage);
    render();
    host.querySelector("#bank-results button")?.focus();
  });
  window.addEventListener("pin:bank", () => {
    if (!host.closest("[data-view]").hidden && host.querySelector(".bank-library")) render();
  });
  window.PinWordBankPage = { show };
})();
