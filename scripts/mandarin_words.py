"""Offline checks for isolated Mandarin words. Output is for review, not automatic approval."""
import json,hashlib,re
from pathlib import Path
import numpy as np,soundfile as sf,sherpa_onnx as so,vosk
from scipy.signal import resample_poly

def audit(paths,vosk_dir,para_dir):
    model=vosk.Model(str(vosk_dir))
    asr=so.OfflineRecognizer.from_paraformer(paraformer=str(para_dir/'model.int8.onnx'),tokens=str(para_dir/'tokens.txt'),num_threads=2)
    for word,path in paths:
        if not re.fullmatch('[一-鿿]{1,6}',word): raise ValueError(word)
        p=Path(path)
        a,h=sf.read(p,dtype='float32')
        if a.ndim!=1 or not len(a) or not np.isfinite(a).all(): raise ValueError(p)
        edge=max(np.max(abs(a[:h//100])),np.max(abs(a[-h//100:])))
        signal=.35<=len(a)/h<=3 and .005<np.sqrt(np.mean(a*a)) and np.max(abs(a))<1.01 and edge<.05
        pcm=np.pad(resample_poly(a,16000,h),(4000,8000))
        rec=vosk.KaldiRecognizer(model,16000)
        rec.AcceptWaveform((pcm.clip(-1,1)*32767).astype('<i2').tobytes())
        v=json.loads(rec.FinalResult())['text'].replace(' ','')
        stream=asr.create_stream()
        stream.accept_waveform(16000,pcm)
        asr.decode_stream(stream)
        t=stream.result.text.replace(' ','')
        yield dict(word=word,path=str(p),vosk=v,para=t,match=bool(signal and v==t==word),sha256=hashlib.sha256(p.read_bytes()).hexdigest())

if __name__=='__main__':
    import sys
    manifest,vosk_dir,para_dir=map(Path,sys.argv[1:])
    rows=json.loads(manifest.read_text(encoding='utf8'))
    for row in audit(((r['word'],r['path']) for r in rows),vosk_dir,para_dir):
        print(json.dumps(row,ensure_ascii=False),flush=True)
