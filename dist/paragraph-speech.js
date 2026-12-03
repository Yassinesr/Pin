(() => {
  "use strict";

  const maxRecordingMs = 90_000;
  const maxRecordingBytes = 8_000_000;
  const maxTranscriptLength = 600;
  const language = "zh-CN";
  let panel;

  function normalized(text) {
    return Array.from(String(text || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, ""));
  }

  function words(text) {
    const tokenize = window.PinParagraphEngine?.tokenize;
    if (typeof tokenize === "function") return tokenize(text);
    if (typeof Intl.Segmenter === "function") {
      return Array.from(new Intl.Segmenter(language, { granularity: "word" }).segment(text),
        ({ segment }) => ({ text: segment }));
    }
    return Array.from(text, (character) => ({ text: character }));
  }

  function indexTokens(tokens) {
    const characters = [];
    const spans = tokens.map(({ text }) => {
      const start = characters.length;
      characters.push(...normalized(text));
      return { text, start, end: characters.length };
    });
    return { characters, spans };
  }

  function align(reference, heard) {
    const target = indexTokens(reference);
    const transcript = indexTokens(heard);
    const a = target.characters;
    const b = transcript.characters;
    const width = b.length + 1;
    const edges = new Uint16Array((a.length + 1) * width);

    // Compare characters so different Mandarin word boundaries do not create false differences.
    // Map the alignment back to whole words when marking the two passages.
    for (let i = a.length - 1; i >= 0; i--) {
      for (let j = b.length - 1; j >= 0; j--) {
        const index = i * width + j;
        edges[index] = a[i] === b[j] ? 1 + edges[index + width + 1] :
          Math.max(edges[index + width], edges[index + 1]);
      }
    }
    const matchedA = new Uint8Array(a.length);
    const matchedB = new Uint8Array(b.length);
    let i = 0;
    let j = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        matchedA[i++] = 1;
        matchedB[j++] = 1;
      } else if (edges[(i + 1) * width + j] >= edges[i * width + j + 1]) i++;
      else j++;
    }
    const markDiff = (spans, matched) => spans.map(({ text, start, end }) => ({
      text,
      different: matched.subarray(start, end).includes(0),
    }));
    return {
      target: markDiff(target.spans, matchedA),
      transcript: markDiff(transcript.spans, matchedB),
    };
  }

  function renderTokens(element, tokens, className, meaning) {
    element.replaceChildren();
    for (const token of tokens) {
      if (!token.different) {
        element.append(token.text);
        continue;
      }
      const mark = document.createElement("mark");
      mark.className = className;
      mark.title = meaning;
      mark.textContent = token.text;
      element.append(mark);
    }
  }

  function setStatus(current, message) {
    current.status.textContent = message;
  }

  function setPhase(current, phase) {
    current.phase = phase;
    current.root.dataset.phase = phase;
    const labels = {
      idle: current.recording ? "Record again" : "Start recording",
      requesting: "Cancel",
      recording: "Stop recording",
      finishing: "Preparing recording…",
      transcribing: "Transcribing…",
    };
    current.control.dataset.speech = phase === "requesting" || phase === "recording" ? "stop" : "start";
    current.control.disabled = !current.canRecord;
    current.control.hidden = !current.canRecord;
    current.control.setAttribute("aria-disabled", String(phase === "finishing" || phase === "transcribing"));
    current.control.classList.replace("button-secondary", "button-primary");
    current.control.textContent = labels[phase];
    current.firstAudio.controls = phase !== "requesting" && phase !== "recording";
    current.retry.hidden = true;
    updateSave(current);
  }

  function compare(current, transcript) {
    const diff = align(current.reference, words(transcript));
    renderTokens(current.target, diff.target, "paragraph-speech-missing", "Different or missing in the transcript");
    renderTokens(current.heard, diff.transcript, "paragraph-speech-extra", "Extra or different in the transcript");
    const expected = diff.target.filter((token) => token.different).length;
    const spoken = diff.transcript.filter((token) => token.different).length;
    const target = current.card.kind === "scene" ? "model line" : "passage";
    current.summary.textContent = current.card.kind === "quiz" ?
      "Compare the transcript with one way to say it." :
      expected || spoken ? "Highlighted words differ between the transcript and the " + target + "." :
        "The recognized words match the " + target + ".";
    current.result.hidden = false;
  }

  const isActive = (current, attempt) => panel === current && current.attempt === attempt;

  async function loadFirstTake(current) {
    if (current.firstURL || current.loadingFirst || !window.PinVoiceAlbum?.readFirstTake ||
      typeof URL.createObjectURL !== "function") return;
    current.loadingFirst = true;
    try {
      const take = await window.PinVoiceAlbum.readFirstTake(current.card);
      if (panel !== current || !take || take.id === current.takeId) return;
      const date = new Date(take.recordedAt);
      current.firstURL = URL.createObjectURL(take.recording);
      current.firstDate.dateTime = date.toISOString();
      current.firstDate.textContent = date.toLocaleDateString();
      current.firstAudio.src = current.firstURL;
      current.firstTake.hidden = false;
    } catch { /* The passage can still be recorded when its saved takes are unavailable. */ }
    finally { current.loadingFirst = false; }
  }

  function stopTracks(stream) {
    for (const track of stream?.getTracks() || []) track.stop();
  }

  function clearAudio(current) {
    if (!current.audio.paused) current.audio.pause();
    if (current.audioURL) URL.revokeObjectURL(current.audioURL);
    current.audioURL = "";
    current.recording = null;
    current.takeId = "";
    current.transcript = "";
    current.savedTranscript = undefined;
    current.saveStatus.textContent = "";
    current.audio.removeAttribute("src");
    current.audio.hidden = true;
    current.currentTake.hidden = true;
    updateSave(current);
  }

  function updateSave(current) {
    const available = current.recording && current.phase === "idle" && current.card.id &&
      typeof window.PinVoiceAlbum?.saveTake === "function";
    const saved = current.savedTranscript !== undefined;
    const complete = saved && current.savedTranscript === current.transcript;
    current.saveArea.hidden = !available;
    current.save.hidden = !available;
    current.save.setAttribute("aria-disabled", String(Boolean(current.saving || complete)));
    current.save.textContent = current.saving ? "Saving take…" : complete ? "Take saved" : saved ? "Save transcript" : "Save my take";
    current.albumLink.hidden = !saved;
    if (saved) current.albumLink.href = "#voice-album?take=" + encodeURIComponent(current.takeId);
  }

  async function saveRecording(current) {
    if (current.saveArea.hidden || current.saving || current.savedTranscript === current.transcript) return;
    const transcript = current.transcript;
    current.saving = true;
    current.saveStatus.textContent = "";
    updateSave(current);
    try {
      await window.PinVoiceAlbum.saveTake({
        id: current.takeId,
        recording: current.recording,
        transcript,
        prompt: current.card,
        recordedAt: current.recordedAt,
      });
      if (panel !== current) return;
      current.savedTranscript = transcript;
      current.saveStatus.textContent = "Saved to My recordings on this device.";
    } catch {
      if (panel !== current) return;
      current.saveStatus.textContent = "Couldn’t save this take. Your recording is still here. Try saving again.";
    } finally {
      current.saving = false;
      if (panel === current) updateSave(current);
    }
  }

  function stopAttempt(attempt) {
    clearTimeout(attempt.limitTimer);
    clearTimeout(attempt.finishTimer);
    attempt.controller.abort();
    try {
      if (attempt.recorder?.state === "recording") attempt.recorder.stop();
    } catch { /* Still release the microphone below. */ }
    stopTracks(attempt.stream);
  }

  async function transcribe(current, attempt) {
    setPhase(current, "transcribing");
    setStatus(current, "Preparing your transcript…");
    try {
      const text = await window.PinMandarinASR.transcribe(current.recording, {
        signal: attempt.controller.signal,
        onStatus: (message) => { if (isActive(current, attempt)) setStatus(current, message); },
      });
      if (!isActive(current, attempt)) return;
      const transcript = text.replace(/\[unk\]/gi, "").trim().slice(0, maxTranscriptLength);
      if (normalized(transcript).length) {
        current.transcript = transcript;
        compare(current, transcript);
        setStatus(current, "Your transcript is ready.");
      } else {
        setStatus(current, "The transcript is empty. Play your recording or try again.");
      }
    } catch (error) {
      if (!isActive(current, attempt)) return;
      const quiet = error?.name === "QuietRecordingError";
      setStatus(current, quiet ? "The recording was too quiet for a transcript. Move closer to your microphone and try again." :
        "The transcript couldn’t load. Try again or make a new recording.");
      current.attempt = null;
      setPhase(current, "idle");
      if (!quiet) {
        current.control.classList.replace("button-primary", "button-secondary");
        current.retry.hidden = false;
      }
      return;
    }
    current.attempt = null;
    setPhase(current, "idle");
    current.root.dispatchEvent(new CustomEvent("pin:transcript", {
      bubbles: true, detail: { cardId: current.cardId, text: current.transcript },
    }));
  }

  function finish(current, attempt) {
    if (!isActive(current, attempt) || current.phase !== "finishing") return;
    clearTimeout(attempt.finishTimer);
    stopTracks(attempt.stream);
    if (!attempt.chunks.length || attempt.bytes > maxRecordingBytes) {
      current.attempt = null;
      setPhase(current, "idle");
      setStatus(current, attempt.message || "No audio was saved. Try recording again.");
      return;
    }
    current.recording = new Blob(attempt.chunks, { type: attempt.recorder.mimeType || attempt.chunks[0].type });
    current.recordedAt = Date.now();
    current.takeId = window.crypto?.randomUUID?.() || current.recordedAt + "-" + Math.random().toString(36).slice(2);
    if (typeof URL.createObjectURL === "function") {
      current.audioURL = URL.createObjectURL(current.recording);
      current.audio.src = current.audioURL;
      current.audio.hidden = false;
      current.currentTake.hidden = false;
    }
    void transcribe(current, attempt);
  }

  function stop(current) {
    const attempt = current.attempt;
    if (!attempt) return;
    if (current.phase === "requesting") {
      current.attempt = null;
      stopAttempt(attempt);
      setPhase(current, "idle");
      setStatus(current, "Microphone request canceled.");
      return;
    }
    if (current.phase !== "recording") return;
    clearTimeout(attempt.limitTimer);
    setPhase(current, "finishing");
    setStatus(current, "");
    attempt.finishTimer = setTimeout(() => finish(current, attempt), 3000);
    try {
      if (attempt.recorder?.state === "recording") attempt.recorder.stop();
      // A stopped recorder still delivers its last chunk before its stop event.
    } catch {
      attempt.message = "The recording ended unexpectedly. Try recording again.";
    }
  }

  async function start(current) {
    if (!current.canRecord || current.phase !== "idle" || current.saving) return;
    const attempt = { chunks: [], bytes: 0, controller: new AbortController() };
    current.attempt = attempt;
    setPhase(current, "requesting");
    setStatus(current, "Allow microphone access to record.");
    try {
      window.speechSynthesis?.cancel();
      if (!current.firstAudio.paused) current.firstAudio.pause();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: { ideal: 1 } } });
      if (!isActive(current, attempt)) {
        stopTracks(stream);
        return;
      }
      attempt.stream = stream;

      const replacingSaved = current.savedTranscript !== undefined;
      clearAudio(current);
      if (replacingSaved) void loadFirstTake(current);
      current.result.hidden = true;
      const recorder = new window.MediaRecorder(stream);
      attempt.recorder = recorder;
      recorder.ondataavailable = (event) => {
        if (!isActive(current, attempt) || current.phase === "transcribing" || !event.data?.size) return;
        attempt.bytes += event.data.size;
        if (attempt.bytes <= maxRecordingBytes) attempt.chunks.push(event.data);
        else {
          attempt.message = "The recording was too large. Try a shorter recording.";
          stop(current);
        }
      };
      recorder.onstop = () => {
        if (!isActive(current, attempt)) return;
        if (current.phase === "recording") {
          clearTimeout(attempt.limitTimer);
          setPhase(current, "finishing");
        }
        finish(current, attempt);
      };
      recorder.onerror = () => {
        if (!isActive(current, attempt)) return;
        attempt.message = "The microphone recording stopped. Try recording again.";
        stop(current);
      };
      recorder.start(500);
      setPhase(current, "recording");
      setStatus(current, "Recording now. Read aloud.");
      attempt.limitTimer = setTimeout(() => stop(current), maxRecordingMs);
    } catch (error) {
      if (!isActive(current, attempt)) return;
      current.attempt = null;
      stopAttempt(attempt);
      setPhase(current, "idle");
      setStatus(current, error?.name === "NotAllowedError" ?
        "Microphone access was blocked. Allow access in the browser to record." :
        "The microphone couldn’t start. Check your input device and try again.");
    }
  }

  function dispose() {
    const current = panel;
    if (!current) return;
    panel = undefined;
    if (current.attempt) stopAttempt(current.attempt);
    clearAudio(current);
    if (!current.firstAudio.paused) current.firstAudio.pause();
    current.firstAudio.removeAttribute("src");
    if (current.firstURL) URL.revokeObjectURL(current.firstURL);
    current.root.remove();
  }

  function mount(host, card) {
    if (!host || !card?.text) return;
    if (panel?.cardId === card.id && panel.text === card.text) {
      if (panel.root.parentNode !== host) host.replaceChildren(panel.root);
      return;
    }
    dispose();
    const root = document.createElement("section");
    root.className = "panel paragraph-speech";
    root.setAttribute("aria-label", "Speaking practice");
    root.innerHTML = [
      '<p class="paragraph-speech-note" data-speech="disclosure"></p>',
      '<div class="paragraph-speech-controls">',
      '<button type="button" class="button button-primary" data-speech="retry" hidden>Try again</button>',
      '<button type="button" class="button button-primary" data-recorder-control></button></div>',
      '<p class="paragraph-speech-status" data-speech="status" role="status" aria-atomic="true"></p>',
      '<div class="paragraph-speech-takes"><div class="paragraph-speech-take" data-speech="firstTake" hidden>',
      '<h3>First saved reading</h3><time data-speech="firstDate"></time>',
      '<audio class="paragraph-speech-audio" data-speech="firstAudio" controls preload="none" aria-label="First saved reading"></audio></div>',
      '<div class="paragraph-speech-take" data-speech="currentTake" hidden><h3>This reading</h3>',
      '<audio class="paragraph-speech-audio" data-speech="audio" controls hidden aria-label="This reading"></audio></div></div>',
      '<div class="voice-save-area" data-speech="saveArea" hidden>',
      '<button type="button" class="button button-secondary" data-speech="save" hidden>Save my take</button>',
      '<a class="text-link" href="#voice-album" data-speech="albumLink" hidden>Open My recordings</a>',
      '<p class="voice-save-status" data-speech="saveStatus" role="status"></p></div>',
      '<div class="paragraph-speech-comparison" data-speech="result" tabindex="-1" hidden>',
      '<p data-speech="summary" role="status" aria-atomic="true"></p>',
      '<div><h4>Automatic transcript</h4><p class="paragraph-speech-line" data-speech="heard" lang="zh-Hans"></p></div>',
      '<div><h4>' + (card.kind === "quiz" ? "One model reply" : card.kind === "scene" ? "Model line" : "Passage") +
      '</h4><p class="paragraph-speech-line" data-speech="target" lang="zh-Hans"></p></div></div>',
    ].join("");
    const current = {
      cardId: card.id,
      card,
      text: card.text,
      transcript: "",
      root,
      control: root.querySelector("[data-recorder-control]"),
      reference: card.tokens?.length ? card.tokens : words(card.text),
      canRecord: typeof window.MediaRecorder === "function" && typeof navigator.mediaDevices?.getUserMedia === "function",
    };
    for (const element of root.querySelectorAll("[data-speech]")) current[element.dataset.speech] = element;
    const direction = card.kind === "quiz" ? "Say your reply, then play it back." :
      "Read the " + (card.kind === "scene" ? "line" : "passage") + " aloud, then stop to see the transcript.";
    current.disclosure.textContent = current.canRecord ? direction +
      " The transcript can miss or substitute words. Use playback to listen to your tones. Your recording stays on this device." :
      "This browser can’t record audio.";
    current.control.addEventListener("click", () => {
      if (current.phase === "idle") void start(current);
      else stop(current);
    });
    current.retry.addEventListener("click", () => {
      if (!current.recording || current.phase !== "idle" || current.saving) return;
      const attempt = { controller: new AbortController() };
      current.attempt = attempt;
      current.control.focus({ preventScroll: true });
      void transcribe(current, attempt);
    });
    current.save.addEventListener("click", () => void saveRecording(current));
    root.addEventListener("play", (event) => {
      const playing = event.target;
      if (playing === current.firstAudio && (current.phase === "requesting" || current.phase === "recording")) {
        playing.pause();
        return;
      }
      const other = playing === current.firstAudio ? current.audio : current.firstAudio;
      if (!other.paused) other.pause();
    }, true);
    panel = current;
    setPhase(current, "idle");
    host.replaceChildren(root);
    void loadFirstTake(current);
  }

  window.PinParagraphSpeech = { mount, dispose };
  window.addEventListener("pagehide", dispose);
})();
