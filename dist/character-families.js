(() => {
  "use strict";

  const ranks = new Map((window.CURRICULUM || []).map(({ char, rank }) => [char, rank]));
  const singleStrokes = new Set(Array.from("一丨丿丶乀乁乚乙亅乛"));
  const escape = (value) => String(value).replace(/[&<>"']/g, (character) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
  const hosts = new WeakMap();
  let componentData;

  function group(components, knownWords, selected = "") {
    const firstWord = new Map();
    for (const { word } of knownWords) {
      for (const character of word) {
        if (ranks.has(character) && !firstWord.has(character)) firstWord.set(character, word);
      }
    }
    const byPart = new Map();
    for (const [character, word] of firstWord) {
      for (const part of new Set(components[character] || [])) {
        if (singleStrokes.has(part)) continue;
        if (!byPart.has(part)) byPart.set(part, []);
        byPart.get(part).push({ character, word, rank: ranks.get(character) });
      }
    }
    const ordered = [...byPart].filter(([, members]) => members.length >= 2).map(([part, members]) => {
      members.sort((a, b) => a.rank - b.rank);
      return { part, members, selected: members.some(({ character }) => character === selected) };
    });
    return ordered.sort((a, b) => Number(b.selected) - Number(a.selected) || b.members.length - a.members.length ||
      a.members[0].rank - b.members[0].rank || a.part.localeCompare(b.part, "zh-Hans"));
  }

  function loadComponents() {
    if (!componentData) {
      componentData = fetch("character-data/components.json").then((response) => {
        if (!response.ok) throw new Error("Character component data is unavailable.");
        return response.json();
      }).catch((error) => {
        componentData = undefined;
        throw error;
      });
    }
    return componentData;
  }

  function familyMarkup({ part, members }) {
    return '<li class="character-family"><span class="character-family-part" lang="zh-Hans" aria-label="Shared component ' + escape(part) + '">' +
      escape(part) + '</span><ul class="character-family-members">' + members.slice(0, 6).map(({ character, word, rank }) =>
      '<li><a href="#characters?rank=' + rank + '"><strong lang="zh-Hans">' + escape(character) + '</strong><span lang="zh-Hans">' +
      escape(word) + '</span></a></li>').join("") + '</ul></li>';
  }

  async function render(host, state) {
    const words = window.PinWordBank?.getWords() || [];
    const signature = JSON.stringify([state.selected, words.map(({ word }) => word)]);
    if (signature === state.signature) return;
    state.signature = signature;
    const body = host.querySelector("[data-family-body]");
    if (!words.length) {
      body.innerHTML = '<p>Check some words first. Characters with shared shapes will appear here as you learn them.</p>';
      return;
    }

    body.innerHTML = '<p role="status">Loading character families…</p>';
    let components;
    try {
      components = await loadComponents();
    } catch {
      if (state.signature !== signature) return;
      state.signature = undefined;
      body.innerHTML = '<p role="status">Character families couldn’t load. Reopen this panel to try again.</p>';
      return;
    }
    if (state.signature !== signature) return;
    const families = group(components, words, state.selected).slice(0, 6);
    body.innerHTML = families.length ? '<p>Spot the same component in characters from words you’ve checked.</p><ul class="character-family-list">' +
      families.map(familyMarkup).join("") + '</ul><a class="text-link character-family-credit" href="character-data/credits.txt" target="_blank" rel="noopener">Component data credits</a>' :
      '<p>Character families appear once two characters in your checked words share a component.</p>';
  }

  function show(host, selected) {
    if (!host) return;
    if (!hosts.has(host)) {
      const state = { selected };
      hosts.set(host, state);
      host.addEventListener("toggle", () => { if (host.open && !host.hidden) void render(host, state); });
    }
    const state = hosts.get(host);
    state.selected = selected;
    if (host.open && !host.hidden) void render(host, state);
  }

  window.PinCharacterFamilies = { show, group };
})();
