const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function fixture() {
  const words = new Set();
  const started = new Set();
  const storage = new Map();
  const context = vm.createContext({
    localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    PinWordBank: { getWords: () => [...words].map((word) => ({ word })) },
    PinReviewSchedule: { get: (kind, word) => started.has(word) ? { stage: -1 } : null },
  });
  context.window = context;
  for (const file of ["spoken-words.js", "paragraph-scenes.js", "paragraph-lexicon.js", "paragraph-engine.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../dist", file), "utf8"), context, { filename: file });
  }
  return { engine: context.PinParagraphEngine, deck: context.SPOKEN_WORDS, words, started };
}

function carryOutPlan({ words, engine, deck }) {
  const state = engine.getState();
  assert(state.plan, "A locked learner has a concrete route to a passage");
  const deckTerms = new Set(deck.map(({ word }) => word));
  assert.equal(state.plan.words.length, state.plan.totalNeeded);
  assert.equal(new Set(state.plan.words.map(({ word }) => word)).size, state.plan.totalNeeded);
  for (const target of state.plan.words) {
    assert(deckTerms.has(target.word) && Number.isInteger(target.rank));
    assert(!words.has(target.word), "Practice only words the learner still needs");
    words.add(target.word);
  }
  const finalState = engine.getState();
  assert.equal(finalState.reason, null);
  const passage = engine.generate().current;
  assert(passage && passage.knownTokenCount * 100 >= 70 * passage.totalTokenCount);
}

test("18 arbitrary words can leave reading locked, with a targeted path to a passage", () => {
  const sample = fixture();
  sample.deck.slice(-18).forEach(({ word }) => sample.words.add(word));
  const state = sample.engine.getState();
  assert.equal(state.knownCount, 18);
  assert.equal(state.reason, "no-coverage");
  assert.equal(sample.engine.generate().current, null);
  carryOutPlan(sample);
});

test("the starter plan meets both the bank minimum and passage coverage", () => {
  const sample = fixture();
  assert.equal(sample.engine.getState().reason, "locked");
  carryOutPlan(sample);
  assert(sample.words.size >= 18);
});

test("an old passage stops counting when recalled vocabulary no longer qualifies", () => {
  const sample = fixture();
  carryOutPlan(sample);
  sample.words.clear();
  sample.deck.slice(-18).forEach(({ word }) => sample.words.add(word));
  assert.equal(sample.engine.getState().reason, "no-coverage");
  assert.equal(sample.engine.getState().current, null);
});

test("five-word lessons unlock the first passage, then target a scene the learner can't read yet", () => {
  const sample = fixture();
  let lessons = 0;
  while (sample.engine.getState().reason && lessons < 10) {
    const batch = sample.engine.lessonWords(5);
    assert.equal(batch.length, 5);
    for (const entry of batch) {
      assert(entry.pinyin && entry.gloss, "Every lesson word has a reading and meaning");
      assert(!sample.words.has(entry.word));
      sample.words.add(entry.word);
    }
    lessons += 1;
  }
  assert(lessons <= 4, "The first passage opens within four lessons");
  const state = sample.engine.getState();
  assert.equal(state.readableScenes > 0, true);
  assert(state.next, "After the first passage, lessons aim at another scene");
  const readable = state.readableScenes;
  for (const entry of state.next.words) sample.words.add(entry.word);
  assert(sample.engine.getState().readableScenes > readable);
});

test("lessons skip words already in review and give each word a context sentence when one exists", () => {
  const sample = fixture();
  const first = sample.engine.lessonWords(5);
  first.forEach(({ word }) => sample.started.add(word));
  const second = sample.engine.lessonWords(5);
  assert.equal(second.filter(({ word }) => sample.started.has(word)).length, 0);
  assert(second.every(({ context }) => context?.text), "Starter words appear in a passage or example");
});
