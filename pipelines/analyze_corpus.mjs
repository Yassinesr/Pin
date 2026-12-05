// Run locally; only aggregate outputs are written. No raw rows or dialogue in build.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync,mkdtempSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as K from './corpus_kernel.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2),fixture=args.length===1&&args[0]==='--fixture';
if(!fixture&&(args.length!==2||args[0]!=='--authorization'))throw Error('Usage: node pipelines/analyze_corpus.mjs --authorization <local JSON> (or --fixture)');
const auth=fixture?null:resolve(args[1]),minCount=fixture?1:20,cap=3000;
const manifest=fixture?{source:'synthetic_fixture',rows:3}:JSON.parse(readFileSync(join(root,'raw-corpora/opensubtitles-v2024/source.json'),'utf8'));
const synthetic=[{spans:[[['我','你','我']]],nonHan:1},{spans:[[['你好']],[['我']]],nonHan:0},{spans:[],nonHan:4}];
async function scan(consume){
 if(fixture){synthetic.forEach(consume);return;}
 const child=spawn(process.env.PIN_PYTHON||'python',[join(root,'pipelines/subtitle_source.py'),'stream','--authorization',auth],{cwd:root,stdio:['ignore','pipe','inherit'],windowsHide:true});
 const done=once(child,'close');done.catch(()=>{});
 try{for await(const line of createInterface({input:child.stdout,crlfDelay:Infinity}))consume(JSON.parse(line));
 const [code]=await done;if(code!==0)throw Error('Source stream failed: '+code);
 }catch(e){child.kill();throw e;}
}
const s=K.emptyStats();await scan(row=>K.countRow(s,row));if(s.rows!==manifest.rows)throw Error('Wrong record count');
const frozen=K.freeze(s,cap),v=K.emptyCoverage();
const pairVocabulary=new Set(frozen.words.filter(w=>w.count>=minCount&&w.requiredCharacterRank<=cap).slice(0,1000).map(w=>w.form));
await scan(row=>K.coverageRow(v,row,frozen,pairVocabulary));
for(const key of ['rows','hanRows','spans','hanTokens','wordTokens','nonHan'])if(s[key]!==v[key])throw Error('Pass mismatch: '+key);
for(const [key,n] of s.chars)if(v.chars.get(key)!==n)throw Error('Character count changed across passes');
for(const [key,n] of s.words)if(v.words.get(key)!==n)throw Error('Word count changed across passes');
if(s.chars.size!==v.chars.size||s.words.size!==v.words.size)throw Error('Type inventory changed across passes');
const report=K.report(frozen,v,K.DEFAULT_PREFIXES,minCount),graph=K.graph(frozen,minCount);
const entries=JSON.parse(readFileSync(join(root,'content/starter_bank_source.json'),'utf8')).entries;
const outroot=join(root,'build/corpus');mkdirSync(outroot,{recursive:true});
const label=fixture?'fixture':'local-descriptive';
const out=mkdtempSync(join(outroot,label+'-'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),outputs={};
function write(name,value){const bytes=typeof value==='string'?value:JSON.stringify(value,null,2)+'\n';writeFileSync(join(out,name),bytes,'utf8');outputs[name]=sha(bytes);}
function csv(rows){if(!rows.length)return '';const keys=Object.keys(rows[0]),cell=x=>'"'+(Array.isArray(x)?JSON.stringify(x):String(x??'')).replaceAll('"','""')+'"';return [keys.map(cell).join(','),...rows.map(r=>keys.map(k=>cell(r[k])).join(','))].join('\n')+'\n';}
write('characters_ranked.csv',csv(frozen.chars));write('words_ranked.csv',csv(frozen.words));write('coverage.csv',csv(report.prefixes));write('character_thresholds.json',report.characterThresholdMinima);write('span_lengths.csv',csv(report.spanLengths));write('adjacent_word_pairs.csv',csv(report.adjacentPairs));write('character_word_graph.json',graph);write('starter_bank_audit.csv',csv(K.auditStarter(entries,frozen)));
write('corpus_manifest.json',{schema:1,status:fixture?'synthetic_fixture_only':'local_descriptive_unreviewed',releaseEligible:false,source:manifest,cap,minCount,counts:{rows:s.rows,hanRows:s.hanRows,spans:s.spans,hanTokens:s.hanTokens,wordTokens:s.wordTokens,excludedNonHanCodepoints:s.nonHan,distinctCharacters:s.chars.size,distinctSegmentedForms:s.words.size},method:{normalization:'NFC; preserve original Han script; Han runs separated by non-Han',segmentation:'jieba 0.42.1 HMM=false (fixture pretokenized)',duplicates:'retained; record frequency, not independent work diversity',evaluation:'same corpus descriptive only; no independent heldout without work identifiers',spans:'punctuation-delimited Han-bearing spans, not verified sentences',coverage:'only Han/segmented Han tokens; other codepoints excluded and reported; not comprehension',minCount:'provisional candidate filter, not review',adjacentPairs:'only top 1000 eligible frequent segmented forms; within Han runs; no source sentences or grammatical inference'},files:outputs});
console.log(JSON.stringify({output:out,status:label,counts:{characters:graph.characters.length,candidateWords:graph.words.length},coverage:report.prefixes.at(-1)},null,2));
