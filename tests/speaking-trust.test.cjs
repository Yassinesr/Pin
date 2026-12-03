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
