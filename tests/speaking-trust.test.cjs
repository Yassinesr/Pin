const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function runScript(name, globals) {
  const file = path.join(__dirname, "..", "dist", name);
  vm.runInNewContext(fs.readFileSync(file, "utf8"), globals, { filename: file });
}

function recorderModel(samples) {
  const requestLog = [];
  const statusLog = [];
  const window = new EventTarget();
  window.OfflineAudioContext = class {
    async decodeAudioData() {
      return { numberOfChannels: 1, getChannelData: () => samples };
    }
  };
  runScript("mandarin-asr.js", {
    window,
    document: { baseURI: "https://pin.example/" },
    URL,
    AbortController,
    setTimeout,
    clearTimeout,
    async fetch(url) {
      requestLog.push(url.pathname);
      throw new Error("Stop after observing model requests");
    },
  });
  return {
    requestLog,
    statusLog,
    transcribe() {
      return window.PinMandarinASR.transcribe(new Blob(), {
        signal: new AbortController().signal,
        onStatus: (status) => statusLog.push(status),
      });
    },
  };
}

test("silence, a constant offset, and isolated peaks skip ASR model preparation", async () => {
  const silence = new Float32Array(16_000);
  const constantOffset = new Float32Array(16_000).fill(0.02);
  const isolatedPeak = new Float32Array(16_000);
  isolatedPeak[2_000] = 0.9;
  for (const samples of [silence, constantOffset, isolatedPeak]) {
    const model = recorderModel(samples);
    await assert.rejects(model.transcribe(), { name: "QuietRecordingError" });
    assert.deepEqual(model.statusLog, []);
    assert.deepEqual(model.requestLog, []);
  }
});

test("a sustained signal can reach the recognizer's model preparation", async () => {
  const model = recorderModel(Float32Array.from({ length: 16_000 }, (_, index) => 0.08 * Math.sin(index / 10)));
  await assert.rejects(model.transcribe(), (error) => error.name !== "QuietRecordingError");
  assert.match(model.statusLog[0], /Preparing the Mandarin speech model/);
  assert.equal(model.requestLog.length, 3);
});

function sceneEnvironment() {
  const mounts = [];
  let releases = 0;
  let click;
  const recorder = {};
  const host = {
    innerHTML: "",
    querySelector(selector) {
      return selector === "[data-scene-recorder]" ? recorder : undefined;
    },
    contains: () => true,
    addEventListener: (_, listener) => { click = listener; },
    removeEventListener: () => { click = undefined; },
  };
  const window = {
    PinWordBank: { getWords: () => [] },
    PinParagraphSpeech: {
      mount: (target, prompt) => { assert.equal(target, recorder); mounts.push(prompt); },
      dispose: () => { releases += 1; },
    },
  };
  runScript("scene-games.js", { window });
  return {
    host,
    mounts,
    show: (mode) => window.PinSceneGames.show(host, mode),
    hide: () => window.PinSceneGames.hide(),
    released: () => releases,
    click(dataset) {
      assert(click, "There is an active scene");
      click({ target: { closest: () => ({ dataset }) } });
    },
  };
}

test("role switching offers an example reply and cannot advance from the old Send action", () => {
  for (const mode of ["friend", "cafe"]) {
    const scene = sceneEnvironment();
    scene.show(mode);
    for (const cafeChoice of ["hot", "ice-last", "more"]) {
      const friendChoice = /id="scene-word-help" class="scene-gloss" hidden><span lang="zh-Hans">窗边/.test(scene.host.innerHTML) ?
        "windowBlue" : "doorBlue";
      scene.click({ sceneChoice: mode === "friend" ? friendChoice : cafeChoice });
      assert.match(scene.host.innerHTML, /data-scene-action="next"/);
      scene.click({ sceneAction: "next" });
    }
    scene.click({ sceneAction: "switch" });
    scene.click({ sceneChoice: mode === "friend" ? "doorBlue" : "more" });
    assert.equal(scene.mounts.length, 1);
    assert.equal(scene.mounts[0].kind, "scene");
    assert.match(scene.host.innerHTML, /aria-pressed="true"/);
    assert.match(scene.host.innerHTML, /<details class="scene-reply"><summary>See an example reply/);
    assert.doesNotMatch(scene.host.innerHTML, /data-scene-action="send"|data-result="correct"/);
    const before = scene.host.innerHTML;
    scene.click({ sceneAction: "send" });
    assert.equal(scene.host.innerHTML, before);
    scene.hide();
    assert.equal(scene.released(), 1);
  }
});
