(() => {
  'use strict';

  const STORAGE_KEY = 'pin.study.v1';
  const DAILY_GOAL = 5;
  const MODES = ['learn', 'review', 'tones'];
  const CHALLENGE_MODES = ['meaning', 'character', 'example', 'reading'];
  const tones = [
    { mark: 'ˉ', name: 'High and level', path: 'M3 4H53' },
    { mark: 'ˊ', name: 'Rising', path: 'M3 15C20 16 38 12 53 4' },
    { mark: 'ˇ', name: 'Low or dipping', path: 'M3 11C11 14 16 22 25 21S41 12 53 6' },
    { mark: 'ˋ', name: 'Falling', path: 'M3 4C19 5 38 14 53 22' }
  ];
  const toneWords = [
    ['妈', 'mā', 'mom', 'ma1'], ['麻', 'má', 'hemp', 'ma2'], ['马', 'mǎ', 'horse', 'ma3'], ['骂', 'mà', 'to scold', 'ma4'],
    ['八', 'bā', 'eight', 'ba1'], ['拔', 'bá', 'to pull out', 'ba2'], ['把', 'bǎ', 'to hold', 'ba3'], ['爸', 'bà', 'dad', 'ba4']
  ];
  const entries = window.CURRICULUM ?? [];
  const byRank = new Map(entries.map(entry => [entry.rank, entry]));
  let canSave = true;
  let currentMode = null;
  let toneAudioRound = null;
  let toneAudioMissing = false;
  let toneRequest = 0;
  let tonePlayer;
  let speechRequest = 0;
  const state = load();

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (saved?.entries && saved.days && saved.sessions) {
        if (!saved.learned || typeof saved.learned !== 'object') {
          // Saves from before new characters were tracked: today's new characters
          // are the ones from the current lesson that were already rated today.
          const today = localDay();
          const lesson = saved.sessions.learn?.ranks ?? [];
          saved.learned = { [today]: (saved.days[today] ?? []).filter(rank => lesson.includes(rank)) };
        }
        if (!Array.isArray(saved.active)) saved.active = [];
        return saved;
      }
    } catch {
      canSave = false;
    }
    return { entries: {}, days: {}, learned: {}, active: [], sessions: {}, lastMode: null };
  }

  function persist(progressChanged = false, reviewSaved = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      canSave = reviewSaved;
    } catch {
      canSave = false;
    }
    if (progressChanged) window.dispatchEvent(new CustomEvent('pin:progress'));
  }

  function localDay(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function pendingLearn(rank) {
    const session = state.sessions.learn;
    return session && !session.complete && session.ranks.includes(rank) && !session.resolved.includes(rank);
  }

  function dueEntries() {
    return window.PinReviewSchedule.getDue().filter(({ kind }) => kind === "character").map(({ rank }) => byRank.get(rank));
  }

  function seenRanks() {
    return new Set([
      ...Object.keys(state.entries).map(Number),
      ...window.PinReviewSchedule.list("character").map(({ id }) => Number(id)),
    ]);
  }

  function studiedOn(key) {
    return Boolean(state.days[key]?.length || state.active.includes(key));
  }

  // Count a day of study for the streak when the learner practices outside character cards.
  function markActive() {
    const today = localDay();
    if (state.active.includes(today)) return;
    state.active.push(today);
    persist(true);
  }

  function getStats() {
    const day = new Date();
    // Reviews keep the streak going, but only new characters count toward the daily lesson goal.
    const practicedToday = state.learned[localDay(day)]?.length ?? 0;
    if (!studiedOn(localDay(day))) day.setDate(day.getDate() - 1);
    let streak = 0;
    while (studiedOn(localDay(day))) {
      streak += 1;
      day.setDate(day.getDate() - 1);
    }
    const seen = seenRanks();
    return {
      seen: seen.size,
      due: dueEntries().length,
      streak,
      nextRank: entries.find(({ rank }) => rank <= characterLimit() && !seen.has(rank))?.rank ?? null,
      goal: DAILY_GOAL,
      practicedToday
    };
  }

  function characterLimit() {
    return window.PinApp?.characterLimit() ?? window.CORPUS?.coreCount ?? entries.length;
  }

  function getEntryState(rank) {
    const record = window.PinReviewSchedule.get("character", rank);
    if (!record) return state.entries[rank] ? 'learning' : 'new';
    if (record.dueAt && record.dueAt <= Date.now() && !pendingLearn(rank)) return 'due';
    return record.stage < 0 ? 'learning' : 'reviewed';
  }

  function shuffle(values) {
    for (let index = values.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [values[index], values[other]] = [values[other], values[index]];
    }
    return values;
  }

  function newSession(mode, singleReviewRank, replayMiss) {
    if (mode === 'tones') {
      const rounds = shuffle(toneWords.map((_, index) => index));
      return { rounds, index: 0, answer: null, correct: 0, complete: false };
    }
    const seen = mode === 'learn' ? seenRanks() : null;
    const ranks = seen ? entries.filter(({ rank }) => rank <= characterLimit() && !seen.has(rank)).slice(0, 5).map(({ rank }) => rank)
      : replayMiss ? [singleReviewRank] : dueEntries().filter(({ rank }) => !singleReviewRank || rank === singleReviewRank).slice(0, 20).map(({ rank }) => rank);
    return {
      ranks,
      queue: [...ranks],
      phase: mode === 'learn' ? 'intro' : 'recall',
      index: 0,
      again: {},
      resolved: [],
      remembered: 0,
      singleReviewRank,
      revealed: false,
      complete: false
    };
  }

  function introduce(rank) {
    if (!state.entries[rank]) {
      state.entries[rank] = true;
      persist(true);
    }
  }

  function start(mode = 'learn', params = new URLSearchParams()) {
    if (!MODES.includes(mode)) return;
    toneRequest += 1;
    tonePlayer?.pause();
    toneAudioRound = null;
    toneAudioMissing = false;
    currentMode = mode;
    state.lastMode = mode;
    const existing = state.sessions[mode];
    const singleReviewRank = mode === 'review' ? Number(params.get('rank')) || null : null;
    const replayMiss = singleReviewRank && params.has('again') && window.PinReviewSchedule.get("character", singleReviewRank)?.stage === -1;
    if (!existing || existing.complete || existing.ranks?.length === 0 ||
        (mode === 'review' && (existing.singleReviewRank ?? null) !== singleReviewRank)) {
      state.sessions[mode] = newSession(mode, singleReviewRank, replayMiss);
    } else if (mode === 'review' && !singleReviewRank) {
      // A review left unfinished on an earlier visit also picks up cards that became due since.
      const room = Math.max(0, 20 - existing.ranks.length);
      const fresh = dueEntries().map(({ rank }) => rank).filter(rank => !existing.ranks.includes(rank)).slice(0, room);
      existing.ranks.push(...fresh);
      existing.queue.push(...fresh);
    }
    const session = state.sessions[mode];
    if (mode === 'learn' && !session.challenge) {
      const introducing = session.phase === 'intro';
      session.challenge = {
        seed: Math.floor(Math.random() * 2 ** 32),
        introIndex: introducing ? session.index : session.ranks.length,
        choice: null,
        run: 0,
        best: 0
      };
      if (introducing) session.index = 0;
    }
    persist();
    render();
  }

  function resume() {
    const mode = [state.lastMode, ...MODES].find(value => value && active(value));
    start(mode ?? 'learn');
  }

  function active(mode) {
    const session = state.sessions[mode];
    return Boolean(session && !session.complete && (session.ranks?.length || session.rounds?.length));
  }

  function isActive(mode) {
    return mode ? active(mode) : MODES.some(active);
  }

  function rate(session, rank, remembered) {
    const day = localDay();
    state.days[day] ??= [];
    if (!state.days[day].includes(rank)) state.days[day].push(rank);
    if (session === state.sessions.learn) {
      state.learned[day] ??= [];
      if (!state.learned[day].includes(rank)) state.learned[day].push(rank);
    }

    const review = window.PinReviewSchedule.grade("character", rank, remembered, {
      source: "study", evidence: session.challenge ? "checked" : "self"
    });
    state.entries[rank] = true;
    if (remembered) {
      session.remembered += 1;
      session.resolved.push(rank);
    } else {
      session.again[rank] = (session.again[rank] ?? 0) + 1;
      if (!session.singleReviewRank && session.again[rank] < 3) {
        session.queue.push(rank);
      } else {
        session.resolved.push(rank);
      }
    }

    const challenge = session.challenge;
    if (challenge) {
      challenge.run = remembered && challenge.choice !== null && challenge.choice >= 0 ? challenge.run + 1 : 0;
      challenge.best = Math.max(challenge.best, challenge.run);
      challenge.choice = null;
    }
    session.index += 1;
    session.revealed = false;
    session.complete = session.index >= session.queue.length;
    if (challenge && challenge.introIndex < session.ranks.length && session.index >= challenge.introIndex) {
      session.phase = 'intro';
    }
    if (session.singleReviewRank) window.PinApp?.recordReviewResult?.("character", rank, remembered);
    persist(true, review?.saved);
    if (remembered) window.PinApp?.recordStep?.('characters', { rank });
    render(true);
  }

  function escape(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function audioLabel(label, action = 'example', rank) {
    return `<button class="practice-audio" type="button" data-action="${action}"${rank ? ` data-rank="${rank}"` : ''}>
      <svg class="icon" aria-hidden="true"><use href="#icon-volume"/></svg><span>${label}</span>
    </button>`;
  }

  function button(label, action, kind = 'primary') {
    return `<button type="button" class="button button-${kind}" data-action="${action}">${label}</button>`;
  }

  function meter(label, value, max) {
    return `<div class="practice-header">
      <span class="eyebrow practice-kicker">${label}</span><span class="practice-status">${value} of ${max}</span>
      <div class="practice-meter" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}">
        <div class="practice-meter-fill" style="width: ${100 * value / max}%"></div>
      </div>
    </div>`;
  }

  function example(entry) {
    const { example: chinese, examplePinyin, translation } = entry;
    const phrase = chinese.split(entry.char).map(escape).join(`<mark class="practice-example-highlight">${escape(entry.char)}</mark>`);
    return `<div class="practice-example">
      <div class="practice-example-body">
        <div class="practice-example-hanzi" lang="zh-Hans">${phrase}</div>
        <div class="practice-example-pinyin" lang="zh-Latn-pinyin">${escape(examplePinyin)}</div>
        <div class="practice-example-translation">${escape(translation)}</div>
      </div>
      ${audioLabel('Hear example', 'example', entry.rank)}
    </div>`;
  }

  function nextPractice(entry) {
    if (!entry) return '';
    const word = window.PinApp?.wordConnection(entry.char, entry.rank) || '';
    const writing = window.PinApp?.writingConnection(entry.rank) || '';
    return word || writing ? `<div class="practice-related flow-bridge">${word}${writing}</div>` : '';
  }

  function startsChallenge(session, nextIntro) {
    return nextIntro >= session.ranks.length || nextIntro % 2 === 1;
  }

  function challengeQuestion(session, entry) {
    if (!session.challenge || session.phase !== 'recall' || session.revealed) return null;
    return window.PinCharacterChallenges?.question(entry, {
      seed: (session.challenge.seed + session.index) >>> 0,
      preferred: CHALLENGE_MODES[session.index % CHALLENGE_MODES.length],
      candidates: session.ranks.slice(0, session.challenge.introIndex).map(rank => byRank.get(rank))
    });
  }

  function challengeView(session, entry, question) {
    const { choice, run } = session.challenge;
    const answered = choice !== null;
    const correct = answered && choice === question.answerIndex;
    const combo = correct ? run + 1 : answered ? 0 : run;
    const message = correct ? (session.again[entry.rank] ? 'You got it this time!' : 'Correct!') :
      choice === -1 ? 'Here’s the answer.' : 'Good try. You’ll see this one again.';
    const feedbackClass = correct ? 'is-correct' : 'is-incorrect';
    const continueLabel = session.index + 1 === session.queue.length ? 'See results' : 'Continue';
    return `${meter('Characters finished', session.resolved.length, session.ranks.length)}
      <article class="chapter-challenge practice-card panel" data-challenge-mode="${escape(question.mode)}">
        <div class="challenge-header">
          <h2 class="challenge-title"${answered ? '' : ' tabindex="-1" data-focus'}>${escape(question.prompt)}</h2>
          ${combo > 1 ? `<p class="challenge-stats">${combo} in a row</p>` : ''}
        </div>
        <div class="challenge-cue" lang="${escape(question.cueLang)}">${escape(question.cue)}</div>
        ${question.cueHint ? `<p class="challenge-cue-hint" lang="${escape(question.cueHintLang)}">${escape(question.cueHint)}</p>` : ''}
        <div class="challenge-options" role="group" aria-label="Choose an answer">
          ${question.options.map((option, index) => {
            const isAnswer = answered && index === question.answerIndex;
            const isMiss = answered && !correct && index === choice;
            return `<button type="button" class="challenge-choice${isAnswer ? ' is-correct' : ''}${isMiss ? ' is-incorrect' : ''}"
              data-action="challenge-choice" data-choice="${index}"${answered ? ' disabled' : ''}>
              <span lang="${escape(option.lang)}">${escape(option.label)}</span>
              ${isAnswer ? '<span class="challenge-choice-result">Correct answer</span>' : isMiss ? '<span class="challenge-choice-result">Your answer</span>' : ''}
            </button>`;
          }).join('')}
        </div>
        ${answered ? `<div class="challenge-feedback ${feedbackClass}" tabindex="-1" data-focus>
          <strong>${message}</strong>
          <p><span lang="zh-Hans">${escape(entry.char)}</span> <span lang="zh-Latn-pinyin">${escape(entry.pinyin)}</span> · ${escape(entry.gloss)}</p>
        </div>` : ''}
        <div class="practice-actions">
          ${correct ? button(continueLabel, 'remembered') + button('I guessed', 'again', 'secondary') :
            answered ? button('Keep going', 'again') : button('I’m not sure', 'reveal', 'secondary')}
        </div>
      </article>`;
  }

  function characterView(session) {
    const isIntro = session.phase === 'intro';
    const answerVisible = isIntro || session.revealed;
    const introIndex = session.challenge?.introIndex ?? session.index;
    const rank = isIntro ? session.ranks[introIndex] : session.queue[session.index];
    const entry = byRank.get(rank);
    const question = challengeQuestion(session, entry);
    if (question) return challengeView(session, entry, question);
    const word = window.PinWordBank?.characterWord(entry);
    const contextualWord = word && word.word !== entry.char;
    const related = answerVisible ? nextPractice(entry) : '';
    const hasUsage = answerVisible && (entry.note || contextualWord || related);
    const action = isIntro
      ? button(startsChallenge(session, introIndex + 1) ? 'Try a challenge' : 'Next character', 'advance')
      : answerVisible
        ? button('Try again', 'again', 'secondary') + button('Remembered', 'remembered')
        : button('Show answer', 'reveal');
    if (isIntro) introduce(rank);

    return `${meter(isIntro ? 'Meet the character' : 'Cards checked', isIntro ? introIndex + 1 : session.resolved.length, session.ranks.length)}
      <article class="practice-card practice-character${isIntro ? ' chapter-intro' : ''}${answerVisible ? '' : ' practice-recall'}">
        <div class="practice-character-identity">
          <div class="practice-hanzi" lang="zh-Hans" tabindex="-1" data-focus>${escape(entry.char)}</div>
          ${answerVisible ? `<div class="practice-character-answer">
            <p class="practice-rank">Frequency rank ${rank}</p>
            <p class="practice-pinyin" lang="zh-Latn-pinyin">${escape(entry.pinyin)}</p>
            <p class="practice-gloss">${escape(entry.gloss)}</p>
          </div>` : '<p class="practice-prompt">Say its sound and meaning. Then check.</p>'}
        </div>
        ${answerVisible ? example(entry) : ''}
        <p class="practice-status" id="practice-audio-status" data-audio-status aria-live="polite"></p>
        <div class="practice-controls">
          ${!isIntro && answerVisible ? '<p class="practice-prompt">Did you remember it?</p>' : ''}
          <div class="practice-actions">${action}</div>
        </div>
        ${hasUsage ? `<details class="exercise-details practice-details"><summary>Usage notes and practice</summary>
          ${entry.note ? `<p class="practice-note">${escape(entry.note)}</p>` : ''}
          ${contextualWord ? `<p class="practice-note"><strong>Word to learn</strong> <span lang="zh-Hans">${escape(word.word)}</span> <span lang="zh-Latn-pinyin">${escape(word.pinyin)}</span> · ${escape(word.gloss)}</p>` : ''}
          ${related}
        </details>` : ''}
      </article>`;
  }

  function tonePrimer(open) {
    return `<details class="tone-primer"${open ? ' open' : ''}>
      <summary>Listen to all four tones</summary>
      <p>Tap the sounds to hear how each pitch changes.</p>
      <ul class="tone-primer-grid">
        ${tones.map(({ name, path }, index) => `<li class="tone-primer-item">
          <svg class="tone-contour" width="56" height="24" viewBox="0 0 56 24" aria-hidden="true" focusable="false">
            <path d="${path}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
          </svg>
          <div><strong>Tone ${index + 1}</strong><small>${name}</small></div>
          <div class="tone-primer-options">
            ${[index, index + tones.length].map(clip => `<button type="button" class="practice-audio" data-action="tone-sample"
              data-clip="${clip}" aria-label="Listen to ${toneWords[clip][1]}, tone ${index + 1}">
              <svg class="icon" aria-hidden="true"><use href="#icon-volume"/></svg><span lang="zh-Latn-pinyin">${toneWords[clip][1]}</span>
            </button>`).join('')}
          </div>
        </li>`).join('')}
      </ul>
      <p class="practice-status" role="status" data-tone-sample-status></p>
      <p class="practice-note">In a phrase, Tone 3 often stays low. When two third tones occur together, the first rises. In <span lang="zh-Hans">你好</span>, written <span lang="zh-Latn-pinyin">nǐ hǎo</span>, you’ll hear <span lang="zh-Latn-pinyin">ní hǎo</span>.</p>
    </details>`;
  }

  function toneView(session, primerOpen) {
    const clip = session.rounds[session.index];
    const tone = clip % tones.length;
    const [chinese, pinyin, gloss] = toneWords[clip];
    const answered = session.answer !== null;
    const correct = answered && session.answer === tone;
    const canAnswer = toneAudioRound === session.index && !toneAudioMissing;
    return `${meter('Question', session.index + 1, session.rounds.length)}
      <article class="practice-card tone-card${canAnswer || answered ? ' can-answer' : ''}">
        <h2 class="practice-title"${answered ? '' : ' tabindex="-1" data-focus'}>Which tone do you hear?</h2>
        ${audioLabel(canAnswer || answered ? 'Listen again' : 'Listen', 'tone-audio')}
        <p class="practice-status" id="practice-audio-status" data-audio-status aria-live="polite">${toneAudioMissing ? 'The recording couldn’t play. Try again or use the pinyin examples below.' : ''}</p>
        <div class="practice-tone-grid" role="group" aria-label="Tone choices"${canAnswer || answered ? '' : ' hidden'}>
          ${tones.map(({ mark, name }, index) => `<button type="button" class="practice-tone-option${answered && index === tone ? ' is-correct' : ''}${answered && !correct && index === session.answer ? ' is-incorrect' : ''}"
              data-action="tone" data-tone="${index}" ${answered || !canAnswer ? 'disabled' : ''}>
              <strong aria-hidden="true">${mark}</strong><span>Tone ${index + 1}</span><small>${name}</small>
            </button>`).join('')}
        </div>
        ${answered ? `<p class="practice-tone-feedback" tabindex="-1" data-focus>${correct ? 'Correct.' : `That was Tone ${tone + 1}, ${tones[tone].name.toLowerCase()}.`} <span lang="zh-Hans">${chinese}</span> <span lang="zh-Latn-pinyin">${pinyin}</span> · ${gloss}</p>
          <div class="practice-actions">${button(session.index + 1 === session.rounds.length ? 'See results' : 'Next tone', 'tone-next')}</div>` : ''}
        ${toneAudioMissing ? `<p class="practice-note" lang="zh-Latn-pinyin">mā · má · mǎ · mà<br>bā · bá · bǎ · bà</p>` : ''}
      </article>
      ${tonePrimer(primerOpen)}`;
  }

  function resultView(session) {
    if (currentMode === 'tones') {
      return `<article class="practice-card practice-results">
        <span class="practice-result-icon" aria-hidden="true">✓</span>
        <h2 class="practice-title" tabindex="-1" data-focus>${session.correct} of ${session.rounds.length} tones correct</h2>
        <div class="practice-actions">${button('Practice again', 'restart')}${button('Back to Study', 'exit', 'secondary')}</div>
      </article>`;
    }
    const missed = session.ranks.length - session.remembered;
    const schedule = missed ? (session.singleReviewRank ? 'Marked for another review.' :
      `Try ${missed === 1 ? 'the missed character' : 'the missed characters'} again in 10 minutes.`) : 'Your next review is scheduled.';
    const latest = byRank.get(session.resolved.filter(rank => window.PinReviewSchedule.get("character", rank)?.stage >= 0).at(-1));
    const lesson = currentMode === 'learn';
    return `<article class="practice-card practice-results${lesson ? ' challenge-summary' : ''}">
      <span class="practice-result-icon" aria-hidden="true">✓</span>
      <h2 class="practice-title" tabindex="-1" data-focus>${currentMode === 'learn' ? 'Lesson complete' : 'Review complete'}</h2>
      <p class="practice-subtitle">${lesson ? 'You got ' : ''}${session.remembered} of ${session.ranks.length} characters ${lesson ? 'right' : 'recalled'}. ${schedule}</p>
      ${lesson && session.challenge?.best > 1 ? `<p class="challenge-stats">Best run: ${session.challenge.best} in a row</p>` : ''}
      ${lesson && latest ? `<section class="challenge-finish-phrase"><h3>Say this phrase</h3>${example(latest)}
        <p class="practice-status" data-audio-status role="status"></p></section>` : ''}
      <div class="practice-actions">${session.singleReviewRank ?
        '<a class="button button-primary" href="#review?next=1">Next review</a><a class="button button-secondary" href="#review">Review list</a>' :
        button('Back to Study', 'exit')}</div>
      ${nextPractice(latest)}
    </article>`;
  }

  function emptyView() {
    const review = currentMode === 'review';
    return `<article class="practice-card practice-results">
      <span class="practice-result-icon" aria-hidden="true">✓</span>
      <h2 class="practice-title" tabindex="-1" data-focus>${review ? 'You’re caught up' : 'You’ve seen every character in the course'}</h2>
      <p class="practice-subtitle">${review ? 'Due characters will appear here as their review dates arrive.' : 'Use spaced review to keep the characters fresh.'}</p>
      <div class="practice-actions">${review ? '<a class="button button-secondary" href="#review">Back to Review</a>' : button('Back to Study', 'exit')}</div>
    </article>`;
  }

  function render(focus = false) {
    const container = document.getElementById('practice-content');
    const session = state.sessions[currentMode];
    if (!container || !session) return;
    let content;
    if (session.complete) content = resultView(session);
    else if (currentMode === 'tones') content = toneView(session, Boolean(container.querySelector('.tone-primer[open]')));
    else if (!session.ranks.length) content = emptyView();
    else content = characterView(session);
    container.innerHTML = `<div class="practice-wrap">${content}${canSave ? '' : '<p class="practice-note" role="status">This browser couldn’t save progress. Keep this tab open to continue your session.</p>'}</div>`;
    container.onclick = handleAction;
    if (focus) container.querySelector('[data-focus]')?.focus({ preventScroll: currentMode !== 'learn' });
  }

  function handleAction(event) {
    const control = event.target.closest('[data-action]');
    if (!control || control.disabled) return;
    const session = state.sessions[currentMode];
    const action = control.dataset.action;
    if (action === 'exit') {
      tonePlayer?.pause();
      window.PinApp?.navigate('today');
      return;
    }
    if (action === 'restart') {
      start(currentMode);
      return;
    }
    if (currentMode === 'tones') {
      handleTone(session, control, action);
      return;
    }
    const rank = session.queue[session.index];
    if (action === 'example') {
      const exampleEntry = byRank.get(Number(control.dataset.rank));
      if (exampleEntry) void speak(exampleEntry.example, control);
    } else if (action === 'advance') {
      session.challenge.introIndex += 1;
      if (startsChallenge(session, session.challenge.introIndex)) session.phase = 'recall';
      persist();
      render(true);
    } else {
      const question = challengeQuestion(session, byRank.get(rank));
      if (question) {
        const choice = session.challenge.choice;
        if (choice === null && (action === 'challenge-choice' || action === 'reveal')) {
          const picked = action === 'reveal' ? -1 : Number(control.dataset.choice);
          if (picked !== -1 && !question.options[picked]) return;
          session.challenge.choice = picked;
          persist();
          render(true);
        } else if (choice !== null && (action === 'again' || (action === 'remembered' && choice === question.answerIndex))) {
          rate(session, rank, action === 'remembered');
        }
      } else if (action === 'reveal') {
        session.revealed = true;
        persist();
        render(true);
      } else if (session.revealed && (action === 'again' || action === 'remembered')) {
        rate(session, rank, action === 'remembered');
      }
    }
  }

  async function playToneClip(clip, control) {
    const request = ++toneRequest;
    let played = false;
    try {
      tonePlayer?.pause();
      tonePlayer = new Audio(`audio/${toneWords[clip][3]}.mp3`);
      await tonePlayer.play();
      played = true;
    } catch {
      played = false;
    }
    if (request !== toneRequest || currentMode !== 'tones' || control.closest('[data-view]')?.hidden) return null;
    return played;
  }

  async function handleTone(session, control, action) {
    const clip = session.rounds[session.index];
    const tone = clip % tones.length;
    if (action === 'tone-audio') {
      const played = await playToneClip(clip, control);
      if (played === null) return;
      toneAudioRound = played ? session.index : null;
      toneAudioMissing = !played;
      render();
      const nextFocus = played && session.answer === null ? '[data-action="tone"]' : '[data-action="tone-audio"]';
      document.querySelector(`#practice-content ${nextFocus}`)?.focus({ preventScroll: true });
    } else if (action === 'tone-sample') {
      const sample = Number(control.dataset.clip);
      const status = control.closest('.tone-primer')?.querySelector('[data-tone-sample-status]');
      if (!toneWords[sample] || !status) return;
      status.textContent = '';
      const played = await playToneClip(sample, control);
      if (played === false && status.isConnected) status.textContent = 'The sample couldn’t play. Try it again.';
    } else if (action === 'tone' && toneAudioRound === session.index && session.answer === null) {
      session.answer = Number(control.dataset.tone);
      if (session.answer === tone) session.correct += 1;
      persist();
      render(true);
    } else if (action === 'tone-next' && session.answer !== null) {
      toneRequest += 1;
      tonePlayer?.pause();
      toneAudioRound = null;
      session.index += 1;
      session.answer = null;
      session.complete = session.index >= session.rounds.length;
      persist();
      render(true);
    }
  }

  function audioStatus(button, message) {
    const status = button?.closest('.practice-card, .character-detail')?.querySelector('[data-audio-status]')
      ?? button?.closest('[data-view]')?.querySelector('[data-audio-status]');
    if (status) status.textContent = message;
    else if (button) button.title = message;
  }

  function findMandarinVoice(synth) {
    const voices = synth.getVoices();
    return voices.find(voice => /^zh[-_]cn$/i.test(voice.lang))
      ?? voices.find(voice => /^(?:cmn|zh[-_]sg|zh[-_]tw|zh[-_]hans)/i.test(voice.lang));
  }

  async function speak(chinese, control) {
    const synth = window.speechSynthesis;
    const missing = 'Enable a Mandarin text-to-speech voice on this device for audio.';
    if (!synth || !window.SpeechSynthesisUtterance) {
      audioStatus(control, missing);
      return false;
    }
    let voice = findMandarinVoice(synth);
    if (!voice && synth.getVoices().length === 0) {
      await new Promise(resolve => {
        const finish = () => {
          clearTimeout(timer);
          synth.removeEventListener('voiceschanged', finish);
          resolve();
        };
        const timer = setTimeout(finish, 500);
        synth.addEventListener('voiceschanged', finish, { once: true });
      });
      voice = findMandarinVoice(synth);
    }
    if (!voice) {
      audioStatus(control, missing);
      return false;
    }

    const utterance = new SpeechSynthesisUtterance(chinese);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.9;
    const request = ++speechRequest;
    synth.cancel();
    audioStatus(control, '');
    return new Promise(resolve => {
      const timeout = setTimeout(() => finish(false), 3500);
      function finish(played) {
        clearTimeout(timeout);
        if (!played && request === speechRequest) audioStatus(control, 'Mandarin audio couldn’t play. Try again or check your device’s speech settings.');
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

  window.PinStudy = { getStats, getEntryState, start, resume, isActive, isPendingLearn: pendingLearn, speak, markActive };
})();
