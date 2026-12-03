const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function fixture() {
  const storage = new Map();
  const context = vm.createContext({
    CustomEvent: class { constructor(type) { this.type = type; } },
    dispatchEvent() {},
    localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
  });
  context.window = context;
  for (const script of ["paste-reader.js", "word-bank.js", "review-schedule.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, "../dist", script), "utf8"), context, { filename: script });
  }
  return context;
}

test("pasted reading counts Han word occurrences and preserves the display spelling", () => {
  const { makeDictionary, tokenize, plan } = fixture().PinPasteReader;
  const dictionary = makeDictionary({
    words: [["筷子", "kuài zi", "chopsticks"], ["汤", "tāng", "soup"], ["咖啡", "kā fēi", "coffee"]],
    aliases: [["湯", "汤"]],
  });
  const text = "咖啡，湯、湯。筷子！$28";
  const tokens = tokenize(text, dictionary);
  assert.equal(tokens.map(({ text }) => text).join(""), text);
  const result = plan(tokens, (word) => word === "咖啡");
  assert.equal(result.total, 4);
  assert.equal(result.known, 1);
  assert.equal(result.target, 3);
  assert.equal(result.words.length, 1);
  assert.equal(result.words[0].entry.word, "汤");
  assert.equal(result.words[0].spelling, "湯");
});

test("the plan uses the fewest words for the word split and reports unreachable coverage", () => {
  const { plan } = fixture().PinPasteReader;
  const tokens = ["猫", "猫", "猫", "狗", "狗", "鱼", "鱼", "兔", "龟", "龟"]
    .map((word) => ({ word, text: word, entry: word === "龟" ? null : { word } }));
  const result = plan(tokens, (word) => word === "兔");
  assert.equal(result.words.length, 3);
  assert.equal(result.covered, 8);
  assert.equal(result.unsupported, 2);
  const all = plan(tokens, (word) => word === "兔", 100);
  assert.equal(all.reachable, false);
  assert.equal(all.covered, 8);
});

test("an unfamiliar dictionary word can be reviewed without showing it as known", () => {
  const { PinWordBank, PinReviewSchedule } = fixture();
  const entry = { word: "筷子", pinyin: "kuài zi", gloss: "chopsticks" };
  const now = 1000;
  const queued = PinReviewSchedule.queueLookup(entry, now);
  assert.equal(queued.stage, -1);
  assert.equal(PinReviewSchedule.getDue(now)[0].word, entry.word);
  assert.equal(PinWordBank.getEntry(entry.word).gloss, "chopsticks");
  assert.equal(PinWordBank.has(entry.word), false);
  PinReviewSchedule.grade("word", entry.word, true, { source: "study", evidence: "checked", now });
  assert.equal(PinWordBank.has(entry.word), true);
  assert.equal(PinReviewSchedule.queueLookup(entry, now + 500), null);
  assert.equal(PinReviewSchedule.getDue(now + 500).length, 0);
});
