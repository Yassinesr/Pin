"""Render local practice voices. Requires sherpa-onnx, numpy, lameenc and the AISHELL-3 VITS model folder."""
from pathlib import Path
import os,sys,json,multiprocessing,time
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np, sherpa_onnx as s,lameenc
path=sys.argv[1].rstrip('/')+'/'
voices=[10,33,99,25,54,88,122,151]
def init():
 global tts
 cfg=s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(vits=s.OfflineTtsVitsModelConfig(model=path+'model.onnx',tokens=path+'tokens.txt',lexicon=path+'lexicon.txt'),num_threads=1))
 tts=s.OfflineTts(cfg)
def synth(pair):
 i,text=pair
 file=Path('private-audio/phase1')/(str(i)+'.mp3')
 if file.exists() and file.stat().st_size>750:return
 a=tts.generate(text,sid=voices[i%8],speed=.94)
 x=np.asarray(a.samples)
 if not len(x) or not np.isfinite(x).all() or max(abs(x))<.001:raise ValueError(i)
 buf=np.pad((x*(27000/np.max(np.abs(x)))).astype('<i2'),(440,640))
 enc=lameenc.Encoder();enc.set_in_sample_rate(a.sample_rate);enc.set_channels(1);enc.set_bit_rate(24);enc.set_quality(3)
 file.write_bytes(enc.encode(buf.tobytes())+enc.flush())
if __name__=='__main__':
 rows=[a[0] for n in range(5) for a in json.load(open(f'resources/course/pairs-{n}.json'))]
 start=time.time()
 if len(sys.argv)>2:
  offset=int(sys.argv[2]);rows=json.load(open(sys.argv[3]))
 else:offset=0
 Path('private-audio/phase1').mkdir(exist_ok=True)
 with multiprocessing.get_context('fork').Pool(7,initializer=init) as pool:
  for n,_ in enumerate(pool.imap_unordered(synth,enumerate(rows,offset),chunksize=8)):
   if n%250==0:print(n,round(time.time()-start,1),flush=True)
