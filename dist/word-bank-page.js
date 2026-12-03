(() => {
  "use strict";

  const host = document.getElementById("word-bank-content");
  const sourceLabels = { study: "Study Today", spoken: "Spoken Mandarin", writing: "Writing Practice", paragraphs: "Everyday Paragraphs" };
  const escapes = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (text) => String(text ?? "").replace(/[&<>"']/g, (match) => escapes[match]);
  const clean = (text) => String(text || "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const pageSize = 30;
  let page = 0;
  let linkedWord = "";

  function render() {
    const search = clean(host.querySelector("input").value).trim();
    const filter = host.querySelector("select").value;
    const words = (window.PinWordBank?.getWords() || []).slice()
      .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.word.localeCompare(b.word, "zh-CN"));
    const results = words.filter((entry) => (!filter || entry.sources.includes(filter)) &&
      (!search || clean([entry.word, entry.pinyin, entry.gloss].join(" ")).includes(search)));
    const pages = Math.max(1, Math.ceil(results.length / pageSize));
    page = Math.max(0, Math.min(page, pages - 1));
    host.querySelector(".bank-search-tools").hidden = !words.length;
    host.querySelector(".bank-quiz-entry").hidden = !words.length;
    host.querySelector(".bank-filters summary").textContent = filter ? "Filter: " + sourceLabels[filter] : "Filter by activity";
    host.querySelector("#bank-count").hidden = !words.length;
    host.querySelector("#bank-count").textContent = search || filter
      ? results.length + " of " + words.length + " learned words"
      : words.length + (words.length === 1 ? " learned word" : " learned words");
    const paragraphs = window.PinParagraphEngine?.getState();
    if (paragraphs) {
      const ready = !paragraphs.reason && paragraphs.eligibleParagraphs > 0;
      const needsMinimum = paragraphs.knownCount < paragraphs.minimumKnown;
      host.querySelector("#bank-readiness").textContent = ready ? "Ready to read paragraphs" :
        needsMinimum ? "Learn " + paragraphs.minimumKnown + " words to unlock paragraphs" : "Learn a few more words to read a paragraph";
      const meter = host.querySelector(".bank-unlock-progress");
      meter.hidden = !needsMinimum;
      meter.querySelector("progress").max = paragraphs.minimumKnown;
      meter.querySelector("progress").value = paragraphs.knownCount;
      meter.querySelector("span").textContent = paragraphs.knownCount + " of " + paragraphs.minimumKnown + " words learned";
      const action = host.querySelector("#bank-paragraph-link");
      action.href = needsMinimum ? "?view=words" : "?view=paragraphs";
      action.textContent = ready ? "Read a paragraph" : needsMinimum ? "Learn a word" : "See suggested words";
    }
    host.querySelector("#bank-results").innerHTML = results.length ? results.slice(page * pageSize, (page + 1) * pageSize)
      .map((entry) => {
        const word = esc(entry.word);
        const options = (entry.rank ? '<a class="text-link" href="#words?rank=' + entry.rank + '">Practice this word</a>' : "") +
          (window.PinApp?.paragraphConnection(entry.word) || "");
        return '<li class="bank-row"><div class="bank-term"><div class="bank-reading"><strong lang="zh-Hans">' + word +
          '</strong><span lang="zh-Latn-pinyin">' + esc(entry.pinyin) + '</span></div><p>' + esc(entry.gloss) + '</p></div>' +
          '<button type="button" class="button button-secondary bank-listen" data-speak="' + word +
          '" aria-label="Listen to ' + word + '"><svg class="icon" aria-hidden="true"><use href="#icon-volume"/></svg>Listen</button>' +
          '<details class="bank-word-details"><summary aria-label="More about ' + word + '">More</summary><div class="bank-sources">' +
          entry.sources.map((source) => '<span>' + esc(sourceLabels[source] || source) + '</span>').join("") +
          '</div>' + (options ? '<div class="bank-actions">' + options + "</div>" : "") + "</details></li>";
      }).join("") : '<li class="results-empty">' + (words.length
        ? '<strong>No matching words</strong><p>Try another search or clear your filters.</p>' +
          '<button type="button" class="button button-secondary" data-bank-clear>Clear search and filters</button>'
        : '<strong>No learned words yet</strong><p>In Words and sentences, choose Remembered after you say a word from memory. It will appear here.</p>') + "</li>";
    const pagination = host.querySelector(".pagination");
    pagination.hidden = pages <= 1;
    pagination.querySelector("span").textContent = "Page " + (page + 1) + " of " + pages;
    pagination.querySelector('[data-bank-page="-1"]').disabled = page === 0;
    pagination.querySelector('[data-bank-page="1"]').disabled = page + 1 === pages;
  }

  function show(params = new URLSearchParams()) {
    if (!host.querySelector(".bank-library")) {
      host.innerHTML = '<div class="bank-library"><section class="panel bank-readiness" aria-labelledby="bank-readiness"><div>' +
        '<h2 id="bank-readiness">Keep learning words</h2>' +
        '<div class="bank-unlock-progress" hidden><progress aria-label="Words learned"></progress><span></span></div></div>' +
        '<a class="button button-primary" id="bank-paragraph-link" href="?view=words">Learn a word</a></section>' +
        '<section class="panel bank-quiz-entry" aria-labelledby="bank-quiz-entry-heading" hidden><div>' +
        '<h2 id="bank-quiz-entry-heading">Play your Word Bank</h2><p>Practice up to six words you already know.</p></div>' +
        '<a class="button button-primary" href="#quiz">Play a round</a></section>' +
        '<section class="panel bank-collection" aria-label="Learned words">' +
        '<div class="bank-search-tools"><label class="library-search">' +
        '<svg class="icon" aria-hidden="true"><use href="#icon-search"/></svg><span class="sr-only">Find a learned word</span>' +
        '<input type="search" placeholder="Find a word" autocomplete="off"></label><details class="bank-filters"><summary>Filter by activity</summary>' +
        '<label class="library-filter"><span class="sr-only">Filter by activity</span><select><option value="">All activities</option>' +
        Object.entries(sourceLabels).map(([key, label]) => '<option value="' + key + '">' + label + "</option>").join("") +
        '</select><svg class="icon" aria-hidden="true"><use href="#icon-chevron"/></svg></label></details></div>' +
        '<p id="bank-count" class="library-count" role="status" aria-live="polite"></p>' +
        '<p class="audio-message" data-audio-status role="status" aria-atomic="true"></p>' +
        '<ul id="bank-results" class="bank-results"></ul><div class="pagination" hidden>' +
        '<button class="button button-secondary" type="button" data-bank-page="-1">Previous</button><span></span>' +
        '<button class="button button-secondary" type="button" data-bank-page="1">Next</button></div></section></div>';
    }
    const word = params.get("word") || "";
    if (word || linkedWord) {
      host.querySelector("input").value = word;
      host.querySelector("select").value = "";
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
      host.querySelector("select").value = "";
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
