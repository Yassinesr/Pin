const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const day = 86_400_000;
const retry = 600_000;
const now = Date.UTC(2026, 11, 3, 10);
const storageKey = "pin.learning.v1";

function load(initial = {}, { decks = true } = {}) {
  const saved = new Map(Object.entries(initial).map(([key, value]) => [key, JSON.stringify(value)]));
  const localStorage = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
  };
  const window = {
    ...(decks ? { CURRICULUM: [{ rank: 1, char: "人" }, { rank: 2, char: "来" }] } : {}),
    SPOKEN_WORDS: [
      { rank: 1, word: "人", pinyin: "rén", gloss: "person" },
      { rank: 2, word: "来", pinyin: "lái", gloss: "to come" },
      { rank: 3, word: "有", pinyin: "yǒu", gloss: "to have" },
    ],
    ...(decks ? { SPOKEN_SENTENCES: [{ rank: 1, text: "你来了吗？" }] } : {}),
    dispatchEvent() {},
  };
  const context = vm.createContext({ window, localStorage, Intl, CustomEvent: class {} });
  for (const name of ["review-schedule.js", "word-bank.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../dist", name), "utf8"), context, { filename: name });
  }
  return { review: window.PinReviewSchedule, bank: window.PinWordBank, saved, window };
}

test("successful due reviews reach 60 and 120 days and early checks keep the current date", () => {
  const { review } = load();
  let anchor = now;
  let record = null;
  for (const interval of [1, 3, 7, 14, 30, 60, 120]) {
    record = review.next(record, true, anchor);
    assert.equal(record.dueAt - anchor, interval * day);
    anchor = record.dueAt;
  }
  const early = review.next(record, true, anchor - day);
  assert.equal(early.dueAt, record.dueAt);
  assert.equal(early.stage, record.stage);
  const missed = review.next(record, false, anchor);
  assert.equal(missed.dueAt, anchor + retry);
  assert.equal(missed.stage, -1);
});

test("migration preserves all decks, reconciles the latest legacy word attempt, and is permanent", () => {
  const { review, bank, saved } = load({
    "pin.study.v1": { entries: { 1: { stage: 3, dueAt: now + 14 * day }, 2: { stage: -1, dueAt: null } } },
    "pin.spokenReviews.v1": {
      words: { 1: { stage: 2, dueAt: now + 7 * day }, 2: { stage: 0, dueAt: now + day } },
      sentences: { 1: { stage: 2, dueAt: now + 7 * day } },
    },
    "pin.bankQuiz.v1": {
      reviews: { 人: { stage: -1, dueAt: now + retry + 100 }, 来: { stage: -1, dueAt: now + retry - 100 } },
    },
  });
  assert.equal(review.get("character", 1).dueAt, now + 14 * day);
  assert.equal(review.get("character", 2), null);
  assert.equal(review.get("sentence", 1).dueAt, now + 7 * day);
  assert.equal(review.get("word", "人").stage, -1);
  assert.equal(review.get("word", "来").stage, 0);
  assert.equal(review.get("word", "来").dueAt, now + day);
  assert.equal(bank.getEntry("来").status, "learning");
  assert.equal(bank.has("来"), false);
  const ledger = JSON.parse(saved.get(storageKey));
  assert.equal(ledger.version, 1);
  saved.set("pin.spokenReviews.v1", JSON.stringify({ words: {} }));
  assert.equal(review.get("word", "来").stage, 0);
});

test("writing, a character check, and an unsupported self-report do not confirm a word", () => {
  const { review, bank } = load();
  bank.add("人", "writing");
  review.grade("character", 1, true, { source: "study", evidence: "checked", now });
  assert.equal(bank.getEntry("人").status, "seen");
  assert.equal(bank.has("人"), false);
  review.grade("word", "人", true, { source: "spoken", evidence: "self", now });
  assert.equal(bank.getEntry("人").status, "learning");
  assert.equal(bank.getWords().length, 0);
});

test("a word check confirms familiarity and a later quiz miss demotes that same word", () => {
  const { review, bank } = load();
  review.grade("word", "人", true, { source: "spoken", evidence: "checked", now });
  assert.equal(bank.getWords().length, 1);
  const spoken = review.get("word", "人");
  review.grade("word", "人", true, { source: "quiz", evidence: "checked", now: now + 100 });
  assert.equal(review.get("word", "人").dueAt, spoken.dueAt);
  review.grade("word", "人", false, { source: "quiz", evidence: "checked", now: now + 200 });
  assert.equal(bank.getWords().length, 0);
  assert.equal(bank.getEntry("人").status, "learning");
  assert.equal(review.get("word", "人").stage, -1);
  assert.equal(review.get("word", "人").dueAt, now + 200 + retry);
});

test("one queue orders due characters, words, and sentences", () => {
  const { review } = load();
  review.grade("word", "人", true, { now, source: "spoken", evidence: "checked" });
  review.grade("sentence", 1, true, { now: now + 100, source: "spoken", evidence: "self" });
  review.grade("character", 1, false, { now, source: "study" });
  review.grade("character", 2, false, { now, source: "study" });
  const due = review.getDue(now + 2 * day);
  assert.deepEqual(Array.from(due, ({ kind, rank }) => [kind, rank]), [
    ["character", 1], ["character", 2], ["word", 1], ["sentence", 1],
  ]);
  assert.equal(due[2].word, "人");
  assert.equal(review.getDue(now).length, 0);
});

test("legacy character and sentence records survive when their decks are not loaded", () => {
  const ledger = { version: 1, records: {
    character: { 900: { stage: 2, dueAt: now + day, source: "study", evidence: "legacy" } },
    word: {},
    sentence: { 12: { stage: 1, dueAt: now + day, source: "spoken", evidence: "legacy" } },
  } };
  const { review, saved, window } = load({ [storageKey]: ledger }, { decks: false });
  assert.equal(window.CURRICULUM, undefined);
  review.grade("word", "有", true, { now, source: "study", evidence: "checked" });
  const records = JSON.parse(saved.get(storageKey)).records;
  assert.equal(records.character[900].stage, 2);
  assert.equal(records.sentence[12].stage, 1);
  assert.equal(records.word["有"].stage, 0);
});
