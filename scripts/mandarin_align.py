"""Align a known batch to offline Mandarin ASR. Output is always private."""
import json,re,subprocess,sys
from pathlib import Path
from difflib import SequenceMatcher
from pypinyin import lazy_pinyin
from mandarin_batch import duration,split,sha

def recognize(model,path):
    import vosk
    rec=vosk.KaldiRecognizer(model,16000)
    rec.SetWords(True)
    pcm=subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',path,'-ar','16000','-ac','1','-f','s16le','-'])
    rec.AcceptWaveform(pcm)
    return json.loads(rec.FinalResult()).get('result',[])

def syllables(s):
    return lazy_pinyin(re.sub('[^一-鿿]','',s))

def align(batch,words,path):
    units=[]
    for w in words:
        py=syllables(w['word'])
        for i,p in enumerate(py):
            units.append((p,w['start']+(w['end']-w['start'])*(i+.5)/len(py),w['word']))
    lines=[syllables(row['spoken']) for row in batch]
    heard=[x[0] for x in units]
    if not heard or not lines or not all(lines): raise ValueError('Empty alignment')
    # Monotonic segmentation minimizes edit disagreement over whole sentences.
    states={0:(0,[])}
    for line in lines:
        nxt={}
        for start,(cost,history) in states.items():
            for end in range(start+max(1,len(line)-3),min(len(heard),start+len(line)+3)+1):
                score=SequenceMatcher(None,line,heard[start:end],autojunk=False).ratio()
                loss=cost+(1-score)*(end-start+len(line))
                if end not in nxt or loss<nxt[end][0]:
                    nxt[end]=(loss,history+[(start,end,score)])
        states=nxt
    if len(heard) not in states: raise ValueError('Unaligned audio')
    matches=states[len(heard)][1]
    log=subprocess.run(['ffmpeg','-v','info','-i',path,'-af','silencedetect=n=-36dB:d=0.045','-f','null','-'],capture_output=True,text=True,check=True).stderr
    gaps=[(float(t)-float(d)/2,float(d)) for t,d in re.findall(r'silence_end: ([\d.]+) \| silence_duration: ([\d.]+)',log)]
    edges=[0.]
    report=[]
    for i,(a,b,score) in enumerate(matches):
        gap=0
        if i+1<len(lines):
            left,right=units[b-1][1],units[b][1]
            choices=[g for g in gaps if left-.35<g[0]<right+.35 and g[0]>edges[-1]+.45 and (g[1]>=.15 or left<g[0]<right)]
            if choices: cut,gap=min(choices,key=lambda g:abs(g[0]-(left+right)/2)-min(g[1],.65)*.6)
            else: cut=(left+right)/2
            edges.append(cut)
        report.append(dict(text=batch[i]['spoken'],similarity=round(score,3),heard=' '.join(heard[a:b]),pause=round(gap,3)))
    edges.append(duration(path))
    # Prefer stable acoustic cuts when recognition drops a sentence-final particle.
    from mandarin_batch import boundaries
    try:
        stable=boundaries(path,len(lines))
    except ValueError:
        stable=None
    if stable:
        for i,cut in enumerate(stable[1:-1]):
            if abs(cut-edges[i+1])>.65: report[i]["pause"]=0
            else: report[i]["pause"]=round(max((d for t,d in gaps if abs(t-cut)<.05),default=0),3)
        edges=stable
    for i,r in enumerate(report):
        r['hold']=r['similarity']<.8 or (i>0 and report[i-1]['pause']<.14) or (i<len(report)-1 and r['pause']<.14)
    return edges,report

if __name__=='__main__':
    import vosk
    plan,modeldir,folder=sys.argv[1:]
    model=vosk.Model(modeldir)
    for i,batch in enumerate(json.loads(Path(plan).read_text(encoding='utf8'))):
        path=Path(folder)/f'{i}.mp3'
        if not path.exists(): continue
        from mandarin_batch import D
        digest=sha(path.read_bytes())
        receipt=json.loads((D/"paid"/(digest+".json")).read_text(encoding="utf8"))
        if receipt["sha256"]!=digest or receipt["lines"]!=[x["spoken"] for x in batch]:
            raise ValueError("Unverified batch order")
        if path.with_suffix(".review").exists(): continue
        edges,report=align(batch,recognize(model,path),path)
        split(batch,path,path.with_suffix('.review'),edges,report)
