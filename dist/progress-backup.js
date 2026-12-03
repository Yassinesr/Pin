(() => {
  "use strict";

  const format = "pin-progress-backup";
  const version = 1;
  const finishedKey = "pin.restoreFinished";
  const storageSignal = "pin.progressRestored";
  const plain = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const string = (value) => typeof value === "string";
  const present = (value) => string(value) && value.trim().length > 0;
  const integer = Number.isSafeInteger;
  const bool = (value) => typeof value === "boolean";
  const positive = (value) => integer(value) && value > 0;
  const nonnegative = (value) => integer(value) && value >= 0;
  const optional = (value, check) => value === undefined || check(value);
  const nullable = (value, check) => value === null || check(value);
  const list = (value, check) => Array.isArray(value) && value.every(check);
  const map = (value, check, keyCheck = present) => plain(value) &&
    Object.entries(value).every(([key, entry]) => !["__proto__", "prototype", "constructor"].includes(key) && keyCheck(key) && check(entry));
  const day = (value) => string(value) && /^\d{4}-\d{1,2}-\d{1,2}$/.test(value);
  const rankKey = (value) => /^[1-9]\d*$/.test(value);
  const date = (value) => integer(value) && value >= 0 && value <= 8_640_000_000_000_000;
  const banks = (entry) => plain(entry) && present(entry.word) && present(entry.pinyin) && present(entry.gloss) &&
    list(entry.sources, present) && optional(entry.rank, positive);
  const review = (entry) => plain(entry) && integer(entry.stage) && entry.stage >= -1 && nullable(entry.dueAt, date);

  function studySession(session, mode) {
    if (!plain(session) || !nonnegative(session.index) || !bool(session.complete)) return false;
    if (mode === "tones") {
      return list(session.rounds, (number) => nonnegative(number) && number < 8) &&
        nullable(session.answer, (number) => nonnegative(number) && number <= 3) && nonnegative(session.correct);
    }
    if (!["learn", "review"].includes(mode) || !["intro", "recall"].includes(session.phase) ||
        !list(session.ranks, positive) || !list(session.queue, positive) || !list(session.resolved, positive) ||
        !map(session.again, nonnegative, rankKey) || !nonnegative(session.remembered) || !bool(session.revealed)) return false;
    return optional(session.challenge, (challenge) => plain(challenge) && nonnegative(challenge.seed) &&
      nonnegative(challenge.introIndex) && nullable(challenge.choice, integer) && nonnegative(challenge.run) && nonnegative(challenge.best));
  }

  function study(state) {
    return plain(state) && map(state.entries, review, rankKey) && map(state.days, (ranks) => list(ranks, positive), day) &&
      optional(state.learned, (learned) => map(learned, (ranks) => list(ranks, positive), day)) &&
      optional(state.active, (active) => list(active, day)) && plain(state.sessions) &&
      Object.entries(state.sessions).every(([mode, session]) => studySession(session, mode)) &&
      optional(state.lastMode, (mode) => mode === null || ["learn", "review", "tones"].includes(mode));
  }

  const lessonWord = (entry) => plain(entry) && present(entry.word) && present(entry.pinyin) && present(entry.gloss) &&
    optional(entry.rank, positive);
  // Keys from earlier versions stay restorable so older backup files still load.
  const settings = new Map([
    ["pin.lesson.v1", (data) => plain(data) && list(data.words, lessonWord) && ["meet", "check"].includes(data.phase) &&
      nonnegative(data.index) && list(data.queue, present) && map(data.attempts, nonnegative) && list(data.firstTry, present)],
    ["pin.today.v1", (data) => plain(data) && day(data.day) &&
      ["learned", "reviewed", "read"].every((key) => optional(data[key], nonnegative))],
    ["pin.characterExtension.v1", bool],
    ["pin.study.v1", study],
    ["pin.flow.v1", (data) => plain(data) && optional(data.day, day) && optional(data.done, (done) => map(done, bool)) &&
      optional(data.rank, positive) && optional(data.word, string)],
    ["pin.spoken.v1", (data) => map(data, positive, (key) => ["words", "sentences"].includes(key))],
    ["pin.spokenReviews.v1", (data) => map(data, (deck) => map(deck, review, rankKey), (key) => ["words", "sentences"].includes(key))],
    ["pin.wordBank.v1", (data) => plain(data) && list(data.entries, banks)],
    ["pin.writing.v1", (data) => plain(data) && list(data.written, positive) && optional(data.lastRank, (rank) => nullable(rank, positive)) &&
      ["trace", "memory"].includes(data.mode)],
    ["pin.paragraphs.v1", (data) => plain(data) && list(data.history, present) && nonnegative(data.completed) && nonnegative(data.generation) &&
      nullable(data.current, (card) => plain(card) && present(card.id) && bool(card.completed))],
    ["pin.readingCheck.v1", (data) => plain(data) && nullable(data.completedAt, date) && list(data.seen, present) &&
      nullable(data.active, (check) => plain(check) && present(check.id) && list(check.answers, nonnegative))],
    ["pin.dailyConversation.v1", (data) => plain(data) && integer(data.startedOn) && optional(data.revealedOn, (dayNumber) => nullable(dayNumber, integer))],
    ["pin.bankQuiz.v1", (data) => plain(data) && list(data.lastWords, present) && optional(data.reviews, (reviews) => map(reviews, review))],
    ["pin.learning.v1", (data) => plain(data) && data.version === 1 && map(data.records,
      (deck) => map(deck, (entry) => review(entry) && optional(entry.evidence, string)),
      (key) => ["character", "word", "sentence"].includes(key))],
  ]);
  let view;
  let restoring = false;

  function checkSettings(values) {
    if (!plain(values)) throw new Error("The backup is missing its study data.");
    for (const [key, raw] of Object.entries(values)) {
      const validate = settings.get(key);
      if (!validate || !string(raw) || !validate(JSON.parse(raw))) {
        throw new Error("The backup includes invalid or unsupported study data.");
      }
    }
  }

  function validatePrompt(prompt) {
    return plain(prompt) && present(prompt.id) && present(prompt.title) && present(prompt.text) &&
      ["paragraph", "scene", "quiz"].includes(prompt.kind) &&
      [prompt.pinyin, prompt.translation, prompt.prompt].every(string) &&
      list(prompt.tokens, (token) => plain(token) && string(token.text) && token.text.length > 0 && optional(token.word, present) &&
        optional(token.known, bool) && optional(token.entry, (entry) => plain(entry) && present(entry.word) &&
          present(entry.pinyin) && present(entry.gloss) && optional(entry.rank, positive)));
  }

  function validateRecording(take) {
    return plain(take) && present(take.id) && validatePrompt(take.prompt) && date(take.recordedAt) && string(take.transcript) &&
      plain(take.audio) && present(take.audio.base64) && string(take.audio.type) &&
      /^(?:|audio\/[a-z\d.+-]+(?:;.*)?|video\/(?:webm|mp4)(?:;.*)?)$/i.test(take.audio.type);
  }

  function snapshot() {
    return Object.fromEntries([...settings.keys()].flatMap((key) => {
      const value = window.localStorage.getItem(key);
      return value === null ? [] : [[key, value]];
    }));
  }

  async function encodeTake({ id, prompt, recordedAt, transcript, recording }) {
    const bytes = new Uint8Array(await recording.arrayBuffer());
    const size = 24_576;
    const base64 = [];
    for (let offset = 0; offset < bytes.length; offset += size) {
      base64.push(btoa(String.fromCharCode(...bytes.subarray(offset, offset + size))));
    }
    return { id, prompt, recordedAt, transcript, audio: { type: recording.type, base64: base64.join("") } };
  }

  async function create(includeRecordings = true) {
    const storage = snapshot();
    let recordings = null;
    if (includeRecordings) {
      recordings = [];
      for (const take of await window.PinVoiceAlbum.backup.readAll()) recordings.push(await encodeTake(take));
    }
    return { format, version, exportedAt: new Date().toISOString(), storage, recordings };
  }

  function prepareRestore(source) {
    const data = JSON.parse(source);
    if (data?.format !== format || data.version !== version) {
      throw new Error("Choose a Pín progress backup from a supported version.");
    }
    checkSettings(data.storage);
    if (!nullable(data.recordings, (takes) => list(takes, validateRecording))) {
      throw new Error("The backup contains an invalid recording.");
    }
    const ids = new Set();
    const recordings = data.recordings?.map(({ id, prompt, recordedAt, transcript, audio }) => {
      if (ids.has(id)) throw new Error("The backup contains duplicate recordings.");
      ids.add(id);
      const bytes = Uint8Array.from(atob(audio.base64), (character) => character.charCodeAt(0));
      if (!bytes.length) throw new Error("The backup contains an empty recording.");
      const recording = new Blob([bytes], { type: audio.type });
      const promptKey = JSON.stringify([prompt.kind, prompt.id, prompt.text]);
      return { id, prompt, promptKey, recordedAt, transcript, recording };
    }) ?? null;
    return { storage: data.storage, recordings };
  }

  function replaceSettings(values) {
    const changed = [];
    for (const key of settings.keys()) {
      const oldValue = window.localStorage.getItem(key);
      const nextValue = Object.hasOwn(values, key) ? values[key] : null;
      if (oldValue === nextValue) continue;
      if (oldValue !== null) window.localStorage.removeItem(key);
      if (nextValue !== null) changed.push([key, nextValue]);
    }
    for (const [key, value] of changed) window.localStorage.setItem(key, value);
  }

  async function restore(prepared) {
    // Revalidate in case a caller modifies the preview data before committing it.
    checkSettings(prepared.storage);
    const previous = snapshot();
    try {
      replaceSettings(prepared.storage);
      if (prepared.recordings !== null) await window.PinVoiceAlbum.backup.replaceAll(prepared.recordings);
    } catch (error) {
      try {
        replaceSettings(previous);
      } catch {
        throw new Error("The browser could not finish restoring the earlier study data. Use your saved backup to recover.", { cause: error });
      }
      throw new Error("The restore failed. Your earlier data was restored.", { cause: error });
    }
  }

  function download(data) {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "pin-progress-" + data.exportedAt.slice(0, 10) + ".json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function setStatus(state, message, problem = false) {
    state.status.textContent = message;
    state.status.classList.toggle("backup-error", problem);
  }

  function clearPreview(state) {
    state.prepared = undefined;
    state.confirmation.hidden = true;
    state.restoreText.textContent = "";
  }

  async function preview(state) {
    clearPreview(state);
    const file = state.file.files[0];
    if (!file) return;
    setStatus(state, "Checking the backup…");
    try {
      const prepared = prepareRestore(await file.text());
      if (view !== state || state.file.files[0] !== file) return;
      state.prepared = prepared;
      const recordings = prepared.recordings;
      state.restoreText.textContent = "Restoring replaces study data on this device." +
        (Object.keys(prepared.storage).length === 0 ? " This file contains no study data." : "") +
        (recordings === null ? " This file contains study data only." :
          " It replaces My recordings with " + recordings.length + (recordings.length === 1 ? " recording." : " recordings."));
      state.confirmation.hidden = false;
      setStatus(state, "Backup ready to restore.");
      state.confirmation.focus();
    } catch (error) {
      if (view !== state || state.file.files[0] !== file) return;
      setStatus(state, error instanceof SyntaxError || error?.name === "InvalidCharacterError" ? "The file is not a readable Pín backup." : error.message, true);
    }
  }

  function setBusy(state, busy) {
    for (const control of state.host.querySelectorAll("button, input")) control.disabled = busy;
  }

  async function handleClick(event) {
    const state = view;
    if (!state || state.busy || restoring) return;
    const button = event.target.closest("[data-backup-action]");
    if (!button) return;
    const action = button.dataset.backupAction;
    if (action === "cancel") {
      clearPreview(state);
      state.file.value = "";
      setStatus(state, "Restore canceled.");
      state.file.focus();
      return;
    }
    if (action === "restore" && !state.prepared) return;
    state.busy = true;
    setBusy(state, true);
    try {
      if (action === "download") {
        setStatus(state, "Preparing your backup…");
        download(await create(state.recordings.checked));
        setStatus(state, "Backup downloaded.");
      } else {
        restoring = true;
        setStatus(state, "Restoring progress…");
        await restore(state.prepared);
        try { window.sessionStorage.setItem(finishedKey, "1"); } catch { /* Restore still succeeded. */ }
        try { window.localStorage.setItem(storageSignal, Date.now().toString()); } catch { /* The current tab still reloads. */ }
        window.location.reload();
      }
    } catch (error) {
      const fallback = state.recordings.checked ? "Try downloading again with recordings unchecked." : "Check that this browser allows local storage.";
      setStatus(state, action === "download" ? "The backup couldn’t be downloaded. " + fallback : error.message, true);
    } finally {
      restoring = false;
      state.busy = false;
      setBusy(state, false);
    }
  }

  function hide() {
    if (!view) return;
    view.host.removeEventListener("click", handleClick);
    view = undefined;
  }

  function show(host) {
    if (!host) return;
    hide();
    host.innerHTML =
      '<div class="backup-layout"><section class="panel backup-panel"><h2>Download a backup</h2>' +
      '<p>Save your study history, review schedule, and Word Bank to a file.</p>' +
      '<label class="backup-option"><input type="checkbox" data-backup-recordings checked> Include my recordings</label>' +
      '<button type="button" class="button button-primary" data-backup-action="download">Download backup</button>' +
      '</section><section class="panel backup-panel"><h2>Restore from a file</h2>' +
      '<p>Download a backup of this device before replacing its progress.</p>' +
      '<label for="backup-file">Choose a Pín backup</label><input type="file" id="backup-file" accept=".json,application/json">' +
      '<div class="backup-confirmation" tabindex="-1" role="group" aria-label="Confirm restore" aria-describedby="backup-restore-message" hidden>' +
      '<p id="backup-restore-message"></p><div class="backup-actions">' +
      '<button type="button" class="button button-primary" data-backup-action="restore">Restore and replace</button>' +
      '<button type="button" class="button button-secondary" data-backup-action="cancel">Cancel</button>' +
      '</div></div></section></div><p class="backup-status" role="status" aria-atomic="true"></p>';
    const state = {
      host,
      file: host.querySelector("#backup-file"),
      recordings: host.querySelector("[data-backup-recordings]"),
      confirmation: host.querySelector(".backup-confirmation"),
      restoreText: host.querySelector("#backup-restore-message"),
      status: host.querySelector(".backup-status"),
    };
    view = state;
    state.file.addEventListener("change", () => void preview(state));
    host.addEventListener("click", handleClick);
    try {
      if (window.sessionStorage.getItem(finishedKey) === "1") {
        window.sessionStorage.removeItem(finishedKey);
        setStatus(state, "Progress restored.");
      }
    } catch { /* Restoring still works when session storage is unavailable. */ }
  }

  window.PinProgressBackup = { show, hide, create, prepareRestore, restore };
  window.addEventListener("storage", (event) => {
    if (event.key === storageSignal && event.newValue) window.location.reload();
  });
})();
