(() => {
  "use strict";

  const curriculum = window.CURRICULUM || [];
  const byRank = new Map(curriculum.map((entry) => [entry.rank, entry]));
  const byCharacter = new Map(curriculum.map((entry) => [entry.char, entry]));
  const coreCount = window.CORPUS?.coreCount || curriculum.length;
  const modes = ["meaning", "character", "example", "reading"];
  const choiceCount = 3;
  const nearbyRadius = 24;

  // Each blank has a vetted pool of characters that cannot express the example's English meaning.
  const examples = new Map([
    ["的", ["我的书", "一是不了在人有"]],
    ["一", ["一杯水", "的是不了我他"]],
    ["是", ["我是老师。", "的一不在人这门"]],
    ["不", ["不是我。", "一了有他在中"]],
    ["了", ["我到了。", "的是一有你不"]],
    ["在", ["我在家。", "的是不个们一了"]],
    ["人", ["一个人", "的们这在哪上"]],
    ["有", ["我有一本书。", "的不了人在"]],
    ["我", ["我在这儿。", "的一是不了们个中"]],
    ["他", ["他来了。", "的一是不个有我们"]],
    ["这", ["这是我的。", "的一不了在有个那"]],
    ["个", ["一个苹果", "的是不了有我人"]],
    ["们", ["我们", "的一是不了有在"]],
    ["中", ["中间", "的一是不了我你"]],
    ["来", ["来我家。", "的是不了在人"]],
    ["上", ["桌子上", "一下了不是中我你"]],
    ["大", ["很大", "小是在不了有中"]],
    ["和", ["我和你", "不是了中上人"]],
    ["国", ["中国", "的了一不个上人与"]],
    ["地", ["地上", "桌天不在个书门"]],
    ["说", ["说中文", "的不了学前上是"]],
    ["时", ["有时", "的一上这书下去"]],
    ["要", ["我要一杯茶。", "的一了上这人们"]],
    ["出", ["出门", "一是在中大书开关"]],
    ["会", ["我会说中文。", "一的了在上门大"]],
    ["那", ["那是我家。", "了一是中你这出"]],
    ["去", ["去学校", "一的是了前我中"]],
    ["学", ["我在学中文。", "一是不了有前"]],
    ["都", ["我们都去。", "的一是不了人小天"]],
    ["看", ["看书", "一上个大你我是"]],
    ["进", ["请进。", "的不了出去一上你"]],
    ["本", ["两本书", "的不了大是上人"]],
    ["开", ["开门", "一了进出人关上"]],
  ]);

  const commonWords = new Set("a an the to of for and or in on at by as with from is be it used makes something someone".split(" "));
  const meaningAliases = new Map([
    ["mother", "mom"], ["mum", "mom"], ["father", "dad"], ["residence", "home"], ["house", "home"],
    ["big", "large"], ["huge", "large"], ["tiny", "small"], ["little", "small"], ["kid", "child"],
    ["person", "people"], ["human", "people"], ["speak", "say"], ["talk", "say"], ["tell", "say"],
    ["able", "can"], ["could", "can"], ["shut", "close"], ["rapid", "fast"], ["quick", "fast"],
    ["previous", "before"], ["prior", "before"], ["begin", "start"], ["road", "street"],
  ]);

  function labelKey(label) {
    return label.normalize("NFKD").toLowerCase().replace(/\p{M}/gu, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  function meaningKeys(gloss) {
    return labelKey(gloss).split(" ").filter((word) => word && !commonWords.has(word)).map((word) => {
      const singular = word.length > 3 ? word.replace(/s$/, "") : word;
      return meaningAliases.get(singular) || singular;
    });
  }

  function pinyinBase(pinyin) {
    return pinyin.normalize("NFD").toLowerCase().replace(/[\u0300\u0301\u0304\u030c]/g, "").normalize("NFC");
  }

  function readingKeys(entry) {
    const tokens = (entry.note || "").match(/[\p{L}\p{M}]+/gu) || [];
    const examples = tokens.filter((word) => pinyinBase(word) !== word.toLowerCase());
    return [entry.pinyin, ...examples].map(pinyinBase);
  }

  function randomFrom(seed) {
    let state = 2166136261;
    for (const character of seed) state = Math.imul(state ^ character.codePointAt(0), 16777619);
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function shuffle(items, random) {
    const shuffled = [...items];
    for (let index = shuffled.length - 1; index > 0; index--) {
      const swap = Math.floor(random() * (index + 1));
      [shuffled[index], shuffled[swap]] = [shuffled[swap], shuffled[index]];
    }
    return shuffled;
  }

  function questionDetails(entry, mode) {
    if (mode === "example") {
      const [example, distractors] = examples.get(entry.char) || [];
      if (!example || example !== entry.example || !entry.translation || example.split(entry.char).length !== 2) return null;
      return {
        prompt: "Which character goes in the blank?",
        cue: example.replace(entry.char, "＿"),
        cueLang: "zh-Hans",
        cueHint: entry.translation,
        cueHintLang: "en",
        distractors,
      };
    }
    if (mode === "character") {
      return { prompt: "Which character means this?", cue: entry.gloss, cueLang: "en" };
    }
    if (mode === "reading" && entry.pinyin) {
      return {
        prompt: "Which pinyin fits this character?",
        cue: entry.char,
        cueLang: "zh-Hans",
        cueHint: entry.gloss,
        cueHintLang: "en",
      };
    }
    if (mode === "meaning") {
      return { prompt: "What does this character mean?", cue: entry.char, cueLang: "zh-Hans" };
    }
    return null;
  }

  function nearbyEntries(entry) {
    const lastRank = entry.rank <= coreCount ? coreCount : curriculum.length;
    return curriculum.slice(Math.max(0, entry.rank - nearbyRadius - 1), Math.min(lastRank, entry.rank + nearbyRadius));
  }

  function makeChoices(entry, mode, lesson, vetted, random) {
    const field = mode === "meaning" ? "gloss" : mode === "reading" ? "pinyin" : "char";
    const lang = mode === "meaning" ? "en" : mode === "reading" ? "zh-Latn-pinyin" : "zh-Hans";
    const choices = [{ rank: entry.rank, label: entry[field], lang }];
    const chosenRanks = new Set([entry.rank]);
    const usedLabels = new Set([labelKey(entry[field])]);
    const usedMeanings = new Set(mode === "example" || mode === "reading" ? [] : meaningKeys(entry.gloss));
    const usedReadings = new Set(mode === "reading" ? readingKeys(entry) : []);
    const nearby = shuffle(nearbyEntries(entry), random);
    const vettedEntries = vetted ? Array.from(vetted, (character) => byCharacter.get(character)) : [];
    const pool = [...shuffle(lesson, random), ...nearby, ...shuffle(vettedEntries, random)];

    for (const candidate of pool) {
      if (!candidate?.[field] || chosenRanks.has(candidate.rank) || (vetted && !vetted.includes(candidate.char))) continue;
      const key = labelKey(candidate[field]);
      if (usedLabels.has(key)) continue;
      const meanings = mode === "meaning" || mode === "character" ? meaningKeys(candidate.gloss) : [];
      if (meanings.some((meaning) => usedMeanings.has(meaning))) continue;
      const reading = mode === "reading" ? pinyinBase(candidate.pinyin) : "";
      if (usedReadings.has(reading)) continue;

      choices.push({ rank: candidate.rank, label: candidate[field], lang });
      chosenRanks.add(candidate.rank);
      usedLabels.add(key);
      meanings.forEach((meaning) => usedMeanings.add(meaning));
      if (reading) usedReadings.add(reading);
      if (choices.length === choiceCount) return shuffle(choices, random);
    }
    return null;
  }

  function question(entry, { seed = 0, preferred, candidates = [] } = {}) {
    if (!entry?.char || !entry.gloss || !Number.isSafeInteger(entry.rank)) return null;
    const lesson = candidates.map((candidate) => byRank.get(typeof candidate === "number" ? candidate : candidate?.rank));
    const random = randomFrom(`${entry.rank}:${seed}`);
    const order = shuffle(modes.filter((mode) => mode !== preferred), random);
    if (modes.includes(preferred)) order.unshift(preferred);

    for (const mode of order) {
      const details = questionDetails(entry, mode);
      if (!details) continue;
      const { distractors, ...display } = details;
      const options = makeChoices(entry, mode, lesson, distractors, random);
      if (options) return { mode, ...display, options, answerIndex: options.findIndex((option) => option.rank === entry.rank) };
    }
    return null;
  }

  window.PinCharacterChallenges = { question };
})();
