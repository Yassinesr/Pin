(() => {
  "use strict";

  const people = {
    doorBlue: { picture: "friend-door-blue.webp", label: "Blue jacket by the entrance" },
    windowBlue: { picture: "friend-window-blue.webp", label: "Blue jacket by the window" },
    doorOrange: { picture: "friend-door-orange.webp", label: "Orange jacket by the entrance" },
  };
  const friendClues = {
    door: { answer: "doorBlue", text: "我在门口。", meaning: "I’m by the entrance.", focus: "门口", pinyin: "ménkǒu", gloss: "entrance" },
    window: { answer: "windowBlue", text: "我在窗边。", meaning: "I’m by the window.", focus: "窗边", pinyin: "chuāngbiān", gloss: "by the window" },
    windowAgain: { answer: "windowBlue", text: "往窗边看，我在这儿。", meaning: "Look toward the window. I’m here.", focus: "窗边", pinyin: "chuāngbiān", gloss: "by the window" },
    doorAgain: { answer: "doorBlue", text: "我就在门口。", meaning: "I’m right by the entrance.", focus: "门口", pinyin: "ménkǒu", gloss: "entrance" },
    blue: { answer: "doorBlue", text: "我在门口，穿蓝衣服。", meaning: "I’m by the entrance, wearing blue.", focus: "蓝", pinyin: "lán", gloss: "blue" },
    orange: { answer: "doorOrange", text: "我在门口，穿橙色外套。", meaning: "I’m by the entrance, wearing an orange jacket.", focus: "橙色", pinyin: "chéngsè", gloss: "orange" },
  };
  const drinks = {
    tea: { chinese: "茶", english: "tea" },
    coffee: { chinese: "咖啡", english: "coffee" },
  };
  const friends = {
    title: "Find your friend",
    story: "A friend sent you a voice message. Listen and pick the person who fits the clue.",
    done: "You found everyone.",
    known: ["门口", "窗边", "蓝", "穿", "外套", "衣服"],
  };
  const cafe = {
    title: "Take the café order",
    story: "Listen to the customer and change what’s on the counter to match their order.",
    done: "Order ready.",
    known: ["一杯", "第二", "再", "冰", "热", "咖啡", "茶"],
  };
  let session;

  function icon(name) {
    return '<svg class="icon" aria-hidden="true"><use href="#icon-' + name + '"/></svg>';
  }

  function shuffle(items) {
    const result = [...items];
    for (let last = result.length - 1; last > 0; last -= 1) {
      const pick = Math.floor(Math.random() * (last + 1));
      [result[last], result[pick]] = [result[pick], result[last]];
    }
    return result;
  }

  function cafeClues(drink, advanced, reverse = false) {
    const name = drinks[drink];
    const first = {
      text: "来一杯" + (reverse ? "冰" : "热") + name.chinese + "。",
      meaning: "I’d like one " + (reverse ? "iced " : "hot ") + name.english + ".",
      focus: reverse ? "冰" : "热", pinyin: reverse ? "bīng" : "rè", gloss: reverse ? "iced" : "hot",
      choices: [["hot", "Add a hot cup"], ["iced", "Add an iced cup"]],
      answer: reverse ? "iced" : "hot",
    };
    const another = {
      text: "再来一杯。", meaning: "One more, please.",
      focus: "再", pinyin: "zài", gloss: "again",
      choices: [["more", "Add one cup"], ["two-more", "Add two cups"], ["keep", "Keep one cup"]],
      answer: "more",
    };
    const ice = {
      text: advanced ? "第二杯要冰的。" : "这杯要冰的。",
      meaning: advanced ? "I’d like the second one iced." : "I’d like this one iced.",
      focus: "冰", pinyin: "bīng", gloss: "iced",
      choices: advanced ? [["ice-first", "Ice the first cup"], ["ice-last", "Ice the second cup"], ["keep", "Keep both hot"]] :
        [["ice-last", "Make it iced"], ["keep", "Keep it hot"]],
      answer: "ice-last",
    };
    const heat = {
      text: "这杯要热的。", meaning: "I’d like this one hot.",
      focus: "热", pinyin: "rè", gloss: "hot",
      choices: [["hot-last", "Make it hot"], ["keep", "Keep it iced"]],
      answer: "hot-last",
    };
    return advanced ? [first, another, ice] : [first, reverse ? heat : ice, another];
  }

  function personButtons(peopleKeys, selected, correct, locked = false) {
    return '<div class="scene-people">' + peopleKeys.map((key) => {
      const person = people[key];
      const state = key === selected ? correct ? "correct" : "retry" : "";
      return '<button type="button" class="scene-person" data-scene-choice="' + key + '"' +
        (state ? ' data-result="' + state + '"' : "") + (locked ? " disabled" : "") + '><img src="art/' + person.picture +
        '" alt="" width="384" height="480"><span>' + person.label + "</span></button>";
    }).join("") + "</div>";
  }

  function counterMarkup(cups, drink) {
    const name = drinks[drink].english;
    const line = cups.length ? cups.map((temperature, index) =>
      '<li class="scene-cup-slot"><span class="scene-cup" aria-hidden="true" data-temperature="' + temperature + '"></span>' +
      "<span>" + (index + 1) + ". " + (temperature === "hot" ? "Hot" : "Iced") + " " + name + "</span></li>").join("") : "";
    return '<div class="scene-counter"><h3>On the counter</h3>' +
      (line ? '<ul aria-label="Current order">' + line + '</ul>' : '<p>No cups yet</p>') + "</div>";
  }

  function clueMarkup(clue, mode) {
    const line = clue.text.replace(clue.focus, '<button type="button" class="scene-word" data-scene-action="word" ' +
      'aria-controls="scene-word-help" aria-expanded="false">' + clue.focus + '</button>');
    return '<div class="scene-voice"><button type="button" class="button button-primary" data-scene-action="listen">' +
      icon("volume") + " " + (mode === "friend" ? "Play voice message" : "Play order") + '</button>' +
      '<details class="scene-help"><summary>Show clue</summary>' +
      '<p class="scene-hanzi" lang="zh-Hans">' + line + '</p><p>' + clue.meaning + '</p>' +
      '<p id="scene-word-help" class="scene-gloss" hidden><span lang="zh-Hans">' + clue.focus + '</span> <span lang="zh-Latn-pinyin">' +
      clue.pinyin + '</span> <span>' + clue.gloss + "</span></p></details>" +
      '<p class="scene-audio-status" data-audio-status role="status"></p></div>';
  }

  function choiceButtons(choices, selected, correct, locked = false) {
    return '<div class="scene-choices">' + choices.map(([key, label]) =>
      '<button type="button" class="button button-secondary" data-scene-choice="' + key + '"' +
      (key === selected ? ' data-result="' + (correct ? "correct" : "retry") + '"' : "") +
      (locked ? " disabled" : "") + ">" + label + "</button>"
    ).join("") + "</div>";
  }

  function footerMarkup(primary, secondary) {
    return '<div class="scene-footer">' + primary + (secondary || "") + "</div>";
  }

  function readRound(round, focusSelector) {
    const clue = round.clues[round.index];
    const finished = round.index === round.clues.length;
    const { mode, cups, drink } = round;
    const isFriend = mode === "friend";
    const activity = isFriend ? friends : cafe;
    const problem = isFriend ? "Who sent the message?" : "What goes on the counter?";
    const feedback = round.message || "";
    let board;
    if (finished) {
      board = '<div class="scene-finish"><h2 tabindex="-1" data-scene-heading>' + activity.done + '</h2>' +
        '<p>' + (isFriend ? "Your turn to send a clue." : "Take the customer’s side and ask for a change.") + "</p>" +
        (isFriend ? "" : counterMarkup(cups, drink)) + "</div>" +
        footerMarkup('<button type="button" class="button button-primary" data-scene-action="switch">Switch sides</button>',
          '<button type="button" class="button button-secondary" data-scene-action="restart">Play again</button>');
    } else {
      board = '<div class="scene-round-head"><h2 tabindex="-1" data-scene-heading>' + problem + '</h2><p>' +
        (isFriend ? "Message " : "Order step ") + (round.index + 1) + " of " + round.clues.length + "</p></div>" +
        '<div class="scene-stage">' + clueMarkup(clue, mode) +
        (isFriend ? personButtons(round.people, round.selected, round.correct, round.correct) :
          '<div class="scene-barista">' + counterMarkup(cups, drink) +
          choiceButtons(clue.choices, round.selected, round.correct, round.correct) + "</div>") + "</div>" +
        '<p class="scene-feedback" id="scene-feedback" data-result="' + (round.correct ? "correct" : feedback ? "retry" : "") +
        '" role="status" aria-live="polite">' + feedback + "</p>" +
        (round.correct ? footerMarkup('<button type="button" class="button button-primary" data-scene-action="next" aria-describedby="scene-feedback">' +
          (round.index + 1 < round.clues.length ? "Next clue" : "Finish round") + "</button>") : "");
    }
    round.host.innerHTML = '<section class="panel scene-game" aria-label="' + activity.title + '">' +
      (!finished && round.index === 0 && !round.selected ? '<p class="scene-intro">' + activity.story + "</p>" : "") +
      board + "</section>";
    if (focusSelector) round.host.querySelector(focusSelector)?.focus({ preventScroll: true });
  }

  function switchChoices(round) {
    if (round.mode === "cafe") {
      const variants = cafeClues(round.drink, true);
      return [
        { ...variants[1], answer: "more", label: "Ask for one more" },
        { ...variants[2], answer: "ice-last", label: "Ask for the second cup iced" },
      ];
    }
    const blue = round.people.includes("doorOrange") ? friendClues.blue : friendClues.door;
    const clues = [blue, friendClues.window, friendClues.orange];
    return clues.filter((clue) => round.people.includes(clue.answer));
  }

  function speakRound(round, focusSelector) {
    const isFriend = round.mode === "friend";
    const choices = switchChoices(round);
    const clue = choices.find((option) => option.answer === round.selected);
    const activity = isFriend ? friends : cafe;
    round.host.innerHTML = '<section class="panel scene-game scene-speaking" aria-label="' + activity.title + '">' +
      '<div class="scene-round-head"><h2 tabindex="-1" data-scene-heading>' +
      (isFriend ? "Send a voice clue" : "Order as the customer") + "</h2></div>" +
      '<p class="scene-intro">' + (isFriend ? "Pick where you’re waiting." : "Pick what you’d like the barista to do.") + "</p>" +
      (isFriend ? personButtons(round.people, round.selected, Boolean(clue)) :
        choiceButtons(choices.map(({ answer, label }) => [answer, label]), round.selected, Boolean(clue))) +
      (clue ? '<div class="scene-model"><h3>Your line</h3><p class="scene-hanzi" lang="zh-Hans">' + clue.text +
        '</p><p>' + clue.meaning + '</p><button type="button" class="button button-secondary" data-scene-action="model">' +
        icon("volume") + ' Hear the model</button><p class="scene-audio-status" data-audio-status role="status"></p></div>' +
        '<div data-scene-recorder></div><button type="button" class="button button-primary" data-scene-action="send">' +
        (isFriend ? "Send this clue" : "Send this order") + '</button><div class="scene-reply" data-scene-reply hidden>' +
        '<p data-scene-reply-label role="status"></p><div data-scene-order></div></div>' : "") +
      footerMarkup('<button type="button" class="button button-secondary" data-scene-action="restart">New listening round</button>') +
      "</section>";
    if (clue) {
      window.PinParagraphSpeech?.mount(round.host.querySelector("[data-scene-recorder]"), {
        id: "scene-" + round.mode + "-" + round.drink + "-" + clue.answer + "-" + clue.text,
        title: activity.title,
        text: clue.text,
        kind: "scene",
      });
    }
    if (focusSelector) round.host.querySelector(focusSelector)?.focus({ preventScroll: true });
  }

  function setOrder(cups, answer) {
    if (answer === "hot" || answer === "iced") cups.push(answer);
    else if (answer === "more") cups.push(cups.at(-1) || "hot");
    else if (cups.length && answer === "ice-last") cups[cups.length - 1] = "iced";
    else if (cups.length && answer === "hot-last") cups[cups.length - 1] = "hot";
  }

  function handleChoice(round, answer) {
    if (round.speaking) {
      if (round.selected === answer) return;
      round.selected = answer;
      speakRound(round, "[data-scene-action='model']");
      return;
    }
    if (round.correct) return;
    const clue = round.clues[round.index];
    if (!clue) return;
    round.selected = answer;
    round.correct = clue.answer === answer;
    if (round.correct && round.mode === "cafe") setOrder(round.cups, answer);
    const onCourse = round.mode === "friend" ? "You found them." : "That matches the order.";
    const tryAgain = round.mode === "friend" ? "Try again. Listen for " : "Try again. The order says ";
    round.message = round.correct ? onCourse : tryAgain + "“" + clue.focus + "” (" + clue.gloss + ").";
    if (!round.correct) {
      const previous = round.host.querySelector('[data-scene-choice][data-result="retry"]');
      previous?.removeAttribute("data-result");
      round.host.querySelector('[data-scene-choice="' + answer + '"]').dataset.result = "retry";
      const feedback = round.host.querySelector(".scene-feedback");
      feedback.dataset.result = "retry";
      feedback.textContent = round.message;
      return;
    }
    readRound(round, "[data-scene-action='next']");
  }

  async function playLine(round, control, text) {
    if (!text) return;
    const status = round.host.querySelector("[data-audio-status]");
    status.textContent = "";
    round.playedAudio = true;
    const played = await window.PinStudy?.speak(text, control);
    if (session !== round || !status.isConnected || played) return;
    const help = round.host.querySelector(".scene-help");
    if (help) help.open = true;
    status.textContent = help ? "Audio is unavailable. You can read the clue below." :
      "Mandarin audio is unavailable on this device.";
  }

  function sendReply(round) {
    const reaction = round.host.querySelector("[data-scene-reply]");
    reaction.hidden = false;
    const label = reaction.querySelector("[data-scene-reply-label]");
    if (round.mode === "friend") {
      const hanzi = document.createElement("span");
      hanzi.lang = "zh-Hans";
      hanzi.textContent = "找到你啦！";
      label.replaceChildren("Your friend found you. ", hanzi);
    } else {
      const cups = round.selected === "ice-last" ? ["hot", "hot"] : ["hot"];
      setOrder(cups, round.selected);
      reaction.querySelector("[data-scene-order]").innerHTML = counterMarkup(cups, round.drink);
      label.textContent = "The barista updated your order.";
    }
  }

  function handleAction(event) {
    const round = session;
    const control = event.target.closest?.("[data-scene-action], [data-scene-choice]");
    if (!round || !control || !round.host.contains(control)) return;
    if (control.dataset.sceneChoice) {
      handleChoice(round, control.dataset.sceneChoice);
      return;
    }
    const clue = round.clues[round.index];
    switch (control.dataset.sceneAction) {
      case "listen":
        void playLine(round, control, clue?.text);
        break;
      case "word": {
        const gloss = round.host.querySelector("#scene-word-help");
        gloss.hidden = !gloss.hidden;
        control.setAttribute("aria-expanded", String(!gloss.hidden));
        if (!gloss.hidden) void playLine(round, control, clue?.focus);
        break;
      }
      case "model":
        void playLine(round, control, switchChoices(round).find(({ answer }) => answer === round.selected)?.text);
        break;
      case "next":
        round.index += 1;
        round.selected = "";
        round.correct = false;
        round.message = "";
        readRound(round, "[data-scene-heading]");
        break;
      case "switch":
        round.speaking = true;
        speakRound(round, "[data-scene-heading]");
        break;
      case "send":
        sendReply(round);
        break;
      case "restart":
        show(round.host, round.mode, true);
        break;
    }
  }

  function hide() {
    if (!session) return;
    session.host.removeEventListener("click", handleAction);
    if (session.speaking) window.PinParagraphSpeech?.dispose();
    if (session.playedAudio) window.speechSynthesis?.cancel();
    session = undefined;
  }

  function show(host, mode, focus = false) {
    if (!host || !["friend", "cafe"].includes(mode)) return;
    const prior = session?.mode === mode ? session : null;
    hide();
    const activity = mode === "friend" ? friends : cafe;
    const known = new Set(window.PinWordBank?.getWords().map(({ word }) => word) || []);
    const advanced = activity.known.filter((word) => known.has(word)).length >= 2;
    const peopleKeys = advanced ? ["doorBlue", "windowBlue", "doorOrange"] : ["doorBlue", "windowBlue"];
    const recap = Math.random() < .5 ? friendClues.doorAgain : friendClues.windowAgain;
    const deck = advanced ? [friendClues.blue, friendClues.window, friendClues.orange] :
      [friendClues.door, friendClues.window, recap];
    const friendDeck = shuffle(deck);
    if (prior?.clues[0] === friendDeck[0]) friendDeck.push(friendDeck.shift());
    const drink = advanced ? prior?.drink === "coffee" ? "tea" : "coffee" : "tea";
    const reverse = !advanced && Boolean(prior && !prior.reverse);
    const clues = mode === "friend" ? friendDeck : cafeClues(drink, advanced, reverse);
    session = { host, mode, people: shuffle(peopleKeys), drink, clues, reverse, index: 0, cups: [], selected: "", correct: false };
    host.addEventListener("click", handleAction);
    readRound(session, focus ? "[data-scene-heading]" : "");
  }

  window.PinSceneGames = { show, hide };
})();
