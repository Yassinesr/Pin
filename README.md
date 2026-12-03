# Pín

Pín is a Mandarin learning app with frequency-ranked simplified characters, spoken words and sentences, handwriting practice, and personalised Read Aloud passages. The Play section includes Find your friend, Take the café order, Fix the sign, a Word Bank quiz, and the Voice Album.

This repository contains the app files from live version 17, exported from source commit `1467712e91a9dcd2e62e788e02dda9e7691d80df`. The Git history in this handover starts with that snapshot.

## Run locally

Clone the GitHub repository and start a local server:

```sh
git clone https://github.com/Yassinesr/Pin.git pin-mandarin
cd pin-mandarin
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

If you received the portable bundle, use `git clone pin-mandarin.bundle pin-mandarin` from the download folder as the first command.

Use `python3` on systems with that command or `py -3` on Windows if `python` is unavailable. Open [Play on localhost](http://localhost:8000/#play). Stop the server with **Ctrl+C**. Use a different port in both places if port 8000 is already in use.

The app is plain HTML, CSS, and JavaScript. Edit the files in `dist/` directly. For shared testing or deployment, serve the full `dist/` directory from an HTTPS static host. Serve `.wasm` as `application/wasm`, and keep the relative paths for the JavaScript, WebAssembly, model files, and handwriting data.

## Smoke test

| Area | Steps |
| --- | --- |
| Characters | Open `/#learn`, hear the example, and complete a challenge. Check your progress on Study Today. |
| Speaking | Open `/#play` and play Find your friend. Choose **Switch sides** at the end, record a reply, and play it back. Take the café order to check the cup count and temperature changes. |
| Writing | Open `/#signs` and write the missing character with a mouse or touch. The completed sign appears with an example sentence. |
| Word Bank | Complete recall in `/#words` and choose **Remembered**. Open `/#quiz` and start a round or choose your own words. |
| Read Aloud | Open `/#paragraphs`. It unlocks at 18 learned words when a passage is available with at least 70% familiar words. Read the passage, stop recording, and inspect the automatic comparison. |
| Voice Album | Choose **Save my take** after recording. Open `/#voice-album`, reload, and play the saved take. Choose **Record this again** to reopen the exact passage or prompt. |

For a quick Read Aloud test, you can populate a disposable browser profile with the first 250 ranked spoken words. Run the following in the browser's developer console while Pín is open, then visit `/#paragraphs`.

```js
window.PinSpoken.markWordsKnown(Array.from({ length: 250 }, (_, index) => index + 1));
```

## Browser and data

- Recording requires microphone permission on localhost or HTTPS. Mandarin playback for spoken lessons and games uses a Mandarin voice available to the browser. Games offer written clues, and the recorded tone samples ship with the app.
- Automatic speech recognition loads about 44 MB of model and runtime assets from the static host on first use. The bundled Vosk engine processes the recorded audio on the device.
- Progress and the Word Bank use Local Storage. Saved takes use IndexedDB. A fresh browser profile or a different origin starts with its own progress and recordings. Google Fonts loads when reachable, and the interface has system font fallbacks.

## Source map and credits

- `dist/index.html` and `dist/app.js` define the interface and navigation.
- `dist/curriculum.js`, `dist/spoken-words.js`, and `dist/spoken-sentences.js` hold the teaching data. Corpus sources and learning research are listed in `/#methods`.
- `dist/scene-games.js`, `dist/writing.js`, and `dist/bank-quiz.js` hold the games and handwriting practice.
- `dist/paragraph-engine.js` generates passages. `dist/paragraph-speech.js`, `dist/mandarin-asr.js`, and `dist/voice-album.js` handle recording, transcription, and saved takes.
- See [tone recordings](dist/audio/attribution.txt), [stroke data](dist/handwriting-data/credits.txt), [Hanzi Writer](dist/vendor/hanzi-writer-LICENSE.txt), and [Vosk](dist/vendor/mandarin-asr/NOTICE.txt) for third-party credits and licence information. Preserve the notices with the assets.
