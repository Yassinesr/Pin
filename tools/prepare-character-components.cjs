// Run with a copy of Make Me a Hanzi's dictionary.txt (see dist/character-data/credits.txt).
const fs = require("node:fs");
const path = require("node:path");

if (process.argv.length !== 3) {
  console.error("Usage: node tools/prepare-character-components.cjs <dictionary.txt>");
  process.exit(1);
}

global.window = {};
require("../dist/curriculum.js");
const ranked = new Set(window.CURRICULUM.map(({ char }) => char));
const items = Object.create(null);
for (const line of fs.readFileSync(process.argv[2], "utf8").trim().split(/\r?\n/)) {
  const { character, decomposition } = JSON.parse(line);
  if (!ranked.has(character) || !decomposition || decomposition.startsWith("？")) continue;
  const components = [...new Set(Array.from(decomposition).filter((symbol) =>
    symbol !== character && /^\p{Script=Han}$/u.test(symbol)))];
  if (components.length) items[character] = components;
}

const output = path.join(__dirname, "../dist/character-data/components.json");
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, JSON.stringify(items) + "\n");
console.log(`Wrote components for ${Object.keys(items).length} of ${ranked.size} ranked characters.`);
