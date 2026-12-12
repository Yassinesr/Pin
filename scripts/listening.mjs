// Build an offline rehearsal page. Candidate recordings never enter the hosted site.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,basename} from 'node:path';
import {pinyin} from 'pinyin-pro';
import {adaptiveCompleteRelease as release} from '../build/packages/learning-engine/adaptive-complete-release.js';
import {APPROVED_RECORDINGS} from '../build/packages/learning-engine/audio-approved.generated.js';

export function listeningPage(root,preview=false) {
 const dir=resolve(root,'private-audio');
 const entries=preview?JSON.parse(readFileSync(resolve(dir,'candidates.json'),'utf8')):[];
 const cards=new Map();
 for(const q of release.items){
  const id=q.recordingId;
  if(q.bank!=='practice'||!id?.startsWith('pin-')||!['A','B'].includes(q.voice))continue;
  const candidate=entries.find(x=>x.recordingId===id);
  const record=preview?candidate:APPROVED_RECORDINGS[id];
  if(!record)continue;
  if(candidate&&(candidate.transcript!==q.stimulus||candidate.voice!==q.voice))throw Error('Transcript mismatch '+id);
  const file=preview?resolve(dir,id+'.mp3'):resolve(root,'apps/web',record.file);
  const bytes=readFileSync(file);
  if(createHash('sha256').update(bytes).digest('hex')!==record.sha256)throw Error('Audio changed '+id);
  const type={mp3:'mpeg',ogg:'ogg',m4a:'mp4'}[basename(file).split('.').pop()];
  if(!type)throw Error('Unknown audio format');
  const key=id.slice(0,-2);
  if(!cards.has(key))cards.set(key,{key,text:q.stimulus,reading:pinyin(q.stimulus.replace(/[。？]$/u,''),{segmentit:2}),prompt:q.prompt,options:q.options,answer:q.answer,explanation:q.explanation,clips:{}});
  const card=cards.get(key);
  if(card.text!==q.stimulus)throw Error('Unmatched speakers');
  card.clips[q.voice]='data:audio/'+type+';base64,'+bytes.toString('base64');
 }
 const pairs=[...cards.values()].filter(c=>c.clips.A&&c.clips.B);
 if(!pairs.length)return '';
 if(preview&&pairs.length*2!==entries.length)throw Error('Missing pair');
 return readFileSync(resolve(root,'scripts/listening.template.html'),'utf8')
  .replace('/*CARDS*/',()=>JSON.stringify(pairs).replaceAll('<','\\u003c'))
  .replace('/*PREVIEW*/',String(preview));
}
if(process.argv.includes('--listening-preview')){
 const html=listeningPage(process.cwd(),true);
 if(!html)throw Error('No candidate audio pairs');
 writeFileSync('private-audio/Pin-Listening.html',html);
}
