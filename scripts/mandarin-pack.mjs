// Generate a deduplicated practice queue. Only individually reviewed hashes enter Amplify.
import {bank} from '../build/packages/learning-engine/contexts.js';
import {corpus} from '../build/packages/learning-engine/course.js';
import {scenes} from '../build/packages/learning-engine/speaking.js';
import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const file='apps/web/reviewed-voices.json',index=read(file);
const queue=new Map();
function add(text,spoken=text){
 if(!text.trim()||index[text]||queue.has(text))return;
 queue.set(text,{text,spoken,id:sha(spoken)});
}
for(const [,q,a] of bank.roles){add(q,q+'？');add(a)}
for(const line of read('resources/course/follow.json'))add(line);
for(const scene of scenes)for(const line of [scene[1],scene[3][1],scene[4][1]])add(line);
for(const [line] of bank.pairs)add(line);
for(const [word] of corpus.course)add(word);
const dir='private-audio/elevenlabs/';
mkdirSync(dir,{recursive:true});
if(process.argv[2]==='--approve'){
 const approved=read(dir+'approved.json');
 const pending=[];
 for(const {text,id,sha256} of approved){
  if(!queue.has(text)||queue.get(text).id!==id)throw Error('Unexpected prompt');
  const data=readFileSync(dir+id+'.mp3');
  if(sha(data)!==sha256||data.length<750)throw Error('Invalid approved file');
  pending.push({text,data,sha256});
 }
 mkdirSync('resources/reviewed-audio',{recursive:true});
 for(const {text,data,sha256} of pending){
  index[text]='voices/'+sha256+'.mp3';
  writeFileSync('resources/reviewed-audio/'+sha256+'.mp3',data);
  queue.delete(text);
 }
 writeFileSync(file+'.tmp',JSON.stringify(index,null,1));
 renameSync(file+'.tmp',file);
}
const rows=[...queue.values()];
writeFileSync(dir+'queue.json',JSON.stringify(rows,null,1));
const unique=new Set(rows.map(r=>r.spoken));
console.log(rows.length,'missing prompts,',unique.size,'unique readings,',[...unique].join('').length,'characters');
