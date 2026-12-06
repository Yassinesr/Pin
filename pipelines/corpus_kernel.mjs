// Statistical only. No subtitle sentences are retained by this kernel.
export const DEFAULT_PREFIXES=[2,10,50,100,250,500,750,1000,1500,2000,2500,3000];
const compare=(a,b)=>a<b?-1:a>b?1:0;
const inc=(m,k,n=1)=>m.set(k,(m.get(k)??0)+n);
export const isHan=c=>/^(?:\p{Unified_Ideograph}|〇)$/u.test(c);
export const rank=m=>[...m].sort((a,b)=>b[1]-a[1]||compare(a[0],b[0])).map(([form,count],i)=>({rank:i+1,form,count}));
export const emptyStats=()=>({chars:new Map(),words:new Map(),charRows:new Map(),wordRows:new Map(),rows:0,hanRows:0,spans:0,hanTokens:0,wordTokens:0,nonHan:0});
export function validateRow(row){
 if(!row||!Array.isArray(row.spans)||!Number.isSafeInteger(row.nonHan)||row.nonHan<0)throw Error('Invalid normalized row');
 for(const span of row.spans){if(!Array.isArray(span)||!span.length)throw Error('Empty span');for(const run of span){if(!Array.isArray(run)||!run.length||run.some(w=>typeof w!=='string'||!w.length||![...w].every(isHan)))throw Error('Invalid Han token');}}
 return row;
}
export function countRow(s,row){
 validateRow(row);s.rows++;s.nonHan+=row.nonHan;if(!row.spans.length)return;
 s.hanRows++;s.spans+=row.spans.length;const cs=new Set(),ws=new Set();
 for(const span of row.spans)for(const run of span)for(const w of run){inc(s.words,w);ws.add(w);s.wordTokens++;for(const ch of w){inc(s.chars,ch);cs.add(ch);s.hanTokens++;}}
 for(const c of cs)inc(s.charRows,c);for(const w of ws)inc(s.wordRows,w);
}
export function freeze(s,cap=3000){
 if(!Number.isInteger(cap)||cap<1||!s.hanTokens)throw Error('Empty corpus or invalid cap');
 const chars=rank(s.chars).map(x=>({...x,records:s.charRows.get(x.form)})),words=rank(s.words).map(x=>({...x,records:s.wordRows.get(x.form)}));
 const ranks=new Map(chars.map(x=>[x.form,x.rank]));
 const wordMax=w=>Math.max(...[...w].map(c=>ranks.get(c)??Infinity));
 return {chars,words:words.map(w=>({...w,requiredCharacterRank:wordMax(w.form)})),ranks,cap,wordMax};
}
export const emptyCoverage=()=>({rows:0,hanRows:0,spans:0,rowMax:new Map(),spanMax:new Map(),chars:new Map(),words:new Map(),hanTokens:0,wordTokens:0,nonHan:0,spanLengths:new Map(),pairs:new Map()});
export function coverageRow(s,row,frozen,pairVocabulary=new Set()) {
 validateRow(row);s.rows++;s.nonHan+=row.nonHan;if(!row.spans.length)return;s.hanRows++;let maxRow=0;
 for(const span of row.spans){let maxSpan=0,spanLength=0;s.spans++;for(const run of span){for(let i=0;i<run.length;i++){const w=run[i];inc(s.words,w);s.wordTokens++;for(const ch of w){inc(s.chars,ch);s.hanTokens++;spanLength++;maxSpan=Math.max(maxSpan,frozen.ranks.get(ch)??Infinity);}if(i>0&&pairVocabulary.has(run[i-1])&&pairVocabulary.has(w))inc(s.pairs,run[i-1]+'\t'+w);}}inc(s.spanLengths,spanLength);inc(s.spanMax,maxSpan);maxRow=Math.max(maxRow,maxSpan);}
 inc(s.rowMax,maxRow);
}
const sumPrefix=(m,k)=>[...m].reduce((n,[r,c])=>n+(r<=k?c:0),0);
export function report(frozen,evalStats,prefixes=DEFAULT_PREFIXES,minCount=20){
 const {chars,words,cap}=frozen;
 const rows=[...new Set([...prefixes.filter(k=>k<=cap),cap])].sort((a,b)=>a-b).map(k=>{
  const eligible=words.filter(w=>w.requiredCharacterRank<=k);
  return {k,actualCharacters:Math.min(k,chars.length),hanCovered:chars.slice(0,k).reduce((n,c)=>n+(evalStats.chars.get(c.form)??0),0),hanTotal:evalStats.hanTokens,
   eligibleObservedWordTypes:eligible.length,eligibleCandidateWordTypes:eligible.filter(w=>w.count>=minCount).length,
   wordCovered:[...evalStats.words].reduce((n,[w,c])=>n+(frozen.wordMax(w)<=k?c:0),0),wordTotal:evalStats.wordTokens,
   fullyHanCoveredRecords:sumPrefix(evalStats.rowMax,k),hanRecords:evalStats.hanRows,fullyHanCoveredSpans:sumPrefix(evalStats.spanMax,k),hanSpans:evalStats.spans};
 });
 let cumulative=0;const minima=Object.fromEntries([80,90,95,98,99,99.5].map(x=>[x,null]));
 for(const c of chars){cumulative+=evalStats.chars.get(c.form)??0;for(const t of Object.keys(minima))if(evalStats.hanTokens>0&&minima[t]===null&&cumulative*100>=Number(t)*evalStats.hanTokens)minima[t]=c.rank;}
 return {prefixes:rows,characterThresholdMinima:minima,spanLengths:[...evalStats.spanLengths].sort((a,b)=>a[0]-b[0]).map(([hanLength,count])=>({hanLength,count})),adjacentPairs:[...evalStats.pairs].filter(([,count])=>count>=minCount).sort((a,b)=>b[1]-a[1]||compare(a[0],b[0])).map(([key,count])=>{const [left,right]=key.split('\t');return {left,right,count};})};
}
export function graph(frozen,minCount=20){
 if(!Number.isInteger(minCount)||minCount<1)throw Error('Invalid cutoff');
 const characters=frozen.chars.slice(0,frozen.cap).map(c=>({id:'hanzi-'+c.form.codePointAt(0).toString(16),...c,status:'candidate'}));
 const words=frozen.words.filter(w=>w.count>=minCount&&w.requiredCharacterRank<=frozen.cap).map(w=>({id:'word-'+[...w.form].map(c=>c.codePointAt(0).toString(16)).join('-'),...w,status:'candidate',characterIds:[...w.form].map(c=>'hanzi-'+c.codePointAt(0).toString(16))}));
 return {schema:1,status:'unreviewed_candidates',characters,words};
}
export function auditStarter(entries,frozen){
 const wordMap=new Map(frozen.words.map(w=>[w.form,w]));return entries.map(e=>({id:e.id,hanzi:e.hanzi,wordRank:wordMap.get(e.hanzi)?.rank??null,wordCount:wordMap.get(e.hanzi)?.count??0,characterRanks:[...e.hanzi].map(c=>frozen.ranks.get(c)??null),withinInventory:frozen.wordMax(e.hanzi)<=frozen.cap}));
}
