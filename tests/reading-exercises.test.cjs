const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function load(files, variables = {}) {
  const context = vm.createContext({ ...variables });
  context.window = context;
  for (const file of files) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../dist", file), "utf8"), context, { filename: file });
  }
  return context;
}

function readingFixture() {
  const known = new Set();
  const storage = new Map();
  const context = load(["spoken-words.js", "paragraph-scenes.js", "paragraph-lexicon.js", "paragraph-engine.js", "reading-check.js"], {
    localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    PinWordBank: { getWords: () => [...known].map((word) => ({ word })) },
    FormData: class { constructor(form) { this.form = form; } get(name) { return this.form.answers[name] ?? null; } },
  });
  return { context, known, storage };
}

function knowAll(context, known) {
  for (const line of Object.values(context.PARAGRAPH_LEXICON.tokens)) {
    for (const [word, pinyin, gloss] of line) if (pinyin && gloss) known.add(word);
  }
}

test("a known-word character family shows each distinct character with the source word", () => {
  const context = load(["curriculum.js", "character-families.js"]);
  const data = JSON.parse(fs.readFileSync(path.join(__dirname, "../dist/character-data/components.json"), "utf8"));
  const known = [{ word: "你好" }, { word: "他" }, { word: "我们" }, { word: "你好" }];
  const groups = context.PinCharacterFamilies.group(data, known, "你");
  assert.equal(groups[0].part, "亻");
  assert.equal(groups[0].selected, true);
  assert.deepEqual(new Set(groups[0].members.map(({ character }) => character)), new Set(["你", "他", "们"]));
  assert.equal(groups[0].members.find(({ character }) => character === "们").word, "我们");
  assert.equal(context.PinCharacterFamilies.group(data, [{ word: "他" }, { word: "他" }]).length, 0);
});

test("reading checks require full familiarity and avoid seen passages", () => {
  const { context, known, storage } = readingFixture();
  const engine = context.PinParagraphEngine;
  const scenes = new Set(["primer-meeting"]);
  assert.equal(engine.nextCheckPassage([], scenes), null);
  knowAll(context, known);
  const first = engine.nextCheckPassage([], scenes);
  const second = engine.nextCheckPassage([first.id], scenes);
  assert.notEqual(first.id, second.id);
  storage.set("pin.paragraphs.v1", JSON.stringify({ history: [first.id], current: { id: second.id, completed: false } }));
  const next = engine.nextCheckPassage([], scenes);
  assert(![first.id, second.id].includes(next.id));
  known.clear();
  assert.equal(engine.checkPassageById(next.id), null);
  assert.equal(engine.checkPassageById(next.id, false).text, next.text);
});

test("all authored scenes have two distinct questions for each supported passage", () => {
  const { context } = readingFixture();
  const scenes = [...context.PARAGRAPH_SCENES, ...context.PARAGRAPH_LEXICON.starterScenes];
  for (const scene of scenes) {
    for (let index = 0; index < scene.middles.length; index += 1) {
      const card = context.PinParagraphEngine.checkPassageById([scene.id, 0, index, 0].join("/"), false);
      assert.ok(card, scene.id);
      const questions = context.PinReadingCheck.questionsFor(card);
      assert.equal(questions.length, 2, scene.id);
      for (const question of questions) {
        assert.equal(new Set(question.choices).size, 3, scene.id);
        assert.ok(question.choices[question.answer], scene.id);
      }
    }
  }
});

test("a reading check resumes its exact passage and opens a new check after seven days", () => {
  const { context, known, storage } = readingFixture();
  const check = context.PinReadingCheck;
  const handlers = new Map();
  const host = {
    innerHTML: "",
    addEventListener: (name, listener) => handlers.set(name, listener),
    removeEventListener: (name) => handlers.delete(name),
    querySelector: () => ({ focus() {} }),
  };
  assert.equal(check.status(), "learning");
  knowAll(context, known);
  assert.equal(check.status(), "ready");
  check.show(host);
  assert.match(host.innerHTML, /A fresh passage is ready/);
  handlers.get("click")({ target: { closest: () => true } });
  const started = JSON.parse(storage.get("pin.readingCheck.v1"));
  const card = context.PinParagraphEngine.checkPassageById(started.active.id);
  assert.equal(check.status(), "active");
  assert.equal(started.seen[0], card.id);
  check.hide();
  check.show(host);
  assert(host.innerHTML.includes(card.text));
  const answers = Object.fromEntries(check.questionsFor(card).map(({ answer }, index) => ["question-" + index, String(answer)]));
  handlers.get("submit")({ target: { tagName: "FORM", answers }, preventDefault() {} });
  assert.match(host.innerHTML, /2 of 2 correct/);
  const completed = JSON.parse(storage.get("pin.readingCheck.v1"));
  const nextDate = completed.completedAt + 7 * 24 * 60 * 60 * 1000;
  assert.equal(check.status(nextDate - 1), "waiting");
  assert.equal(check.status(nextDate), "ready");
});
