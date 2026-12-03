const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function load() {
  const storage = new Map();
  const window = { dispatchEvent() {} };
  const context = vm.createContext({
    window,
    document: { addEventListener() {} },
    localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: (key) => storage.delete(key) },
    Intl,
    CustomEvent: class {},
  });
  for (const file of ["spoken-words.js", "review-schedule.js", "word-bank.js", "paragraph-scenes.js", "paragraph-lexicon.js", "paragraph-engine.js", "lessons.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../dist", file), "utf8"), context, { filename: file });
  }
  return window;
}

test("a check never offers a second correct meaning", () => {
  const window = load();
  const target = { word: "在", pinyin: "zài", gloss: "to be at; marks an action in progress" };
  const pool = [
    { word: "于", gloss: "at; in" },
    { word: "正在", gloss: "in the process of" },
    { word: "就", gloss: "right away; then; just" },
    ...window.SPOKEN_WORDS.slice(0, 400),
  ];
  for (let round = 0; round < 200; round += 1) {
    const choices = window.PinLessons.choicesFor(target, pool);
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices).size, 4);
    assert(choices.includes("to be at; marks an action in progress"));
    assert(!choices.includes("at; in") && !choices.includes("in the process of"));
  }
});

test("every word a learner can meet gets four distinct options", () => {
  const window = load();
  const seen = new Map();
  for (let lesson = 0; lesson < 40; lesson += 1) {
    for (const entry of window.PinParagraphEngine.lessonWords(5)) {
      seen.set(entry.word, entry);
      window.PinReviewSchedule.grade("word", entry.word, true, { source: "study", evidence: "checked" });
    }
  }
  const pool = window.SPOKEN_WORDS.slice(0, 400);
  for (const entry of seen.values()) {
    const choices = window.PinLessons.choicesFor(entry, pool);
    assert.equal(new Set(choices).size, 4, entry.word);
  }
});
