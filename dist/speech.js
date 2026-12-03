(() => {
  "use strict";

  const missing = "Mandarin audio is unavailable. Turn on a Mandarin text-to-speech voice on this device.";
  let request = 0;

  function findVoice(synth) {
    const voices = synth.getVoices();
    return voices.find((voice) => /^zh[-_]cn$/i.test(voice.lang)) ??
      voices.find((voice) => /^(?:cmn|zh[-_]sg|zh[-_]tw|zh[-_]hans)/i.test(voice.lang));
  }

  function report(control, message) {
    const status = control?.closest("[data-audio-scope], [data-view]")?.querySelector("[data-audio-status]");
    if (status) status.textContent = message;
    else if (control && message) control.title = message;
  }

  async function speak(chinese, control) {
    const synth = window.speechSynthesis;
    if (!synth || !window.SpeechSynthesisUtterance) {
      report(control, missing);
      return false;
    }
    let voice = findVoice(synth);
    if (!voice && synth.getVoices().length === 0) {
      await new Promise((resolve) => {
        const finish = () => {
          clearTimeout(timer);
          synth.removeEventListener("voiceschanged", finish);
          resolve();
        };
        const timer = setTimeout(finish, 500);
        synth.addEventListener("voiceschanged", finish, { once: true });
      });
      voice = findVoice(synth);
    }
    if (!voice) {
      report(control, missing);
      return false;
    }
    const utterance = new SpeechSynthesisUtterance(chinese);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.9;
    const current = ++request;
    synth.cancel();
    report(control, "");
    return new Promise((resolve) => {
      const timeout = setTimeout(() => finish(false), 3500);
      function finish(played) {
        clearTimeout(timeout);
        if (!played && current === request) report(control, "Mandarin audio couldn’t play. Try again or check your device’s speech settings.");
        resolve(played);
      }
      utterance.onstart = () => finish(true);
      utterance.onend = () => finish(true);
      utterance.onerror = () => finish(false);
      try {
        synth.speak(utterance);
      } catch {
        finish(false);
      }
    });
  }

  window.PinSpeech = { speak };
})();
