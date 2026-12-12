"""Split a generated MP3 only when each syllable matches aligned Han text.
Use silence between adjacent words to avoid clipping the following sound."""
import difflib,subprocess,json,re,sys,pathlib,hashlib
from pathlib import Path
key=sys.argv[1]
data=json.load(open('/tmp/'+key+'.json'))
lines=json.load(open('/tmp/lines' if key=='lessons' else '/tmp/'+key+'-lines'))
source='/tmp/'+key+'.mp3'
dest=Path('private-audio/stages')
dest.mkdir(exist_ok=True)
def han(s):return re.sub('[^一-龥]','',s)
words=[(c,w['start'],w['end']) for w in data['words'] for c in han(w['text'])]
x=han(''.join(lines));y=''.join(w[0] for w in words)
mapping={i+k:j+k for i,j,n in difflib.SequenceMatcher(None,x,y,autojunk=False).get_matching_blocks() for k in range(n)}
raw=subprocess.run(['ffmpeg','-i',source,'-af','silencedetect=n=-38dB:d=0.075','-f','null','-'],capture_output=True,text=True).stderr
gaps=[(float(t)-float(d)/2,float(d)) for t,d in re.findall('silence_end: ([.0-9]+) . silence_duration: ([.0-9]+)',raw)]
def cut(j):
 if j==0:return 0
 if j==len(words):return words[-1][2]+.3
 t=(words[j-1][2]+words[j][1])/2
 near=[(abs(c-t)-min(.55,d)*.45,c) for c,d in gaps if abs(c-t)<(.46 if key=='lessons' else .14)]
 return min(near)[1] if near else t
old=dest/(key+'.json')
existing={x['file']:x for x in json.load(open(old))['clips']} if old.exists() else {}
rows=[];start=0
for i,line in enumerate(lines):
 n=len(han(line));idx=[mapping.get(k) for k in range(start,start+n)];start+=n
 if None in idx or idx[-1]-idx[0]!=n-1:continue
 a,b=cut(idx[0]),cut(idx[-1]+1)
 if b-a<max(.25,.09*n):
  a=words[idx[0]][1];b=words[idx[-1]][2]
  if b-a<.15:continue
 f=dest/(key+'-'+str(i)+'.mp3')
 if f.name in existing and abs(existing[f.name]['start']-a)<.09 and abs(existing[f.name]['end']-b)<.09:
  rows.append(existing[f.name]);continue
 subprocess.run(['ffmpeg','-loglevel','error','-y','-ss',str(a),'-i',source,'-t',str(b-a),'-ar','24000','-b:a','48k','-ac','1',str(f)],check=True)
 rows.append(dict(text=line,file=f.name,sha256=hashlib.sha256(f.read_bytes()).hexdigest(),start=a,end=b))
print(key,len(lines),len(rows))
json.dump(dict(generation=data['id'],clips=rows),open(dest/(key+'.json'),'w'),ensure_ascii=False)
