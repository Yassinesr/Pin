(() => {
  "use strict";

  const storageKey = "pin.readingCheck.v1";
  const interval = 7 * 24 * 60 * 60 * 1000;
  // Each entry asks about the opening and a detail from the selected middle line.
  const prompts = {
    "subway-delay": ["What has happened to the train?", ["It has stopped moving.", "It left before they got on.", "It is skipping their stop."],
      ["The announcement gave no wait time.", "Another passenger was running late too.", "Their destination is two stops away."]],
    "food-delivery": ["How are they getting their meal?", ["They ordered takeout.", "They are cooking it themselves.", "They are eating at the restaurant."],
      ["The restaurant said it was busy.", "They added an order of rice.", "They checked the delivery address again."]],
    "little-restaurant": ["What did they do for lunch?", ["They ate at a small restaurant.", "They heated up a packed lunch.", "They skipped lunch to work."],
      ["The owner made room for them.", "The noodles were better than expected.", "They had to wait for a seat."]],
    "market-trip": ["What did they go out to do?", ["Buy food.", "Return some groceries.", "Pick up a friend."],
      ["They picked up extra vegetables because they looked fresh.", "Eggs cost more than they did yesterday.", "The vendor gave them two scallions."]],
    "rainy-doorway": ["What did they notice before going outside?", ["It was raining.", "The street was closed.", "Their ride was waiting."],
      ["They couldn’t find their usual umbrella.", "The weather had looked fine that morning.", "Several other people were waiting at the door too."]],
    "moving-day": ["Why are they dealing with their belongings?", ["They’re moving house.", "They are looking for lost keys.", "They are opening a package."],
      ["They need to split up the heavy books.", "They are packing frequently used things last.", "They have more things than they expected."]],
    "phone-app": ["What is going wrong on their phone?", ["An app won’t stay open.", "The phone won’t turn on.", "They can’t find their charger."],
      ["They tried restarting the app twice.", "Their other apps work.", "Other people online seem to have the same problem."]],
    "after-work-plans": ["What are they planning to change?", ["When they meet for dinner.", "What dish they are going to order.", "Who they are inviting to dinner."],
      ["They still have some work to finish.", "An unexpected issue came up at work.", "Traffic is heavy, so they need more travel time."]],
    "cafe-break": ["Where did they stop for a break?", ["At a café.", "At a park.", "At a bus station."],
      ["They can see outside from their window seat.", "They ordered a hot coffee.", "They zoned out while listening to music."]],
    "finding-the-way": ["What are they having trouble doing?", ["Finding the right way near the station.", "Buying a ticket at the station.", "Understanding a train delay."],
      ["The destination looked close on the map.", "The street signs are hard to see.", "They can see a little supermarket across the street."]],
    "making-appointment": ["What is the caller trying to arrange?", ["An appointment.", "A ride home.", "A dinner reservation."],
      ["They’ve been feeling unwell for a few days.", "This will be their first visit.", "They live close by."]],
    "meeting-shift": ["What changed about the meeting?", ["Its time.", "Its list of attendees.", "Its topic."],
      ["They need to go through the materials before lunch.", "They had no other plans at the new time.", "They’ll forward the news to coworkers who are still out."]],
    "used-table": ["What did they find online?", ["A table they might buy.", "A set of chairs they might sell.", "A moving van they might hire."],
      ["They wonder what it looks like in person.", "They want to know whether it comes apart.", "The seller lives nearby."]],
    "missing-keys": ["What was missing as they were getting ready to leave?", ["Their keys.", "Their wallet.", "Their phone."],
      ["The keys weren’t on the table or in the bag.", "They set the keys down while their hands were full.", "They found only their earbuds in the usual spot."]],
    "having-friends-over": ["What are they getting ready for?", ["Dinner with someone at home.", "A trip to the grocery store.", "Lunch at a café."],
      ["They have fruit for after dinner.", "They plan to make a few dishes from home cooking.", "They’re thinking of making soup."]],
    "wrong-delivery": ["What was wrong with the delivery?", ["They got the wrong item.", "The item never arrived.", "They were charged twice."],
      ["They double-checked their order.", "They took a photo of the wrong item.", "The name and address on the package were right."]],
    "call-cutting-out": ["What changed on the call?", ["They’re having trouble hearing the other person.", "The other person switched languages.", "The other person left a voicemail."],
      ["Their own signal might be weak.", "They heard only the first half of what was said.", "Moving to another spot didn’t help."]],
    "noisy-neighbor": ["What does the neighbor bring up?", ["Noise from the other apartment.", "An overdue bill.", "A package left outside."],
      ["Someone at home is already asleep.", "They need to get up early the next morning.", "The walls are thin."]],
    "primer-phone-plan": ["What are the speakers doing at the start?", ["Greeting each other.", "Paying for a drink.", "Asking for a train ticket."],
      ["One asks if the other person is at home.", "One says they want to ask something.", "One asks if the other person is free tonight."]],
    "primer-meeting": ["What are they trying to find out?", ["Where the other person is or whether they arrived.", "What the other person would like to drink.", "How much the train costs."],
      ["One says they haven’t arrived yet.", "One says they’re already on the way.", "One says they’re almost there."]],
    "primer-drinks": ["What are they talking about at the start?", ["What to drink.", "Where to sit.", "When to go home."],
      ["One asks for a glass of water.", "One wants a coffee.", "One asks for tea instead of alcohol."]],
    "primer-chat": ["What are they doing at the start?", ["Getting the other person’s attention.", "Ordering lunch at a counter.", "Asking where the station is."],
      ["One has something to tell the other person.", "One has only a quick question.", "One wants to hear what the other person thinks."]],
    "primer-get-together": ["Who has arrived at the start?", ["The speaker and another man.", "Only the person receiving the message.", "Nobody has arrived yet."],
      ["He brought another person with him.", "They mention someone who arrived with him.", "They mention someone who has already gone upstairs."]],
  };
  // Some middle lines express close ideas. Use separate distractors to give
  // each of those questions one answer, even when only the gist is remembered.
  const middleDistractors = {
    "after-work-plans": ["They need to pick up a package before dinner.", "The restaurant is closed tonight."],
    "primer-meeting": ["One says they have already arrived.", "One says they are staying home today."],
    "primer-chat": ["One says they’ve forgotten their phone.", "One suggests meeting at the station."],
    "primer-get-together": ["They say someone left without telling them.", "They ask the listener to bring some food."],
  };
  const sceneIds = new Set(Object.keys(prompts));
  const escape = (value) => String(value).replace(/[&<>"']/g, (character) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  let memory;
  let host;

  function read() {
    let data = memory;
    try { data = JSON.parse(localStorage.getItem(storageKey)) || memory; } catch { /* Use this tab’s check. */ }
    if (!data || !Array.isArray(data.seen)) return { completedAt: null, seen: [], active: null };
    const active = data.active;
    return { completedAt: Number.isSafeInteger(data.completedAt) ? data.completedAt : null,
      seen: data.seen.filter((id) => typeof id === "string"),
      active: active && typeof active.id === "string" && Array.isArray(active.answers) ? active : null };
  }

  function save(state) {
    memory = state;
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Keep this check open in the current tab. */ }
  }

  function questionsFor(card) {
    const entry = prompts[card?.sceneId];
    if (!entry || card.middle < 0 || card.middle >= entry[2].length) return [];
    const offset = Array.from(card.id).reduce((sum, char) => sum + char.codePointAt(0), 0);
    const distractors = middleDistractors[card.sceneId];
    const middleOptions = distractors ? [entry[2][card.middle], ...distractors] : entry[2];
    const middleAnswer = distractors ? 0 : card.middle;
    return [[entry[0], entry[1], 0], ["Which detail do they mention?", middleOptions, middleAnswer]].map(([prompt, choices, answer], index) => {
      const shift = (offset + index) % choices.length;
      return { prompt, choices: [...choices.slice(shift), ...choices.slice(0, shift)],
        answer: (answer + choices.length - shift) % choices.length };
    });
  }

  function resultActive(state, now) {
    return Boolean(state.active?.answers.length && state.completedAt !== null && state.completedAt + interval > now);
  }

  function status(now = Date.now(), state = read()) {
    if (state.active && !state.active.answers.length && window.PinParagraphEngine?.checkPassageById(state.active.id)) return "active";
    if (state.completedAt !== null && state.completedAt + interval > now) return "waiting";
    return window.PinParagraphEngine?.nextCheckPassage(state.seen, sceneIds) ? "ready" : "learning";
  }

  function render(focus = false) {
    const state = read();
    const now = Date.now();
    const mode = status(now, state);
    const completed = resultActive(state, now);
    const card = completed || mode === "active"
      ? window.PinParagraphEngine?.checkPassageById(state.active.id, !completed) : null;
    let content;
    if (card) {
      const questions = questionsFor(card);
      const score = questions.filter(({ answer }, index) => state.active.answers[index] === answer).length;
      const questionsHtml = questions.map(({ prompt, choices, answer }, index) => {
        const selected = state.active.answers[index];
        return '<fieldset><legend>' + escape(prompt) + '</legend><div class="reading-check-options">' +
          choices.map((choice, choiceIndex) => '<label class="reading-check-choice"><input type="radio" name="question-' + index +
            '" value="' + choiceIndex + '"' + (completed ? ' disabled' : ' required') + (selected === choiceIndex ? ' checked' : '') +
            '><span>' + escape(choice) + '</span></label>').join("") + '</div>' + (completed ?
          '<p class="reading-check-feedback">' + (selected === answer ? 'Correct. ' : 'The answer is ') + escape(choices[answer]) + '</p>' : '') + '</fieldset>';
      }).join("");
      content = '<h2 tabindex="-1" data-check-focus>' + (completed ? score + ' of ' + questions.length + ' correct' : 'Read the passage') +
        '</h2><p lang="zh-Hans" class="reading-check-passage">' + escape(card.text) + '</p><form>' + questionsHtml +
        (completed ? '' : '<button class="button button-primary" type="submit">Check answers</button>') + '</form>' +
        (completed ? '<p>A new check can open in a week.</p><a class="button button-secondary" href="#read">Back to Read</a>' : '');
    } else if (mode === "ready") {
      content = '<h2 tabindex="-1" data-check-focus>A fresh passage is ready</h2><p>Read a short passage made entirely from words you’ve checked, then answer two questions.</p>' +
        '<button class="button button-primary" data-check-start>Start reading check</button>';
    } else if (mode === "waiting") {
      const date = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(state.completedAt + interval);
      content = '<h2 tabindex="-1" data-check-focus>You’ve finished this week’s check</h2><p>Your next check can open on ' + escape(date) + '.</p>';
    } else {
      content = '<h2 tabindex="-1" data-check-focus>Keep building your reading vocabulary</h2><p>A check opens when there’s a fresh passage made entirely from words you’ve checked.</p>' +
        '<a class="button button-primary" href="#lesson">Learn new words</a>';
    }
    host.innerHTML = '<section class="panel reading-check-card">' + content + '</section>';
    if (focus) host.querySelector("[data-check-focus]")?.focus();
  }

  function begin(event) {
    if (!event.target.closest("[data-check-start]")) return;
    const state = read();
    if (status(Date.now(), state) !== "ready") return render(true);
    const card = window.PinParagraphEngine.nextCheckPassage(state.seen, sceneIds);
    if (!card) return render(true);
    state.seen.push(card.id);
    state.active = { id: card.id, answers: [] };
    save(state);
    render(true);
  }

  function check(event) {
    if (event.target.tagName !== "FORM") return;
    event.preventDefault();
    const state = read();
    const card = window.PinParagraphEngine?.checkPassageById(state.active?.id);
    if (!card || state.active.answers.length) return render(true);
    const form = new FormData(event.target);
    const questions = questionsFor(card);
    const answers = questions.map(({ choices }, index) => {
      const value = form.get("question-" + index);
      return value !== null && /^\d+$/.test(value) && Number(value) < choices.length ? Number(value) : null;
    });
    if (answers.some((value) => value === null) || !answers.length) return;
    state.active.answers = answers;
    state.completedAt = Date.now();
    save(state);
    render(true);
  }

  function show(element) {
    hide();
    host = element;
    host.addEventListener("click", begin);
    host.addEventListener("submit", check);
    render();
  }

  function hide() {
    host?.removeEventListener("click", begin);
    host?.removeEventListener("submit", check);
    host = null;
  }

  window.PinReadingCheck = { show, hide, status, questionsFor };
})();
