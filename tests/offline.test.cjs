const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const scope = "https://example.test/library/pin/";
const worker = fs.readFileSync(path.join(__dirname, "../dist/service-worker.js"), "utf8");

function fixture() {
  const handlers = new Map();
  const stores = new Map();
  const hits = [];
  const failures = new Map();
  const url = (asset) => new URL(asset, scope).href;
  const requestUrl = (request) => request.url || request;
  let network = true;
  let version = 1;
  let counter = 0;

  const caches = {
    has: async (name) => stores.has(name),
    delete: async (name) => stores.delete(name),
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const entries = stores.get(name);
      return {
        async put(key, value) { entries.set(requestUrl(key), value.clone()); },
        async match(key) { return entries.get(requestUrl(key))?.clone(); },
        async delete(key) { return entries.delete(requestUrl(key)); },
        async keys() { return [...entries.keys()]; },
      };
    },
  };
  const fetch = async (request) => {
    const key = requestUrl(request);
    hits.push(key);
    if (!network) throw new TypeError("Failed to fetch");
    const forced = failures.get(key);
    if (forced) return new Response(forced.body, forced);
    const isHome = [scope, url("index.html")].includes(key);
    return isHome
      ? new Response('<section id="view-today">' + version + '</section><script src="app.js?v=' + version +
        '"></script><link href="https://fonts.example/font.css">', { headers: { "Content-Type": "text/html" } })
      : new Response(key + " version " + version);
  };
  vm.runInNewContext(worker, {
    self: { registration: { scope }, addEventListener: (type, handler) => handlers.set(type, handler) },
    URL, Response, caches, fetch,
    crypto: { randomUUID: () => "snapshot-" + ++counter },
  });
  return {
    hits, stores, failures, url,
    disconnected() { network = false; },
    updated() { version += 1; },
    async message(type, pack) {
      let pending;
      const messages = [];
      handlers.get("message")({
        data: { type, pack },
        ports: [{ postMessage: (message) => messages.push(message) }],
        waitUntil: (promise) => { pending = promise; },
      });
      await pending;
      return messages;
    },
    async open(asset, mode = "same-origin") {
      let response;
      handlers.get("fetch")({
        request: { url: url(asset), method: "GET", mode },
        respondWith: (promise) => { response = promise; },
      });
      return response;
    },
  };
}

test("the practice download includes writing data, the dictionary, and the versioned shell", async () => {
  const app = fixture();
  assert.equal((await app.message("status")).at(-1).packs.practice.ready, false);
  const messages = await app.message("download", "practice");
  assert.equal(messages.at(-1).packs.practice.ready, true);
  assert.equal(messages.at(-1).packs.speech.ready, false);
  const progress = messages.at(-2);
  assert.equal(progress.completed, progress.total);
  assert(!app.hits.some((url) => url.includes("fonts.example") || url.includes("mandarin-asr")));
  app.disconnected();
  assert.match(await (await app.open("?mode=offline", "navigate")).text(), /view-today/);
  for (const asset of ["app.js?v=1", "handwriting-data/056.json", "reading-data/cedict.json", "character-data/components.json"]) {
    assert.match(await (await app.open(asset)).text(), /version 1/);
  }
  assert.equal(await app.open("/another-app/index.html", "navigate"), undefined);
});

test("a refresh that receives HTML for a missing asset preserves the last complete copy", async () => {
  const app = fixture();
  await app.message("download", "practice");
  app.updated();
  app.failures.set(app.url("app.js?v=2"), {
    status: 200, body: "<html>Unavailable</html>", headers: { "Content-Type": "text/html" },
  });
  const result = (await app.message("download", "practice")).at(-1);
  assert.equal(result.type, "error");
  assert.match(result.message, /app\.js/);
  assert.equal((await app.message("status")).at(-1).packs.practice.ready, true);
  assert.equal([...app.stores.keys()].filter((name) => name.includes(":practice:")).length, 1);
  assert.match(await (await app.open(".", "navigate")).text(), /view-today">2/);
  app.disconnected();
  assert.match(await (await app.open(".", "navigate")).text(), /view-today">1/);
});

test("the transcription pack works separately and removing it leaves practice available", async () => {
  const app = fixture();
  await app.message("download", "practice");
  await app.message("download", "speech");
  app.disconnected();
  const cached = await app.open("vendor/mandarin-asr/model.02.bin");
  assert.match(await cached.text(), /model\.02\.bin/);
  const removed = (await app.message("remove", "speech")).at(-1).packs;
  assert.equal(removed.speech.ready, false);
  assert.equal(removed.practice.ready, true);
  await assert.rejects(app.open("vendor/mandarin-asr/model.02.bin"), /Failed to fetch/);
  assert.ok(await app.open(".", "navigate"));
});
