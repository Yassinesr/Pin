import {build} from 'esbuild';
// Optional, local-only owner build. Never include review media in Amplify.
import {createHash} from 'node:crypto';
import {scenes} from '../build/packages/learning-engine/speaking.js';
import {readdirSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {listeningPage} from './listening.mjs';
const read=file=>readFileSync(file,'utf8');
// The single-file interface must also work away from the web app's asset directory.
const image=path=>'data:'+(path.endsWith('.svg')?'image/svg+xml':path.endsWith('.png')?'image/png':'image/webp')+';base64,'+readFileSync('apps/web/'+path).toString('base64');
const css=read('apps/web/style.css')
 .replace(/\.\/fonts\/(Inter_\d+\w+\.ttf)/g,(_,font)=>'data:font/ttf;base64,'+readFileSync('apps/web/fonts/'+font).toString('base64'))
 .replace(/\.\/(art\/[\w-]+\.(?:svg|webp|png))/g,(_,path)=>image(path));
const js=(await build({entryPoints:['apps/web/main.ts'],bundle:true,write:false,platform:'browser',format:'esm',target:'es2022',define:{PIN_AMPLIFY:'null'},legalComments:'inline'})).outputFiles[0].text;
const listening=listeningPage(process.cwd(),true);
const dialogAudio={};
const directory='private-audio/conversation/';
if(existsSync(directory+'manifest.json')){
 const {prompts}=JSON.parse(read(directory+'manifest.json'));
 const expected=scenes.flatMap(scene=>[scene[1],scene[3][1],scene[4][1]]);
 if(prompts.length!==expected.length)throw Error('Incomplete conversation audio');
 for(const [index,prompt] of prompts.entries()){
  const bytes=readFileSync(directory+index+'.mp3');
  if(prompt.text!==expected[index]||createHash('sha256').update(bytes).digest('hex')!==prompt.sha256)throw Error('Conversation prompt mismatch '+index);
  dialogAudio[prompt.text]='data:audio/mpeg;base64,'+bytes.toString('base64');
 }
}
const stages='private-audio/stages/';
if(existsSync(stages))for(const name of readdirSync(stages).filter(n=>n.endsWith('.json'))){
 for(const clip of JSON.parse(read(stages+name)).clips){
  const bytes=readFileSync(stages+clip.file);
  if(createHash('sha256').update(bytes).digest('hex')!==clip.sha256)throw Error('Altered clip');
  dialogAudio[clip.text]='data:audio/mpeg;base64,'+bytes.toString('base64');
 }
}
const dir='apps/web/mandarin/';
const speech=readdirSync(dir).filter(x=>x!=='asr.js').map(x=>'<script type="text/plain" id="local-'+x+'">'+readFileSync(dir+x).toString('base64')+'</script>').join('');
const html=read('apps/web/index.html').replace('<script src="mandarin/asr.js"></script>',()=>speech+'<script>'+read(dir+'asr.js')+'</script>').replace('</body>',()=>'<script type="text/plain" id="stroke-license">'+read('apps/web/stroke-data/NOTICE.txt')+read('apps/web/stroke-data/ARPHICPL.TXT')+'</script></body>')
 .replace('<link rel="manifest" href="manifest.webmanifest">','')
 .replace('href="icon.svg"','href="'+image('icon.svg')+'"')
 .replace('href="art/touch.png"','href="'+image('art/touch.png')+'"')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace(/<script type="module".*?<\/script>/,()=>'<script type="application/json" id="dialogue-data">'+JSON.stringify(dialogAudio)+'</script><script type="application/json" id="listening-data">'+JSON.stringify(listening).replaceAll('<','\\u003c')+'</script><script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
const file='private-audio/Pin-Everyday.html';
const {appendFileSync}=await import('node:fs');
const end=html.lastIndexOf('</body>');
writeFileSync(file,html.slice(0,end));
if(existsSync('private-audio/phase1'))for(let i=0;i<17500;i++){
 const bytes=readFileSync('private-audio/phase1/'+i+'.mp3');
 if(bytes.length<750)throw Error('Truncated clip '+i);
 appendFileSync(file,'<script type="text/plain" id="snd-'+i+'">'+bytes.toString('base64')+'</script>');
}
if(existsSync('private-audio/phase1')){
 const lines=JSON.parse(read('resources/course/follow.json'));
 appendFileSync(file,'<script type="application/json" id="follow-index">'+JSON.stringify(lines)+'</script>');
 lines.forEach((line,i)=>{
  const bytes=readFileSync('private-audio/phase1/'+(17500+i)+'.mp3');
  if(bytes.length<750)throw Error('Missing follow-up '+i);
  appendFileSync(file,'<script type="text/plain" id="follow-'+i+'">'+bytes.toString('base64')+'</script>');
 });
}
appendFileSync(file,html.slice(end));
