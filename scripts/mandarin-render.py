"""Run after node scripts/mandarin-pack.mjs. No API calls without an explicit character limit."""
from pathlib import Path
import argparse, hashlib, json, os
root = Path('private-audio/elevenlabs')
parser = argparse.ArgumentParser()
parser.add_argument('--characters', type=int, default=0)
args = parser.parse_args()
rows = json.loads((root/'queue.json').read_text(encoding='utf8'))
voice = 'KQ73B5Zp6YgccOfmwmjA'
model = 'eleven_multilingual_v2'
client = None
used = 0
from mandarin_batch import normalize, paid_readings
paid = paid_readings() | {line for receipt in (root/'paid').glob('*.json')
        for line in json.loads(receipt.read_text(encoding='utf8'))['lines']}
for row in rows:
    key = hashlib.sha256(row['spoken'].encode()).hexdigest()
    if key != row['id']:
        raise ValueError('Prompt changed')
    target = root/(key+'.mp3')
    if target.exists() or normalize(row['spoken']) in paid:
        continue
    cost = len(row['spoken'])
    if used + cost > args.characters:
        break
    if client is None:
        from elevenlabs.client import ElevenLabs
        client = ElevenLabs(api_key=os.environ['ELEVENLABS_API_KEY'])
    # Uncertain requests stay locked for manual reconciliation to avoid duplicate charges.
    lock = root/(key+'.pending')
    with lock.open('x',encoding='utf8') as f:
        json.dump(dict(row,voice=voice,model=model),f,ensure_ascii=False)
    used += cost
    data = b''.join(client.text_to_speech.convert(
        text=row['spoken'], voice_id=voice, model_id=model, language_code='zh',
        output_format='mp3_44100_128', request_options={'max_retries':0}))
    if len(data)<750 or not (data.startswith(b'ID3') or data[0]==255):
        raise ValueError('Invalid MP3')
    tmp = target.with_suffix('.tmp')
    tmp.write_bytes(data)
    tmp.replace(target)
    with (root/'candidates.jsonl').open('a',encoding='utf8') as f:
        f.write(json.dumps(dict(row,voice=voice,model=model,sha256=hashlib.sha256(data).hexdigest()),ensure_ascii=False)+'\n')
    lock.unlink()
print('Characters submitted:',used)

