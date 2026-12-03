(() => {
  "use strict";

  const databaseName = "pin.voiceAlbum.v1";
  const storeName = "takes";
  const mountedHosts = new WeakSet();
  const playbackURLs = new Set();
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => entities[character]);
  const icon = (name) => '<svg class="icon" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
  let opening;
  let view;

  function openDatabase() {
    if (opening) return opening;
    opening = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(databaseName, 1);
      let blocked = false;
      request.onupgradeneeded = () => {
        request.result.createObjectStore(storeName, { keyPath: "id" });
      };
      request.onblocked = () => {
        blocked = true;
        reject(new Error("Recording storage is busy."));
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        if (blocked) {
          database.close();
          return;
        }
        database.onversionchange = () => {
          database.close();
          opening = undefined;
        };
        resolve(database);
      };
    }).catch((error) => {
      opening = undefined;
      throw error;
    });
    return opening;
  }

  async function transact(mode, action) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(storeName, mode);
      let request;
      transaction.oncomplete = () => resolve(request?.result);
      transaction.onabort = () => reject(transaction.error ?? new Error("Recording storage was interrupted."));
      try {
        request = action(transaction.objectStore(storeName));
      } catch (error) {
        transaction.abort();
        reject(error);
      }
    });
  }

  function readAll() {
    return transact("readonly", (store) => store.getAll());
  }

  function replaceAll(takes) {
    return transact("readwrite", (store) => {
      store.clear();
      for (const take of takes) store.add(take);
    });
  }

  function savedPrompt(card) {
    return {
      id: String(card.combinationId || card.id),
      kind: card.kind === "scene" || card.kind === "quiz" ? card.kind : "paragraph",
      title: String(card.title || "Read aloud"),
      text: card.text,
      pinyin: String(card.pinyin || ""),
      translation: String(card.translation || ""),
      prompt: String(card.prompt || ""),
      tokens: Array.isArray(card.tokens) ? card.tokens : [],
    };
  }

  function promptKey(prompt) {
    return JSON.stringify([prompt.kind, prompt.id, prompt.text]);
  }

  async function saveTake({ id, recording, transcript, prompt, recordedAt }) {
    if (!id || !prompt?.id || typeof prompt.text !== "string" || !prompt.text.trim() || !(recording instanceof Blob) || !recording.size) {
      throw new Error("There is no recording to save.");
    }
    const snapshot = savedPrompt(prompt);
    const take = {
      id,
      promptKey: promptKey(snapshot),
      prompt: snapshot,
      recording,
      transcript: String(transcript || ""),
      recordedAt: Number.isFinite(recordedAt) ? recordedAt : Date.now(),
    };
    await transact("readwrite", (store) => store.put(take));
    return id;
  }

  async function readPrompt(takeId) {
    const take = await transact("readonly", (store) => store.get(takeId));
    return take?.prompt || null;
  }

  async function readFirstTake(card) {
    if (!card?.id || !card.text) return null;
    const key = promptKey(savedPrompt(card));
    let first = null;
    for (const take of await readAll()) {
      if (take.promptKey !== key || !take.recording?.size || !Number.isFinite(take.recordedAt)) continue;
      if (!first || take.recordedAt < first.recordedAt ||
        (take.recordedAt === first.recordedAt && take.id.localeCompare(first.id) < 0)) first = take;
    }
    return first;
  }

  function stopPlayback(host) {
    for (const audio of host?.querySelectorAll("audio") || []) {
      if (!audio.paused) audio.pause();
      audio.removeAttribute("src");
    }
    for (const url of playbackURLs) URL.revokeObjectURL(url);
    playbackURLs.clear();
  }

  function hide() {
    if (view) stopPlayback(view.host);
    view = undefined;
  }

  function takeDate(take) {
    return dateFormat.format(take.recordedAt);
  }

  function groupsFor(takes) {
    const groups = new Map();
    for (const take of takes) {
      if (!groups.has(take.promptKey)) groups.set(take.promptKey, []);
      groups.get(take.promptKey).push(take);
    }
    return groups;
  }

  function takeView(take, title, state) {
    const id = escape(take.id);
    const url = URL.createObjectURL(take.recording);
    playbackURLs.add(url);
    const recordingLabel = escape("Play " + title.toLowerCase() + " from " + takeDate(take));
    const confirm = state.confirmId === take.id;
    const removal = confirm ?
      '<div class="voice-remove-confirm"><p>Remove this recording?</p><div class="voice-take-actions">' +
        '<button type="button" class="button button-secondary" data-album-cancel>Keep recording</button>' +
        '<button type="button" class="button button-secondary voice-remove-button" data-album-remove="' + id + '">Remove recording</button></div></div>' :
      '<button type="button" class="text-link voice-remove-button" data-album-confirm="' + id +
        '" aria-label="Remove ' + escape(title.toLowerCase()) + '">Remove</button>';
    return '<section class="voice-take" aria-label="' + escape(title) + '">' +
      '<h3>' + escape(title) + '</h3><time datetime="' + new Date(take.recordedAt).toISOString() + '">' +
      escape(takeDate(take)) + '</time><audio controls preload="none" src="' + escape(url) + '" aria-label="' + recordingLabel + '"></audio>' +
      (take.transcript ? '<p class="voice-take-transcript" lang="zh-Hans">' + escape(take.transcript) + '</p>' :
        '<p class="voice-take-note">No transcript was saved for this take.</p>') +
      removal + '</section>';
  }

  function panel(state) {
    stopPlayback(state.host);
    const { takes, host } = state;
    if (!takes.length) {
      host.innerHTML = '<section class="panel voice-album-empty"><h2>No saved recordings yet</h2>' +
        '<p>Read a passage aloud, then choose Save my take to hear it again here.</p>' +
        '<div class="voice-take-actions"><a class="button button-primary" href="#read">Read a passage</a></div></section>';
      return;
    }
    const groups = groupsFor(takes);
    const entries = groups.get(state.activeKey) || groups.values().next().value;
    const [latest, ...earlier] = entries;
    state.activeKey = latest.promptKey;
    const firstTake = earlier.at(-1);
    const earlierTake = earlier.find((take) => take.id === state.earlierId) || firstTake;
    const prompt = latest.prompt;
    const readingHelp = prompt.pinyin || prompt.translation ?
      '<details class="voice-prompt-help"><summary>Reading help</summary>' +
      (prompt.pinyin ? '<p lang="zh-Latn-pinyin">' + escape(prompt.pinyin) + '</p>' : "") +
      (prompt.translation ? '<p>' + escape(prompt.translation) + '</p>' : "") + '</details>' : "";
    const chooseEarlier = earlier.length > 1 ?
      '<label class="voice-earlier-picker">Choose an earlier take<select data-album-earlier>' +
      earlier.map((take, index) => '<option value="' + escape(take.id) + '"' +
        (take.id === earlierTake.id ? " selected" : "") + '>' + escape(takeDate(take)) + ' · Take ' +
        (entries.length - index - 1) + '</option>').join("") + '</select></label>' : "";
    host.innerHTML = '<div class="voice-album-layout"><section class="panel voice-album-index" aria-label="Saved passages">' +
      '<h2>Saved passages</h2><div class="voice-album-groups">' +
      [...groups.values()].map(([take, ...older]) =>
        '<button type="button" class="voice-album-group" data-album-group="' + escape(take.id) + '" aria-pressed="' +
        String(take.promptKey === state.activeKey) + '"><span>' + escape(take.prompt.title) + '</span><small>' +
        (older.length + 1) + (older.length ? ' takes' : ' take') + '</small></button>').join("") +
      '</div></section><section class="panel voice-album-sheet" aria-labelledby="voice-album-prompt-title">' +
      '<div class="voice-prompt-heading"><h2 id="voice-album-prompt-title">' + escape(prompt.title) + '</h2>' +
      '<a class="button button-primary" href="#read?take=' + encodeURIComponent(latest.id) + '">' +
      icon("volume") + 'Record this again</a></div>' +
      '<p class="voice-album-prompt" lang="zh-Hans">' + escape(prompt.text) + '</p>' + readingHelp +
      chooseEarlier + '<div class="voice-takes">' + takeView(latest, "Latest take", state) +
      (earlierTake ? takeView(earlierTake, earlierTake === firstTake ? "First take" : "Earlier take", state) :
        '<p class="voice-take-note">Record this again to compare two takes.</p>') +
      '</div></section></div>';
  }

  function showNotice(state, message) {
    let status = state.host.querySelector(".voice-album-status");
    if (!status) {
      status = document.createElement("p");
      status.className = "voice-album-status";
      status.setAttribute("role", "status");
      state.host.append(status);
    }
    status.textContent = message;
  }

  async function removeTake(state, id, button) {
    if (state.removing || state.confirmId !== id) return;
    state.removing = true;
    button.disabled = true;
    try {
      await transact("readwrite", (store) => store.delete(id));
      if (state !== view) return;
      state.takes = state.takes.filter((take) => take.id !== id);
      state.confirmId = "";
      panel(state);
      (state.host.querySelector('[data-album-group][aria-pressed="true"]') || state.host.querySelector("a"))?.focus();
      showNotice(state, "Recording removed.");
    } catch {
      if (state !== view) return;
      button.disabled = false;
      showNotice(state, "The recording couldn’t be removed. Try again.");
    } finally {
      state.removing = false;
    }
  }

  function focusGroup(state) {
    state.host.querySelector('[data-album-group][aria-pressed="true"]')?.focus({ preventScroll: true });
  }

  function handleClick(event) {
    const state = view;
    if (!state || event.currentTarget !== state.host || state.removing) return;
    const button = event.target.closest("button");
    if (!button) return;
    const { albumGroup, albumConfirm, albumRemove, albumCancel, albumReload } = button.dataset;
    if (albumGroup) {
      const take = state.takes.find((entry) => entry.id === albumGroup);
      if (!take || state.activeKey === take.promptKey) return;
      state.activeKey = take.promptKey;
      state.earlierId = "";
      state.confirmId = "";
      panel(state);
      focusGroup(state);
    } else if (albumConfirm) {
      state.confirmId = albumConfirm;
      panel(state);
      state.host.querySelector("[data-album-cancel]")?.focus({ preventScroll: true });
    } else if (albumCancel !== undefined) {
      const id = state.confirmId;
      state.confirmId = "";
      panel(state);
      [...state.host.querySelectorAll("[data-album-confirm]")].find((item) => item.dataset.albumConfirm === id)?.focus({ preventScroll: true });
    } else if (albumRemove) {
      void removeTake(state, albumRemove, button);
    } else if (albumReload !== undefined) {
      void show(state.host, state.params);
    }
  }

  function handleChange(event) {
    const state = view;
    if (!state || event.currentTarget !== state.host || !event.target.matches("[data-album-earlier]")) return;
    state.earlierId = event.target.value;
    state.confirmId = "";
    panel(state);
    state.host.querySelector("[data-album-earlier]")?.focus({ preventScroll: true });
  }

  async function show(host, params = new URLSearchParams()) {
    if (!host) return;
    hide();
    const state = { host, params };
    view = state;
    host.innerHTML = '<p class="voice-album-status" role="status">Loading saved recordings…</p>';
    if (!mountedHosts.has(host)) {
      mountedHosts.add(host);
      host.addEventListener("click", handleClick);
      host.addEventListener("change", handleChange);
      host.addEventListener("play", (event) => {
        for (const audio of host.querySelectorAll("audio")) {
          if (audio !== event.target && !audio.paused) audio.pause();
        }
      }, true);
    }
    try {
      const takes = await readAll();
      if (view !== state) return;
      state.takes = takes.sort((a, b) => b.recordedAt - a.recordedAt || b.id.localeCompare(a.id));
      const requested = takes.find((take) => take.id === params.get("take"));
      state.activeKey = requested?.promptKey;
      state.earlierId = requested?.id;
      panel(state);
    } catch {
      if (view !== state) return;
      host.innerHTML = '<section class="panel voice-album-empty"><h2>My recordings couldn’t load</h2>' +
        '<p>Your browser may be blocking storage. Check your site settings and try again.</p>' +
        '<button type="button" class="button button-primary" data-album-reload>Try again</button></section>';
    }
  }

  window.PinVoiceAlbum = { show, hide, saveTake, readPrompt, readFirstTake, backup: { readAll, replaceAll } };
  window.addEventListener("pagehide", (event) => {
    if (event.persisted && view) stopPlayback(view.host);
    else hide();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && view?.takes) panel(view);
  });
})();
