# Mandarin practice recordings

Run from the repository root after npm ci and npm run build. Keep private-audio outside the public app. A browser or Amplify build never needs ElevenLabs credentials.

1. Run `node scripts/mandarin-pack.mjs` to inventory missing lines. The queue prioritizes role prompts and follow-ups. Dynamic replies are outside the static inventory.
2. On a private machine install the ElevenLabs Python SDK with `python -m pip install elevenlabs`. Set ELEVENLABS_API_KEY in a secret manager. Confirm voice access, license, and available credits. Run `python scripts/mandarin-render.py --characters 500` for up to 500 new text characters. The default limit is zero. The cap counts characters, not credits. Repeated runs skip existing MP3s. Resolve .pending requests against generation history before retrying.
3. Listen to the candidate MP3s in private-audio/elevenlabs. Save only approved entries as a JSON array in approved.json in that directory. Each entry needs text, id and sha256 from candidates.jsonl. Keep license and review evidence with the private master. Review each use of a shared reading.
4. Run `node scripts/mandarin-pack.mjs --approve` and `npm run build`. Commit the updated apps/web/reviewed-voices.json and accepted files in resources/reviewed-audio together. The Amplify build verifies the hashes and includes only indexed MP3s. Playback fetches files on demand. Unmatched lines can still use device speech.
