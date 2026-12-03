(() => {
  "use strict";

  const assets = new URL("vendor/mandarin-asr/", document.baseURI);
  const modelParts = ["model.00.bin", "model.01.bin", "model.02.bin"];
  const sampleRate = 16_000;
  let model;
  let loading;
  let modelRequest;

  function waitForModel(client, signal) {
    return new Promise((resolve, reject) => {
      const listeners = new AbortController();
      const options = { signal: listeners.signal };
      const finish = (error) => {
        listeners.abort();
        if (error) reject(error);
        else resolve(client);
      };
      client.addEventListener("load", (event) => {
        finish(event.detail.result ? null : new Error("The Mandarin model could not load."));
      }, options);
      client.addEventListener("error", (event) => finish(new Error(event.detail?.error || "Transcription is unavailable.")), options);
      signal.addEventListener("abort", () => finish(signal.reason), options);
    });
  }

  async function prepareModel(signal) {
    let client;
    let modelUrl;
    try {
      const [{ VoskClient }, parts] = await Promise.all([
        import(new URL("vosk.wasm.js", assets)),
        Promise.all(modelParts.map(async (name) => {
          const response = await fetch(new URL(name, assets), { signal });
          if (!response.ok) throw new Error("The Mandarin model download failed.");
          return response.blob();
        })),
      ]);
      signal.throwIfAborted();
      modelUrl = URL.createObjectURL(new Blob(parts, { type: "application/gzip" }));
      client = new VoskClient({
        modelUrl,
        workerUrl: new URL("vosk.worker.js", assets).href,
        wasmUrl: new URL("vosk.wasm", assets).href,
        logLevel: -2,
      });
      return await waitForModel(client, signal);
    } catch (error) {
      client?.terminate();
      throw error;
    } finally {
      if (modelUrl) URL.revokeObjectURL(modelUrl);
    }
  }

  function getModel(onStatus) {
    if (model?.ready) return Promise.resolve(model);
    onStatus("Preparing the Mandarin speech model. First use downloads about 44 MB.");
    if (!loading) {
      modelRequest = new AbortController();
      const request = modelRequest;
      const timer = setTimeout(() => request.abort(new Error("Model preparation timed out.")), 90_000);
      loading = prepareModel(request.signal).then((client) => { model = client; return client; }).finally(() => {
        clearTimeout(timer);
        request.abort();
        modelRequest = undefined;
        loading = undefined;
      });
    }
    return loading;
  }

  async function decode(recording) {
    const Context = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Context) throw new Error("This browser cannot decode recordings.");
    const context = new Context(1, 1, sampleRate);
    const audio = await context.decodeAudioData(await recording.arrayBuffer());
    if (audio.numberOfChannels === 1) return audio.getChannelData(0);
    const mono = new Float32Array(audio.length);
    for (let channel = 0; channel < audio.numberOfChannels; channel++) {
      const samples = audio.getChannelData(channel);
      for (let i = 0; i < mono.length; i++) mono[i] += samples[i] / audio.numberOfChannels;
    }
    return mono;
  }

  function hasAudibleSignal(samples) {
    const frameLength = sampleRate / 50;
    let audibleFrames = 0;
    for (let offset = 0; offset + frameLength <= samples.length; offset += frameLength) {
      let mean = 0;
      let power = 0;
      for (let index = offset; index < offset + frameLength; index++) {
        const sample = samples[index];
        mean += sample;
        power += sample * sample;
      }
      mean /= frameLength;
      // Ignore DC offset and isolated spikes. This checks level only, not whether the sound is speech.
      if (power / frameLength - mean * mean >= 0.00001 && ++audibleFrames >= 3) return true;
    }
    return false;
  }

  function recognize(client, samples, signal) {
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const recognizer = new client.KaldiRecognizer(sampleRate);
      const listeners = new AbortController();
      const words = [];
      const finish = (error) => {
        clearTimeout(timer);
        listeners.abort();
        recognizer.remove();
        if (error) reject(error);
        else resolve(words.join(" ").replace(/(?<=\p{Script=Han})\s+(?=\p{Script=Han})/gu, ""));
      };
      const timer = setTimeout(() => finish(new Error("Transcription timed out.")), 90_000);
      const options = { signal: listeners.signal };
      const chunkSize = sampleRate * 4;
      let offset = 0;
      let final = false;
      const feed = () => {
        if (offset >= samples.length) {
          final = true;
          recognizer.retrieveFinalResult();
          return;
        }
        recognizer.acceptWaveformFloat(samples.subarray(offset, offset + chunkSize), sampleRate);
        offset += chunkSize;
      };
      const receive = (event) => {
        const text = event.detail.result.text?.trim();
        if (text) words.push(text);
        if (final) finish();
        else feed();
      };
      const handleError = (event) => finish(new Error(event.detail?.error || "Transcription failed."));
      recognizer.addEventListener("result", receive, options);
      recognizer.addEventListener("partialresult", receive, options);
      recognizer.addEventListener("error", handleError, options);
      client.addEventListener("error", handleError, options);
      signal.addEventListener("abort", () => finish(signal.reason), options);
      feed();
    });
  }

  async function transcribe(recording, { signal, onStatus = () => {} }) {
    const samples = await decode(recording);
    signal.throwIfAborted();
    if (!hasAudibleSignal(samples)) {
      const error = new Error("The recording is too quiet for a transcript.");
      error.name = "QuietRecordingError";
      throw error;
    }
    const client = await getModel(onStatus);
    signal.throwIfAborted();
    onStatus("Transcribing your recording…");
    try {
      return await recognize(client, samples, signal);
    } catch (error) {
      if (!signal.aborted && model === client) {
        client.terminate();
        model = undefined;
      }
      throw error;
    }
  }

  window.PinMandarinASR = { transcribe };
  window.addEventListener("pagehide", () => {
    modelRequest?.abort();
    model?.terminate();
    model = undefined;
  });
})();
