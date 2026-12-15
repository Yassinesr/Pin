"""Offline planner and conservative MP3 splitter. Requires ffmpeg. Never submits paid jobs."""
import hashlib,json,re,subprocess,sys,tempfile
from pathlib import Path
D=Path('private-audio/elevenlabs')
sha=lambda b:hashlib.sha256(b).hexdigest()
def normalize(s):
    return s.strip().translate(str.maketrans('?!,','？！，'))
def plan(rows,size,limit):
    groups={}
    for row in rows:
        s=row['spoken']
        if sha(s.encode())!=row['id']: raise ValueError('Queue changed')
        groups.setdefault(normalize(s),[]).append(row)
    selected=[]
    for s,items in groups.items():
        if any((D/(i['id']+ext)).exists() for i in items for ext in ['.mp3','.pending']): continue
        if not re.fullmatch('[一-鿿，、]{5,30}[。！？]',s): continue
        selected.append(dict(spoken=s,items=items))
    return [selected[j:min(j+size,limit)] for j in range(0,min(limit,len(selected)),size)]
if __name__=='__main__' and sys.argv[1]=='plan':
    batches=plan(json.loads((D/'queue.json').read_text(encoding='utf8')),int(sys.argv[2]),int(sys.argv[3]))
    print(json.dumps(batches,ensure_ascii=False))

def duration(path):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',path]))

def boundaries(path,count):
    end=duration(path)
    results=[]
    for threshold in (0.16,0.20):
        log=subprocess.run(['ffmpeg','-v','info','-xerror','-i',path,'-af',f'silencedetect=n=-40dB:d={threshold}','-f','null','-'],capture_output=True,text=True,check=True).stderr
        gaps=re.findall(r'silence_end: ([\d.]+) \| silence_duration: ([\d.]+)',log)
        cuts=[float(t)-float(d)/2 for t,d in gaps if float(t)-float(d)>.08 and float(t)<end-.1]
        results.append(cuts)
    if len(results[0])!=count-1 or results[0]!=results[1]:
        raise ValueError(f'Uncertain pauses: {[len(r) for r in results]} for {count} lines')
    return [0,*results[0],end]

def split(batch,path,out):
    if out.exists(): raise FileExistsError(out)
    edges=boundaries(path,len(batch))
    source=sha(path.read_bytes())
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        root=Path(tmp)
        rows=[]
        for line,a,b in zip(batch,edges,edges[1:]):
            if not .45<=b-a<=12: raise ValueError('Duration outside limits')
            key=sha(line['spoken'].encode())
            target=root/(key+'.mp3')
            subprocess.run(['ffmpeg','-v','error','-xerror','-i',path,'-ss',str(a),'-t',str(b-a),'-ac','1','-b:a','128k',target],check=True)
            subprocess.run(['ffmpeg','-v','error','-xerror','-i',target,'-f','null','-'],check=True)
            digest=sha(target.read_bytes())
            if any(r['sha256']==digest for r in rows): raise ValueError('Duplicate recording')
            rows.extend(dict(item,sha256=digest,source=source,start=a,end=b,file=target.name,rendered=line['spoken']) for item in line['items'])
        (root/'review.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf8')
        root.rename(out)

if __name__=='__main__' and sys.argv[1]=='split':
    batches=json.loads(Path(sys.argv[2]).read_text(encoding='utf8'))
    split(batches[int(sys.argv[3])],Path(sys.argv[4]),Path(sys.argv[5]))

def stage(folder):
    """Stage for listening only. Existing files and uncertain requests stay untouched."""
    rows=json.loads((folder/'review.json').read_text(encoding='utf8'))
    queue={r['text']:r for r in json.loads((D/'queue.json').read_text(encoding='utf8'))}
    for r in rows:
        key=r['id']
        if queue.get(r['text'])!=dict(text=r['text'],spoken=r['spoken'],id=key): raise ValueError('Queue changed')
        if key!=sha(r['spoken'].encode()) or normalize(r['spoken'])!=r['rendered']: raise ValueError('Reading changed')
        if r['file']!=sha(r['rendered'].encode())+'.mp3': raise ValueError('Invalid file')
        data=(folder/r['file']).read_bytes()
        if sha(data)!=r['sha256']: raise ValueError('Changed clip')
        if (D/(key+'.pending')).exists(): raise ValueError('Unresolved request')
        target=D/(key+'.mp3')
        if target.exists():
            if target.read_bytes()!=data: raise ValueError('Different candidate exists')
            continue
        with target.open('xb') as f: f.write(data)
        with (D/'candidates.jsonl').open('a',encoding='utf8') as f:
            f.write(json.dumps(r,ensure_ascii=False)+'\n')

if __name__=='__main__' and sys.argv[1]=='stage':
    stage(Path(sys.argv[2]))
