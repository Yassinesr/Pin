const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function load(file, globals) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "dist", file), "utf8"), globals);
}

const entries = [
  { word: "认识", pinyin: "rènshi", gloss: "to know" },
  { word: "朋友", pinyin: "péngyou", gloss: "friend" },
];

function readerFixture() {
  const known = new Set(["认识"]);
  const queued = [];
  const listeners = {};
  const status = { textContent: "" };
  const attributes = new Set();
  const tip = { style: { setProperty() {} }, getBoundingClientRect: () => ({ width: 100, left: 30, right: 130 }) };
  const token = {
    hasAttribute: (name) => attributes.has(name),
    setAttribute: (name) => attributes.add(name),
    removeAttribute: (name) => attributes.delete(name),
    querySelector: () => tip,
  };
  const host = {
    innerHTML: "",
    querySelector: (selector) => selector === ".paragraph-feedback" ? status : null,
    querySelectorAll: () => [],
    addEventListener: (name, callback) => { listeners[name] = callback; },
  };
  const current = () => ({
    id: "lesson/1:1",
    title: "At a café",
    tokens: entries.map((entry) => ({ text: entry.word, word: entry.word, known: known.has(entry.word), entry })),
    contextWords: entries.filter(({ word }) => !known.has(word)),
  });
  const window = new EventTarget();
  window.PinParagraphEngine = { getState: () => ({ current: current(), storageAvailable: true }) };
  window.PinWordBank = { getWords: () => entries.filter(({ word }) => known.has(word)), has: (word) => known.has(word) };
  window.PinReviewSchedule = { queueLookup: (entry) => { queued.push(entry); return { saved: true }; } };
  load("paragraphs.js", {
    window, URLSearchParams,
    document: {
      getElementById: () => host,
      addEventListener() {},
      documentElement: { clientWidth: 400 },
    },
  });
  const button = (paragraph, word) => ({
    disabled: false, dataset: { paragraph, lookupWord: word },
    closest(selector) { return selector === ".paragraph-term" ? token : this; },
  });
  window.PinParagraphs.show();
  return { window, known, queued, host, status, listeners, button };
}

test("pinyin is placed over unfamiliar words and removed when recall succeeds", () => {
  const { window, known, host, listeners, button } = readerFixture();
  assert.match(host.innerHTML, />认识<span class="paragraph-term"/);
  assert.match(host.innerHTML, /<rt lang="zh-Latn-pinyin">péngyou<\/rt>/);
  assert.doesNotMatch(host.innerHTML, /<rt[^>]*>rènshi/);
  listeners.click({ target: button("pinyin") });
  assert.doesNotMatch(host.innerHTML, /<rt[ >]/);
  listeners.click({ target: button("pinyin") });
  assert.match(host.innerHTML, /<rt[^>]*>péngyou/);
  known.add("朋友");
  window.dispatchEvent(new Event("pin:progress"));
  assert.doesNotMatch(host.innerHTML, /<rt[ >]/);
  assert.match(host.innerHTML, />认识朋友<\/p>/);
});

test("tapping a word queues it for review while hover and focus only show help", () => {
  const { window, queued, status, listeners, button } = readerFixture();
  const target = button("pronounce", "朋友");
  listeners.pointerover({ target });
  listeners.focusin({ target });
  assert.equal(queued.length, 0);
  listeners.click({ target });
  assert.deepEqual(queued, [entries[1]]);
  assert.equal(status.textContent, "朋友 added to Review.");
  assert.equal(window.PinWordBank.has("朋友"), false);
  listeners.click({ target: button("lookup", "认识") });
  assert.equal(queued.length, 1);
});

function albumFixture() {
  const takes = new Map();
  const window = new EventTarget();
  const store = {
    put(take) { takes.set(take.id, take); return { result: take.id }; },
    getAll() { return { result: [...takes.values()] }; },
  };
  window.indexedDB = {
    open() {
      const request = {
        result: {
          transaction() {
            const transaction = { objectStore: () => store };
            queueMicrotask(() => transaction.oncomplete());
            return transaction;
          },
        },
      };
      queueMicrotask(() => request.onsuccess());
      return request;
    },
  };
  load("voice-album.js", { window, Blob });
  return window.PinVoiceAlbum;
}

test("first saved take matches the exact prompt across reading and rereading", async () => {
  const album = albumFixture();
  const prompt = { id: "lesson/1:2", combinationId: "lesson/1", text: "我认识他。" };
  const save = (id, recordedAt, overrides = {}) => album.saveTake({
    id, recording: new Blob(["audio"]), prompt: { ...prompt, ...overrides }, recordedAt,
  });
  await save("new", 300);
  await save("different-text", 100, { text: "我认识她。" });
  await save("different-kind", 110, { kind: "scene" });
  await save("old", 200);
  assert.equal((await album.readFirstTake({ ...prompt, id: "saved:lesson/1" })).id, "old");
  assert.equal(await album.readFirstTake({ ...prompt, combinationId: "lesson/2" }), null);
});
