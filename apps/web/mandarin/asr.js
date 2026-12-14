(() => {
  "use strict";

  const assets = new URL("mandarin/", document.baseURI);
  const urls={};
  function asset(name){
    const node=document.getElementById('local-'+name);
    if(!node)return new URL(name,assets).href;
    if(!urls[name]){
      const type=name.endsWith('.js')?'text/javascript':name.endsWith('wasm')?'application/wasm':'application/octet-stream';
      const bytes=Uint8Array.from(atob(node.textContent),x=>x.charCodeAt(0));
      urls[name]=URL.createObjectURL(new Blob([bytes],{type}));
    }
    return urls[name];
  }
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
        import(asset("vosk.wasm.js")),
        Promise.all(modelParts.map(async (name) => {
          const response = await fetch(asset(name), { signal });
          if (!response.ok) throw new Error("The Mandarin model download failed.");
          return response.blob();
        })),
      ]);
      signal.throwIfAborted();
      modelUrl = URL.createObjectURL(new Blob(parts, { type: "application/gzip" }));
      client = new VoskClient({
        modelUrl: new Blob(parts,{type:"application/gzip"}),
        workerUrl: asset("vosk.worker.js"),
        wasmUrl: await (await fetch(asset("vosk.wasm"))).blob(),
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
    onStatus("Preparing the Mandarin speech model. This can take a moment.");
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

  function recognize(client, samples, signal) {
    return new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const recognizer = new client.KaldiRecognizer(sampleRate);
      const listeners = new AbortController();
      const words = [],spans=[];recognizer.setWords(true);
      const finish = (error) => {
        clearTimeout(timer);
        listeners.abort();
        recognizer.remove();
        if (error) reject(error);
        else resolve({spans,text:words.join(" ").replace(/(?<=\p{Script=Han})\s+(?=\p{Script=Han})/gu, "")});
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
        if (text) {words.push(text);spans.push(...(event.detail.result.result||[]));}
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

  async function transcribe(recording, { signal, details=false, onStatus = () => {} }) {
    const samples = await decode(recording);
    signal.throwIfAborted();
    const client = await getModel(onStatus);
    signal.throwIfAborted();
    onStatus("Transcribing your recording…");
    try {
      const result=await recognize(client,samples,signal);return details?{...result,samples}:result.text;
    } catch (error) {
      if (!signal.aborted && model === client) {
        client.terminate();
        model = undefined;
      }
      throw error;
    }
  }

  // Share the same in-flight promise with transcription. A failed warmup
  // leaves getModel free to retry on demand, without opening the microphone.
  window.PinMandarinASR = { transcribe, preload: () => getModel(() => {}).then(() => true, () => false) };
  window.addEventListener("pagehide", () => {
    modelRequest?.abort();
    model?.terminate();
    model = undefined;
  });
})();
