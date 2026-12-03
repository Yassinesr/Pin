"use strict";

const scope = new URL(self.registration.scope);
const urlFor = (path) => new URL(path, scope).href;
const namespace = "pin-offline:" + scope.href + ":";
const metadataName = namespace + "metadata";
const indexUrl = urlFor("index.html");
const packs = ["practice", "speech"];
const jobs = new Map();

const practiceFiles = [
  "app.webmanifest",
  "icons/pin-192.png",
  "icons/pin-512.png",
  "icons/pin-maskable-512.png",
  "reading-data/cedict.json",
  "reading-data/CREDITS.md",
  "character-data/components.json",
  "character-data/credits.txt",
  "character-data/GPL-3.0.txt",
  "character-data/LGPL-3.0.txt",
  "character-data/UPSTREAM-COPYING.txt",
  "handwriting-data/ARPHICPL.TXT",
  "handwriting-data/credits.txt",
  "vendor/hanzi-writer-LICENSE.txt",
  ...Array.from({ length: 57 }, (_, index) =>
    "handwriting-data/" + String(index).padStart(3, "0") + ".json"),
];

const speechFiles = [
  "vosk.worker.js",
  "vosk.wasm.js",
  "vosk.wasm",
  "model.00.bin",
  "model.01.bin",
  "model.02.bin",
  "NOTICE.txt",
  "LICENSE-apache-2.0.txt",
  "LICENSE-uuid.txt",
  "model-readme.txt",
].map((name) => "vendor/mandarin-asr/" + name);

function inScope(url) {
  return url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
}

function metaKey(pack) {
  return urlFor("_pin_offline/" + pack);
}

async function savedPack(pack) {
  const cache = await caches.open(metadataName);
  const pointer = await cache.match(metaKey(pack));
  if (!pointer) return null;
  const record = await pointer.json();
  return record?.name?.startsWith(namespace + pack + ":") ? record : null;
}

async function statusOf(pack) {
  const record = await savedPack(pack);
  if (!record || !await caches.has(record.name)) return { ready: false };
  const cache = await caches.open(record.name);
  return { ready: (await cache.keys()).length === record.files, savedAt: record.savedAt };
}

async function fetchFile(url, html = false) {
  const response = await fetch(url, { cache: "reload", credentials: "same-origin" });
  if (!inScope(new URL(response.url || url)) || response.status !== 200 ||
      (!html && response.headers.get("Content-Type")?.includes("text/html"))) {
    const name = new URL(url).pathname.split("/").slice(-2).join("/");
    throw new Error("Couldn’t download " + name + ". Reconnect and try again.");
  }
  return response;
}

function shellUrls(html) {
  const paths = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi),
    ...html.matchAll(/<link\b[^>]*\bhref=["']([^"']+)["']/gi)]
    .map((match) => new URL(match[1], scope));
  return paths.filter(inScope).map((url) => url.href);
}

async function download(pack, progress) {
  const old = await savedPack(pack);
  const name = namespace + pack + ":" + crypto.randomUUID();
  const stage = await caches.open(name);
  try {
    let initial = 0;
    let files = speechFiles.map(urlFor);
    if (pack === "practice") {
      const response = await fetchFile(indexUrl, true);
      const html = await response.clone().text();
      if (!html.includes('id="view-today"')) throw new Error("Open Pín online and try the download again.");
      await stage.put(indexUrl, response);
      initial = 1;
      files = [...new Set([...shellUrls(html), ...practiceFiles.map(urlFor)])];
    }
    let completed = initial;
    const total = files.length + initial;
    progress({ completed, total });
    for (let offset = 0; offset < files.length; offset += 6) {
      const batch = await Promise.allSettled(files.slice(offset, offset + 6).map(async (url) => {
        await stage.put(url, await fetchFile(url));
        completed += 1;
        progress({ completed, total });
      }));
      const failed = batch.find(({ status }) => status === "rejected");
      if (failed) throw failed.reason;
    }
    if ((await stage.keys()).length !== total) throw new Error("Some offline files couldn’t be saved.");
    const meta = await caches.open(metadataName);
    await meta.put(metaKey(pack), new Response(JSON.stringify({ name, files: total, savedAt: Date.now() })));
  } catch (error) {
    await caches.delete(name);
    throw error;
  }
  if (old) await caches.delete(old.name);
}

async function remove(pack) {
  if (jobs.has(pack)) throw new Error("Wait for the download to finish before removing it.");
  const record = await savedPack(pack);
  const meta = await caches.open(metadataName);
  await meta.delete(metaKey(pack));
  if (record) await caches.delete(record.name);
}

function startDownload(pack, port) {
  const running = jobs.get(pack);
  if (running) {
    running.ports.add(port);
    if (running.progress) port.postMessage(running.progress);
    return running.promise;
  }
  const job = { ports: new Set([port]), progress: null };
  const publish = (count) => {
    job.progress = { type: "progress", pack, ...count };
    for (const listener of job.ports) listener.postMessage(job.progress);
  };
  job.promise = download(pack, publish).finally(() => jobs.delete(pack));
  jobs.set(pack, job);
  return job.promise;
}

async function sendStatus(port) {
  const results = await Promise.all(packs.map(statusOf));
  port.postMessage({
    type: "status",
    packs: Object.fromEntries(packs.map((pack, index) => [pack, {
      ...results[index],
      downloading: jobs.has(pack),
    }])),
  });
}

self.addEventListener("install", (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("message", (event) => {
  const port = event.ports[0];
  const { type, pack } = event.data || {};
  if (!port || (type !== "status" && !packs.includes(pack))) return;
  event.waitUntil((async () => {
    try {
      if (type === "download") await startDownload(pack, port);
      else if (type === "remove") await remove(pack);
      else if (type !== "status") return;
      await sendStatus(port);
    } catch (error) {
      const message = error?.name === "QuotaExceededError" ?
        "The browser ran out of space. Free some storage and try again." :
        error?.message === "Failed to fetch" || error?.name === "TypeError" ?
          "The download stopped. Check your connection and try again." : error?.message || "Please try again.";
      port.postMessage({ type: "error", message });
    }
  })());
});

async function offlineResponse(request, url) {
  const isHome = request.mode === "navigate" &&
    (url.pathname === scope.pathname || url.pathname === new URL(indexUrl).pathname);
  const pack = url.pathname.startsWith(scope.pathname + "vendor/mandarin-asr/") ? "speech" : "practice";
  const record = await savedPack(pack);
  if (!record || !await caches.has(record.name)) return null;
  const cache = await caches.open(record.name);
  return cache.match(isHome ? indexUrl : request);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || !inScope(url)) return;
  event.respondWith(fetch(request).catch(async (error) => {
    const saved = await offlineResponse(request, url);
    if (saved) return saved;
    throw error;
  }));
});
