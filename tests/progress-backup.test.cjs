const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../dist/progress-backup.js"), "utf8");
const audioBytes = Uint8Array.from({ length: 49_159 }, (_, index) => index % 256);
const study = {
  entries: { 1: { stage: 2, dueAt: 2_000_000_000_000 } },
  days: { "2026-12-01": [1] },
  sessions: {
    learn: { ranks: [1], queue: [1], phase: "recall", index: 0, again: {},
      resolved: [], remembered: 0, revealed: false, complete: false,
      challenge: { seed: 1, introIndex: 1, choice: null, run: 0, best: 0 } },
  },
  lastMode: "learn",
};
const learning = {
  version: 1,
  records: { character: {}, word: { "朋友": { stage: 2, dueAt: 2_000_000_000_000, evidence: "checked" } }, sentence: {} },
};
const take = {
  id: "test-recording",
  promptKey: JSON.stringify(["paragraph", "meeting/0/0/0", "你好。"]),
  prompt: {
    kind: "paragraph", id: "meeting/0/0/0", title: "Meeting a friend",
    text: "你好。", pinyin: "Nǐ hǎo.", translation: "Hello.", prompt: "",
    tokens: [{ text: "你好", word: "你好", entry: { word: "你好", pinyin: "nǐ hǎo", gloss: "hello" }, known: true }, { text: "。" }],
  },
  recordedAt: 1_876_000_000_000,
  transcript: "你好",
  recording: new Blob([audioBytes], { type: "audio/webm;codecs=opus" }),
};

function fixture(values, takes = [take]) {
  const storage = new Map(Object.entries(values));
  let album = takes;
  let albumFailure = false;
  let keyFailure;
  const window = {
    addEventListener() {},
    localStorage: {
      getItem: (key) => storage.get(key) ?? null,
      removeItem: (key) => storage.delete(key),
      setItem(key, value) {
        if (keyFailure === key) {
          keyFailure = null;
          throw new Error("Quota exceeded");
        }
        storage.set(key, value);
      },
    },
    PinVoiceAlbum: {
      backup: {
        readAll: async () => album,
        replaceAll: async (recordings) => {
          if (albumFailure) throw new Error("IndexedDB aborted");
          album = recordings;
        },
      },
    },
  };
  vm.runInNewContext(source, { window, Blob, btoa, atob, Uint8Array }, { filename: "progress-backup.js" });
  return {
    api: window.PinProgressBackup, storage,
    album: () => album,
    stopAlbum: () => { albumFailure = true; },
    failWrite: (key) => { keyFailure = key; },
  };
}

test("backup restores study and Voice Album data from another browser origin", async () => {
  const sourceStore = fixture({
    "pin.characterExtension.v1": "true",
    "pin.study.v1": JSON.stringify(study),
    "pin.learning.v1": JSON.stringify(learning),
    "pin.wordBank.v1": JSON.stringify({ entries: [{ word: "朋友", pinyin: "péngyou", gloss: "friend", sources: ["spoken"] }] }),
    "pin.writing.v1": JSON.stringify({ lastRank: 7, mode: "trace", written: [7] }),
    "pin.paragraphs.v1": JSON.stringify({ current: null, completed: 1, generation: 2, history: ["meeting/0/0/0"] }),
    "pin.dailyConversation.v1": JSON.stringify({ startedOn: 20000, revealedOn: null }),
    "pin.bankQuiz.v1": JSON.stringify({ lastWords: ["朋友"], reviews: {} }),
    "pin.flow.v1": JSON.stringify({ day: "2026-12-01", rank: 1, word: "朋友", done: { words: true } }),
    "pin.spoken.v1": JSON.stringify({ words: 6 }),
    "pin.spokenReviews.v1": JSON.stringify({ words: { 6: { stage: 0, dueAt: 2_000_000_000_000 } } }),
    "unrelated-secret": "excluded",
  });
  const backup = await sourceStore.api.create();
  const receiving = fixture({ "unrelated-secret": "keep" }, []);
  assert.equal(Object.hasOwn(backup.storage, "unrelated-secret"), false);
  await receiving.api.restore(receiving.api.prepareRestore(JSON.stringify(backup)));
  assert.equal(receiving.storage.get("unrelated-secret"), "keep");
  for (const [key, raw] of Object.entries(backup.storage)) assert.equal(receiving.storage.get(key), raw);
  const [saved] = receiving.album();
  assert.equal(saved.promptKey, take.promptKey);
  assert.equal(saved.transcript, take.transcript);
  assert.equal(saved.recordedAt, take.recordedAt);
  assert.deepEqual(JSON.parse(JSON.stringify(saved.prompt)), take.prompt);
  assert.equal(saved.recording.type, take.recording.type);
  assert.deepEqual(new Uint8Array(await saved.recording.arrayBuffer()), audioBytes);
});

test("a study-only backup replaces study data and preserves the recipient's album", async () => {
  const sourceStore = fixture({ "pin.characterExtension.v1": "true" });
  sourceStore.stopAlbum();
  const backup = await sourceStore.api.create(false);
  assert.equal(backup.recordings, null);
  const receiving = fixture({ "pin.study.v1": JSON.stringify(study) });
  await receiving.api.restore(receiving.api.prepareRestore(JSON.stringify(backup)));
  assert.equal(receiving.storage.get("pin.characterExtension.v1"), "true");
  assert.equal(receiving.storage.has("pin.study.v1"), false);
  assert.equal(receiving.album()[0], take);
});

test("invalid study data or recordings are rejected before writing", async () => {
  const { api, storage, album } = fixture({ "pin.characterExtension.v1": "true" });
  const backup = await api.create();
  const invalid = [
    { ...backup, version: 999 },
    { ...backup, storage: { "not-pin": "true" } },
    { ...backup, storage: { "pin.study.v1": JSON.stringify({ ...study, sessions: { learn: { ranks: "wrong" } } }) } },
    { ...backup, recordings: [backup.recordings[0], backup.recordings[0]] },
    { ...backup, recordings: [{ ...backup.recordings[0], audio: { type: "text/html", base64: "YQ==" } }] },
    { ...backup, recordings: [{ ...backup.recordings[0], audio: { type: "audio/webm", base64: "!?" } }] },
  ];
  for (const value of invalid) assert.throws(() => api.prepareRestore(JSON.stringify(value)));
  assert.deepEqual([...storage.entries()], [["pin.characterExtension.v1", "true"]]);
  assert.equal(album()[0], take);
});

test("restore returns the previous settings when storage or the album fails", async () => {
  const previous = { "pin.characterExtension.v1": "false", "pin.study.v1": JSON.stringify(study) };
  const receiving = fixture(previous);
  const sourceStore = fixture({ "pin.characterExtension.v1": "true", "pin.learning.v1": JSON.stringify(learning) }, []);
  const backup = receiving.api.prepareRestore(JSON.stringify(await sourceStore.api.create()));
  receiving.failWrite("pin.learning.v1");
  await assert.rejects(receiving.api.restore(backup), /earlier data was restored/);
  assert.deepEqual([...receiving.storage.entries()].sort(), Object.entries(previous).sort());
  receiving.stopAlbum();
  await assert.rejects(receiving.api.restore(backup), /earlier data was restored/);
  assert.deepEqual([...receiving.storage.entries()].sort(), Object.entries(previous).sort());
  assert.equal(receiving.album()[0], take);
});
