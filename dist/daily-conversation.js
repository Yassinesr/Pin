(() => {
  "use strict";

  const storageKey = "pin.dailyConversation.v1";
  const panels = new WeakMap();
  let progress;

  const scenes = [
    {
      title: "At a café",
      speaker: "Server",
      cue: "Order a hot tea.",
      line: ["您好，想喝点儿什么？", "Nín hǎo, xiǎng hē diǎnr shénme?", "Hi, what would you like to drink?"],
      reply: ["一杯热茶，谢谢。", "Yì bēi rè chá, xièxie.", "A cup of hot tea, please."],
    },
    {
      title: "Meeting a friend",
      speaker: "Friend",
      cue: "Tell your friend you’ll be there in five minutes.",
      line: ["你到哪儿了？", "Nǐ dào nǎr le?", "Where are you now?"],
      reply: ["我五分钟就到。", "Wǒ wǔ fēnzhōng jiù dào.", "I’ll be there in five minutes."],
    },
    {
      title: "At the checkout",
      speaker: "Cashier",
      cue: "Say you don’t need a bag.",
      line: ["要袋子吗？", "Yào dàizi ma?", "Do you need a bag?"],
      reply: ["不用了，谢谢。", "Bú yòng le, xièxie.", "No, thanks."],
    },
    {
      title: "Finding the subway",
      speaker: "Passerby",
      cue: "Ask where the subway station is.",
      line: ["你好，需要帮忙吗？", "Nǐ hǎo, xūyào bāngmáng ma?", "Hi, do you need a hand?"],
      reply: ["请问，地铁站在哪儿？", "Qǐngwèn, dìtiězhàn zài nǎr?", "Excuse me, where’s the subway station?"],
    },
    {
      title: "Making weekend plans",
      speaker: "Friend",
      cue: "Say you’re free on Sunday.",
      line: ["周末有空吗？", "Zhōumò yǒu kòng ma?", "Are you free this weekend?"],
      reply: ["我星期天有空。", "Wǒ xīngqītiān yǒu kòng.", "I’m free on Sunday."],
    },
    {
      title: "Getting a delivery",
      speaker: "Courier",
      cue: "Ask them to leave it by the door.",
      line: ["东西放哪儿？", "Dōngxi fàng nǎr?", "Where should I leave this?"],
      reply: ["放门口就行，谢谢。", "Fàng ménkǒu jiù xíng, xièxie.", "By the door is fine, thanks."],
    },
    {
      title: "Buying apples",
      speaker: "Vendor",
      cue: "Ask for two apples.",
      line: ["你要几个？", "Nǐ yào jǐ ge?", "How many would you like?"],
      reply: ["来两个吧。", "Lái liǎng ge ba.", "Two, please."],
    },
  ];

  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escape = (text) => text.replace(/[&<>"']/g, (character) => entities[character]);

  function localDay() {
    const now = new Date();
    // Count calendar days in the learner’s timezone, including days with a clock change.
    return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;
  }

  function saveProgress() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch { /* Keep progress in this tab when storage is unavailable. */ }
  }

  function loadProgress(day) {
    if (progress) return progress;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (Number.isSafeInteger(saved?.startedOn)) {
        progress = saved;
        return progress;
      }
    } catch { /* Start fresh when saved progress cannot be read. */ }
    progress = { startedOn: day };
    saveProgress();
    return progress;
  }

  function speechLine([hanzi, pinyin, meaning], speaker, audioLabel) {
    return '<div class="conversation-line"><p class="conversation-speaker">' + escape(speaker) + '</p>' +
      '<p class="conversation-hanzi" lang="zh-Hans">' + escape(hanzi) + '</p>' +
      '<p class="conversation-pinyin" lang="zh-Latn-pinyin">' + escape(pinyin) + '</p>' +
      '<p class="conversation-meaning">' + escape(meaning) + '</p></div>' +
      '<button type="button" class="button button-secondary conversation-listen" data-speak="' + escape(hanzi) +
      '" aria-label="' + escape(audioLabel) + '">' +
      '<svg class="icon" aria-hidden="true"><use href="#icon-volume"/></svg>Listen</button>';
  }

  function render(host) {
    if (!host) return;
    const day = localDay();
    const state = loadProgress(day);
    const existing = panels.get(host);
    host.hidden = false;
    if (existing?.day === day && existing.section.parentNode === host) return;

    const elapsed = day - state.startedOn;
    const scene = scenes[((elapsed % scenes.length) + scenes.length) % scenes.length];
    host.innerHTML = '<section class="daily-conversation" aria-labelledby="daily-conversation-title">' +
      '<header class="conversation-heading"><div><h2 id="daily-conversation-title">Today’s conversation</h2>' +
      '<p class="conversation-scene">' + escape(scene.title) + '</p></div>' +
      '<svg class="icon conversation-heading-icon" aria-hidden="true"><use href="#icon-chat"/></svg></header>' +
      '<div class="conversation-model">' + speechLine(scene.line, scene.speaker, "Listen to the opening line") + '</div>' +
      '<div class="conversation-practice"><div class="conversation-prompt-row"><div>' +
      '<p class="conversation-speaker">Your turn</p><p class="conversation-cue">' + escape(scene.cue) + ' Say it aloud.</p></div>' +
      '<button type="button" class="button button-secondary conversation-reveal" data-conversation-reveal ' +
      'aria-expanded="false" aria-controls="daily-conversation-reply">Show a reply</button></div>' +
      '<div class="conversation-reply" id="daily-conversation-reply" data-conversation-reply hidden></div></div>' +
      '<p class="audio-message" data-audio-status role="status"></p></section>';

    const section = host.firstElementChild;
    panels.set(host, { day, section });
    const reveal = section.querySelector("[data-conversation-reveal]");
    const reply = section.querySelector("[data-conversation-reply]");

    function setReply(visible) {
      if (visible && !reply.firstChild) reply.innerHTML = speechLine(scene.reply, "Suggested reply", "Listen to the suggested reply");
      reply.hidden = !visible;
      reveal.setAttribute("aria-expanded", String(visible));
      reveal.textContent = visible ? "Hide reply" : "Show a reply";
    }

    setReply(state.revealedOn === day);
    reveal.addEventListener("click", () => {
      if (localDay() !== day) {
        render(host);
        return;
      }
      const visible = reply.hidden;
      state.revealedOn = visible ? day : null;
      saveProgress();
      setReply(visible);
    });
  }

  window.PinDailyConversation = { render };
})();
