# Pín

Pín is a Mandarin learning app with frequency-ranked simplified characters, spoken words and sentences, handwriting practice, and personalised Read Aloud passages. The Play section includes Find your friend, Take the café order, Fix the sign, a Word Bank quiz, and the Voice Album.

Pín is a prototype for adult beginners who can read basic pinyin and want to understand short, everyday Mandarin passages. The Git history starts with live version 17.

## Run locally

Clone the GitHub repository and start a local server:

```sh
git clone https://github.com/Yassinesr/Pin.git pin-mandarin
cd pin-mandarin
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

If you received the portable bundle, use `git clone pin-mandarin.bundle pin-mandarin` from the download folder as the first command.

Use `python3` on systems with that command or `py -3` on Windows if `python` is unavailable. Open [Study Today on localhost](http://localhost:8000/#today). Stop the server with **Ctrl+C**. Use a different port in both places if port 8000 is already in use.

The app is plain HTML, CSS, and JavaScript. Edit the files in `dist/` directly. For shared testing or deployment, serve the full `dist/` directory from an HTTPS static host. Serve `.wasm` as `application/wasm`, and keep the relative paths for the JavaScript, WebAssembly, model files, and handwriting data.

## Smoke test

Run the automated checks with `node --test` from the repository root.

| Area | Steps |
| --- | --- |
| Reviews | Open `/#review` in a browser with due cards. Start from the shared list, grade a card, and use **Next review** to work through character, word, and sentence prompts. |
| Speaking | Play Find your friend, then choose **Switch sides**. Play back one spoken recording and one silent recording. The example reply is available separately and the transcript may contain recognition errors. |
| Writing | Open `/#signs` and write the missing character. Check writing progress separately from the Word Bank’s recalled words. |
| Word Bank | Try the recall prompt in `/#words` before rating your answer. Check how the Word Bank labels recalled words and words that need practice. |
| Read Aloud | Open `/#paragraphs` and follow the suggested words. Access requires at least 18 recalled words in total and at least 70% familiarity in a passage. |
| Voice Album | Choose **Save my take** after recording. Open `/#voice-album`, reload, and play the saved take. Choose **Record this again** to reopen the exact passage or prompt. |
| Backup | Open `/#backup` and download a backup. Restore it in a disposable browser profile and check that review progress and saved audio are available after reload. |

For a quick Read Aloud test, you can populate a disposable browser profile with the first 250 ranked spoken words. Run the following in the browser's developer console while Pín is open, then visit `/#paragraphs`.

```js
window.PinSpoken.markWordsKnown(Array.from({ length: 250 }, (_, index) => index + 1));
```

## Browser and data

- Recording requires microphone permission on localhost or HTTPS. Mandarin playback for spoken lessons and games uses a Mandarin voice available to the browser. Games offer written clues, and the recorded tone samples ship with the app.
- Automatic speech recognition loads about 44 MB of model and runtime assets from the static host on first use. The bundled Vosk engine processes the recorded audio on the device.
- Progress and the Word Bank use Local Storage. Saved takes use IndexedDB. Use **Back up progress** to transfer them to another origin or browser profile. Backup files can contain recordings and transcripts. Google Fonts loads when reachable, and the interface has system font fallbacks.
- Older review records retain their due dates. Some older word saves could come from tapping a button after seeing the answer, so the Word Bank asks for a fresh recognition check before those words count toward reading.

## First learner test

Ask a small group of learners who already read pinyin to use Study Today and Read Aloud on their own. Record where they get stuck, how many recall attempts it takes to unlock a first passage, and whether they can paraphrase a fresh passage the next day. Have them repeat with a level-matched passage from another source, alternating the order across learners. Use the comprehension and return visits to decide whether vocabulary-matched reading warrants more investment. The automated tests check behaviour, and learner outcomes still need to be measured.

## Data rights before commercial use

- The project owner confirmed that permission was obtained to use Jun Da’s character frequency lists commercially. The curriculum uses ranks and coverage from those lists. The permission itself defines the scope of use. [Jun Da’s copyright notice](https://lingua.mtsu.edu/chinese-computing/copyright.html)
- Ghent University provides the SUBTLEX-CH word-frequency download and a research citation. Commercial redistribution terms for the separate frequency file remain unverified. [SUBTLEX-CH downloads](https://www.ugent.be/pp/experimentele-psychologie/en/research/documents/subtlexch)
- Keep CC BY-SA 4.0 attribution and share-alike for distributed CC-CEDICT adaptations. Keep the Arphic notices with the stroke data. [CC-CEDICT licence](https://cc-cedict.org/wiki/) · [Hanzi Writer data licence](https://hanziwriter.org/license.html)

## Source map and credits

- `dist/index.html` and `dist/app.js` define the interface and navigation.
- `dist/curriculum.js`, `dist/spoken-words.js`, and `dist/spoken-sentences.js` hold the teaching data. Corpus sources and learning research are listed in `/#methods`.
- `dist/scene-games.js`, `dist/writing.js`, and `dist/bank-quiz.js` hold the games and handwriting practice.
- `dist/paragraph-engine.js` generates passages. `dist/paragraph-speech.js`, `dist/mandarin-asr.js`, and `dist/voice-album.js` handle recording, transcription, and saved takes.
- See [tone recordings](dist/audio/attribution.txt), [stroke data](dist/handwriting-data/credits.txt), [Hanzi Writer](dist/vendor/hanzi-writer-LICENSE.txt), and [Vosk](dist/vendor/mandarin-asr/NOTICE.txt) for third-party credits and licence information. Preserve the notices with the assets.
