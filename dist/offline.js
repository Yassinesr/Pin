(() => {
  "use strict";

  const serviceWorker = navigator.serviceWorker;
  const base = document.currentScript?.src || location.href;
  const registration = serviceWorker?.register(new URL("service-worker.js", base), { updateViaCache: "none" })
    .then(() => serviceWorker.ready)
    .catch(() => null);
  const controls = new Map();
  const busy = new Set();
  let installed = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  let prompt;
  let host;
  let packs = {};
  let loaded = false;

  function announce(message) {
    if (host) host.querySelector("[data-offline-message]").textContent = message;
  }

  function updateInstall() {
    if (!host) return;
    host.querySelector("[data-offline-install]").hidden = installed || !prompt;
    host.querySelector("[data-offline-install-help]").textContent = installed ? "Pín is installed." : prompt ?
      "Install Pín, then open it while online to download the files below." :
      "Choose Install app in your browser menu or Add to Home Screen in Safari’s Share menu. Open the installed app while online to download files.";
  }

  function updatePacks() {
    for (const [name, card] of controls) {
      const state = packs[name];
      const downloading = busy.has(name) || state?.downloading;
      card.querySelector("[data-offline-download]").disabled = !loaded || downloading;
      card.querySelector("[data-offline-remove]").hidden = !state?.ready;
      card.querySelector("[data-offline-remove]").disabled = downloading;
      card.querySelector("[data-offline-download]").textContent = state?.ready ? "Refresh download" : "Download";
      const status = card.querySelector("[data-offline-status]");
      status.textContent = downloading ? "Preparing download…" : state?.ready ? "Ready offline" : loaded ? "Available to download" :
        "Checking offline storage…";
      card.querySelector("progress").hidden = !downloading;
    }
  }

  async function request(type, pack, onProgress) {
    const worker = (await registration)?.active;
    if (!worker) throw new Error("Open Pín on an HTTPS address or localhost to download it for offline use.");
    const channel = new MessageChannel();
    return new Promise((resolve, reject) => {
      let timer;
      function finish(callback, value) {
        clearTimeout(timer);
        channel.port1.close();
        callback(value);
      }
      function watch() {
        clearTimeout(timer);
        timer = setTimeout(() => finish(reject, new Error("The download took too long to respond. Try again.")), 180000);
      }
      channel.port1.onmessage = ({ data }) => {
        if (data.type === "progress") {
          watch();
          onProgress?.(data);
        } else if (data.type === "status") {
          finish(resolve, data.packs);
        } else if (data.type === "error") {
          finish(reject, new Error(data.message));
        }
      };
      channel.port1.onmessageerror = () => finish(reject, new Error("The browser couldn’t read offline storage. Try again."));
      watch();
      try {
        worker.postMessage({ type, pack }, [channel.port2]);
      } catch (error) {
        finish(reject, error);
      }
    });
  }

  async function changePack(name, type) {
    if (busy.has(name)) return;
    busy.add(name);
    updatePacks();
    announce("");
    const card = controls.get(name);
    const meter = card.querySelector("progress");
    meter.removeAttribute("value");
    try {
      const result = await request(type, name, ({ completed, total }) => {
        meter.max = total;
        meter.value = completed;
        card.querySelector("[data-offline-status]").textContent = completed + " of " + total + " files";
      });
      packs[name] = result[name];
      const title = card.querySelector("h2").textContent;
      announce(type === "download" ? title + " are ready offline." : "Download removed.");
    } catch (error) {
      announce(error.message);
      try { packs = await request("status"); } catch { /* Keep the last confirmed state. */ }
    } finally {
      busy.delete(name);
      updatePacks();
    }
  }

  async function refresh() {
    try {
      packs = await request("status");
      loaded = true;
      updatePacks();
      // Rejoin a download that is still running after a reload.
      for (const [name, state] of Object.entries(packs)) {
        if (state.downloading && !busy.has(name)) void changePack(name, "download");
      }
    } catch (error) {
      announce(error.message);
      for (const card of controls.values()) card.querySelector("[data-offline-status]").textContent = "Unavailable";
    }
  }

  function downloadCard(name, title, description) {
    return '<section class="panel offline-card" data-offline-pack="' + name + '" aria-labelledby="offline-' + name + '">' +
      '<h2 id="offline-' + name + '">' + title + '</h2><p>' + description + '</p>' +
      '<p class="offline-pack-status" data-offline-status></p>' +
      '<progress aria-label="Download progress for ' + title + '" hidden></progress>' +
      '<div class="offline-actions"><button class="button button-primary" type="button" data-offline-download>Download</button>' +
      '<button class="button button-secondary" type="button" data-offline-remove hidden>Remove download</button></div></section>';
  }

  function show(container) {
    if (host !== container) {
      host = container;
      host.innerHTML = '<div class="offline-layout"><section class="panel offline-card" aria-labelledby="offline-install-title">' +
        '<h2 id="offline-install-title">Install Pín</h2><p data-offline-install-help></p>' +
        '<button class="button button-primary" type="button" data-offline-install hidden>Install</button></section>' +
        downloadCard("practice", "Lessons and reading", "About 20 MB. Includes reviews, pasted-text reading, the dictionary, and character writing.") +
        downloadCard("speech", "Transcription files", "About 47 MB. Download the Mandarin model to compare recordings offline. Audio playback for lessons depends on the Mandarin voice installed on this device.") +
        '<p class="offline-message" role="status" data-offline-message></p></div>';
      for (const card of host.querySelectorAll("[data-offline-pack]")) {
        const name = card.dataset.offlinePack;
        controls.set(name, card);
        card.querySelector("[data-offline-download]").addEventListener("click", () => void changePack(name, "download"));
        card.querySelector("[data-offline-remove]").addEventListener("click", () => void changePack(name, "remove"));
      }
      host.querySelector("[data-offline-install]").addEventListener("click", async () => {
        if (!prompt) return;
        try {
          await prompt.prompt();
          await prompt.userChoice;
        } catch {
          announce("Use your browser menu to install Pín.");
        } finally {
          prompt = null;
          updateInstall();
        }
      });
    }
    updateInstall();
    updatePacks();
    void refresh();
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event;
    updateInstall();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    prompt = null;
    updateInstall();
  });
  window.PinOffline = { show };
})();
