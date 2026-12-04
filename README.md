# Pín

> **Next version:** the product direction is locked in [docs/pin-vision.md](docs/pin-vision.md), and the first build (V0) is specified in [docs/pin-spec.md](docs/pin-spec.md). This README describes the current app in `dist/`.

Pín teaches adult beginners the Mandarin words they need to read short, everyday passages. It's for learners who can already read basic pinyin.

Each day has three steps:

1. **Review.** Words you learned earlier come back when they're due. You see the Chinese word, pick its meaning, and get the answer straight away.
2. **Learn 5 new words.** Each lesson teaches the words that unlock the next passage you can't read yet. You meet each word with its pinyin, meaning, audio and an example sentence, then check yourself.
3. **Read a passage.** A passage opens once you know at least 70% of its words (and at least 18 words in total). Tap unknown words for help, read it aloud, and compare the transcript.

The Read page also lets you paste your own text. Pín estimates your current coverage and builds a lesson from the fewest distinct dictionary words needed to reach 70% of the word occurrences. It counts words using the browser’s Chinese splitter and a local dictionary. Names, mixed-script words and context-dependent meanings may need checking.

Alongside the daily steps, the **Characters** page lists the 2,838 most common characters with meanings and examples. It also has stroke-checked writing practice: trace a character, or write it from its sound and meaning.

## Run locally

Clone the GitHub repository and start a local server:

```sh
git clone https://github.com/Yassinesr/Pin.git pin-mandarin
cd pin-mandarin
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Use `python3` on systems with that command or `py -3` on Windows if `python` is unavailable. Open [Pín on localhost](http://localhost:8000/#today). Stop the server with **Ctrl+C**. Use a different port in both places if port 8000 is already in use.

The app is plain HTML, CSS, and JavaScript. Edit the files in `dist/` directly. For deployment, serve the full `dist/` directory from an HTTPS static host. Serve `.wasm` as `application/wasm`, and keep the relative paths for the JavaScript, WebAssembly and model files.

## Pages

| Page | Address | Purpose |
| --- | --- | --- |
| Today | `#today` | The day's three steps, with one button for the next one, plus progress toward the next passage. |
| New words | `#lesson` | A five-word lesson. It resumes after a reload. |
| Review | `#review` | Up to 20 due words per session. A missed word comes back before the session ends. |
| Read | `#read` | The reading passage, word help, read-aloud recording and transcript. |
| Read your own text | `#paste` | Paste up to 8,000 characters and study the words that will make the greatest difference to its coverage. |
| Reading check | `#reading-check` | An unseen scene made up of familiar words with two comprehension questions, available when a scene qualifies. Follow-up checks are spaced at least a week apart. |
| My recordings | `#voice-album` | Saved read-aloud takes, linked from Read. |
| My words | `#word-bank` | Every word you've started, with its status, next review, and links to write its characters. |
| Characters | `#characters` | One character at a time: meaning, example, your words that use it, and writing practice. Below it is the full list, which you can search or filter to characters in your words or ones you've written. |
| How Pín works | `#methods` | The routine, the research behind it, and data credits. |
| Back up progress | `#backup` | Download or restore progress and recordings. |
| Offline | `#offline` | Install Pín and download its offline assets before disconnecting. |

Addresses from earlier versions (`#learn`, `?view=words`, `#paragraphs`, `#writing` and the removed game and tone pages) redirect to the closest page.

## Tests

Run `node --test` from the repository root.

For a quick look at reading, run this in the browser's developer console in a disposable profile, then reload:

```js
for (const word of PinParagraphEngine.lessonWords(40)) {
  PinReviewSchedule.grade("word", word.word, true, { source: "study", evidence: "checked" });
  PinWordBank.add(word, "study");
}
```

## Browser and data

- Mandarin audio uses a Mandarin text-to-speech voice available to the browser.
- Recording requires microphone permission on localhost or HTTPS. Speech recognition loads about 44 MB of model and runtime assets from the static host on first use. The bundled Vosk engine processes the audio on the device.
- Unknown words in Read have pinyin above them. Tapping one makes it due for a check. When you reread a passage, the first recording you saved for that exact text can play alongside your current take.
- Pasted text is analyzed in the browser and stays in the current tab. Words you check or send into review are stored in My words like other study words.
- Open **Offline** while connected to download lessons, the dictionary, character families, and stroke data. A separate transcription download enables offline speech recognition. Listening to model pronunciations depends on the device’s installed Mandarin voice.
- Progress and words use Local Storage. Saved takes use IndexedDB. **Back up progress** moves them to another browser or profile. Backup files can contain recordings and transcripts.
- Review records from earlier versions are kept, including character and sentence cards. Only word reviews appear in the app. Older backup files still restore.
- A word counts as known only after a successful check. Words added in earlier versions without a check show as "Not checked yet" in My words.

## Data rights before commercial use

- Ghent University provides the SUBTLEX-CH word-frequency download and a research citation. Commercial redistribution terms for the frequency file remain unverified. [SUBTLEX-CH downloads](https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch)
- The separate reading dictionary is a CC BY-SA 4.0 adaptation of MDBG’s CC-CEDICT download. Keep its attribution and share-alike terms with the data. Pasted-text lessons are ordered by occurrences in the pasted text. [Reading dictionary credits](dist/reading-data/CREDITS.md) · [CC-CEDICT licence](https://cc-cedict.org/wiki/)
- The project owner confirmed that permission was obtained to use Jun Da's character frequency lists commercially. The Characters page uses ranks and coverage from those lists. The permission itself defines the scope of use. [Jun Da's copyright notice](https://lingua.mtsu.edu/chinese-computing/copyright.html)
- Keep the Arphic Public License and credits with the stroke data. The separate character-family data uses Make Me a Hanzi decompositions under LGPL 3.0 or later. [Hanzi Writer data licence](https://hanziwriter.org/license.html) · [Component data credits](dist/character-data/credits.txt)
- The reading scenes are original to Pín. The spoken-sentence corpus is no longer shipped.

## Source map

- `dist/index.html` and `dist/app.js`: page shell, navigation, and the Today page.
- `dist/lessons.js`: lessons and reviews. `dist/review-schedule.js`: spaced-review intervals. `dist/word-bank.js` and `dist/word-bank-page.js`: My words.
- `dist/spoken-words.js`: the 1,000-word frequency deck. `dist/paragraph-scenes.js` and `dist/paragraph-lexicon.js`: reading scenes and their word data.
- `dist/paragraph-engine.js`: passage selection and lesson targeting. `dist/paragraphs.js`: the Read page. `dist/paste-reader.js`: pasted text analysis and vocabulary plans.
- `dist/paragraph-speech.js`, `dist/mandarin-asr.js`, `dist/voice-album.js`: recording, transcription and saved takes. `dist/speech.js`: text-to-speech.
- `dist/curriculum.js`: the character list. `dist/characters.js`: the Characters page and writing practice. `dist/handwriting-data/`: stroke data.
- `dist/progress-backup.js`: backup and restore.
- See [stroke data](dist/handwriting-data/credits.txt), [Hanzi Writer](dist/vendor/hanzi-writer-LICENSE.txt) and [Vosk](dist/vendor/mandarin-asr/NOTICE.txt) for third-party credits and licence information. Keep the notices with the assets.
