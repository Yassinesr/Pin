// Read-only recording inventory. No synthesis or edits to the reviewed index.
import {readFileSync} from 'node:fs';
import {scenes} from '../build/packages/learning-engine/scene-library.js';
import {turn} from '../build/packages/learning-engine/continuations.js';
const voices=JSON.parse(readFileSync(new URL('../apps/web/reviewed-voices.json',import.meta.url),'utf8'));
const missing=new Map();
function add(text,kind,scene,path,completes=false){
 if(voices[text])return;
 if(!missing.has(text))missing.set(text,{text,types:new Set(),paths:new Set(),completes:0});
 const row=missing.get(text);
 row.types.add(kind);
 row.paths.add(scene.title+' / '+path);
 if(completes)row.completes++;
}
for(const scene of scenes)for(const branch of [false,true]){
 const path=branch?'alternate':'first';
 const [q2,,a2]=turn(scene.id,2,false,branch),[q3,,a3]=turn(scene.id,3,false,branch);
 const incomplete=[scene.prompt,q2,q3].filter(t=>!voices[t]);
 for(const [text,kind] of [[scene.prompt,'Opening'],[q2,'Second question'],[q3,'Closing question']]){
  add(text,kind,scene,path,incomplete.length===1);
 }
 add(turn(scene.id,3,true,branch)[0],'Return question',scene,path);
 for(const text of [scene.reply,a2,a3])add(text,'Example reply',scene,path);
}
const rank=row=>row.completes?1:row.types.has('Second question')?2:row.types.has('Closing question')?3:row.types.has('Return question')?4:5;
const rows=[...missing.values()].sort((a,b)=>rank(a)-rank(b)||b.completes-a.completes||b.paths.size-a.paths.size);
const csv=fields=>fields.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(',');
console.log(csv(['Priority','Mandarin line','Used as','Paths completed by this line alone','Scene and path']));
for(const row of rows)console.log(csv([rank(row),row.text,[...row.types].join(' / '),row.completes,[...row.paths].join(' | ')]));
