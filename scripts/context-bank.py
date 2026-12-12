"""Build the attributed supplementary reading bank from the ManyThings Mandarin-English Tatoeba export."""
import re,json,sys,hashlib,csv
from opencc import OpenCC
cc=OpenCC('t2s')
rank={x[0]:int(x[1]) for x in list(csv.reader(open('resources/characters.csv',encoding='utf-8-sig')))[1:]}
tokens=set(x.split()[0] for x in open(sys.argv[2]) if x.strip())
entries={}
for line in open(sys.argv[1]):
 en,zh,by=line.strip().split('\t')
 zh=cc.convert(zh).replace('？。','？')
 h=re.sub('[。，？！、]','',zh)
 if not re.fullmatch('[一-龥]{4,31}',h) or not set(h)<=tokens or len(en)>145 or re.search(r'(?i)\b(tom|mary|john|boston|dick|kill\w*|rape|suicid\w*|weapon\w*|gun\w*|sex\w*|naked|hate|god|jesus|hell|crap|idiot|drunk|damn|fuck\w*|shit|bomb|stupid|murder\w*|terror\w*|war|dead|died|death|drugs|breast\w*|blood|pistol\w*|nazi\w*|slaves?|army|die|bitch|ass|hanged|porn\w*)\b',en) or re.search('汤姆|玛丽|自杀|枪|死|蠢|毒|杀|裸|暴力|战争|武器|笨蛋|性交|强奸|炸弹|种族|恐怖|白痴|傻瓜|滚开|色情|法轮|政治|妓|性爱|混蛋|谋害|纳粹',zh):continue
 if not zh.endswith(('。','！','？')) or len(re.findall('[。！？]',zh))!=1:continue
 if max(rank.get(c,99999) for c in h)>3000:continue
 ids=re.fullmatch(r'.*?#(\d+) \((.*?)\) & #(\d+) \((.*?)\)',by)
 if not ids:continue
 score=len(h)+sum(min(4,rank.get(c,3000)/480) for c in h)/2+max(rank.get(c,3000) for c in h)/850
 entries.setdefault(h,[score,zh,en,*ids.groups()])
print('candidates',len(entries))
out=sorted(entries.values(),key=lambda e:hashlib.sha256(e[1].encode()).digest())[:15000]
out.sort()
import jieba
pairs=[[zh,en,*by] for _,zh,en,*by in out]
assert len(pairs)==15000
for i in range(5):
 json.dump(pairs[i*3000:i*3000+3000],open(f'resources/course/pairs-{i}.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump([''.join(str(len(x)) for x in jieba.cut(row[0])) for row in pairs],open('resources/course/cuts.json','w'),separators=(',',':'))
