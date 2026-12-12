"""Refine private clip boundaries from local Vosk timings and silence.
Usage: python scripts/align-practice.py input_dir output_dir keys...
Requires pypinyin, numpy and lameenc. Input per key: original 16 kHz mono
s16 PCM (.raw), timecoded Vosk word array (.vosk), lines (-lines), metadata (.json).
"""
import json,sys,re,difflib,hashlib
from pathlib import Path
import numpy as np
import lameenc
from pypinyin import lazy_pinyin,Style
source,dest=map(Path,sys.argv[1:3])
dest.mkdir(exist_ok=True)
def sounds(s):return lazy_pinyin(re.sub('[^一-龥]','',s),style=Style.NORMAL)
def run(key):
 read=lambda suffix:json.loads((source/(key+suffix)).read_text())
 data=read('.json')
 lines=read('-lines')
 samples=np.fromfile(source/(key+'.raw'),dtype='<i2')
 rms=np.sqrt(np.mean(samples[:len(samples)//160*160].reshape(-1,160).astype(float)**2,axis=1))
 quiet=np.convolve((rms<210).astype(float),np.ones(11)/11,'same')
 expected=[p for l in lines for p in sounds(l)]
 timed=[]
 for w in read('.vosk'):
  py=sounds(w['word'])
  for i,p in enumerate(py):
   timed.append((p,w['start']+(w['end']-w['start'])*i/len(py),w['start']+(w['end']-w['start'])*(i+1)/len(py)))
 anchors={i+k:j+k for i,j,n in difflib.SequenceMatcher(None,expected,[w[0] for w in timed],autojunk=False).get_matching_blocks() for k in range(n)}
 known=sorted(anchors)
 if len(known)<.55*len(expected):raise ValueError(key)
 end=len(samples)/16000
 cuts=[0];count=0
 for l in lines[:-1]:
  count+=len(sounds(l))
  before=max((i for i in known if i<count),default=-1)
  after=min((i for i in known if i>=count),default=len(expected))
  left=timed[anchors[before]][2] if before>=0 else 0
  right=timed[anchors[after]][1] if after<len(expected) else end
  dist=after-before-1
  t=left+(right-left)*((count-before-1)/dist if dist else .5)
  radius=min(42,17+dist*5)
  candidates=np.arange(max(int(t*100)-radius,int(cuts[-1]*100)+18),min(int(t*100)+radius,len(rms)))
  cost=lambda c:((c-t*100)/radius)**2+.7*(1-quiet[c])+.75*np.minimum(1,rms[c]/800)
  boundary=(candidates[np.argmin(cost(candidates))]/100 if len(candidates) else t)
  cuts.append(boundary)
 cuts.append(end)
 rows=[]
 for i,l in enumerate(lines):
  a,b=cuts[i:i+2]
  if b-a<.13:continue
  segment=samples[int(a*16000):int(b*16000)]
  if np.max(np.abs(segment.astype(float)))<400:continue
  enc=lameenc.Encoder();enc.set_in_sample_rate(16000);enc.set_channels(1);enc.set_bit_rate(48);enc.set_quality(2)
  buf=bytes(enc.encode(np.pad(segment,960).tobytes())+enc.flush())
  path=dest/(key+'-'+str(i)+'.mp3')
  path.write_bytes(buf)
  rows.append(dict(text=l,file=path.name,sha256=hashlib.sha256(buf).hexdigest(),start=a,end=b))
 (dest/(key+'.json')).write_text(json.dumps(dict(generation=data['id'],clips=rows),ensure_ascii=False))
 print(key,len(rows),len(lines),round(len(known)/len(expected),2),flush=True)
for key in sys.argv[3:]:run(key)
