import {gzipSync} from 'node:zlib';
import {publishable} from './cloud-config.mjs';
// Compile the pure modules for Node tests, then bundle the browser entry locally.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import {build} from 'esbuild';
import {readdirSync,cpSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
if(Number(process.versions.node.split('.')[0])<24)throw Error('Pīn FSRS candidate requires Node.js 24 or newer.');
await import('./course.mjs');
const tsc=process.env.PIN_TSC_PATH||resolve(root,'node_modules/typescript/bin/tsc');
const result=spawnSync(process.execPath,[tsc,'-p',resolve(root,'tsconfig.json')],{cwd:root,stdio:'inherit'});
if(result.status!==0)throw result.error??Error('TypeScript compilation failed');
const url=process.env.AMPLIFY_BACKEND_URL;
const key=process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY;
const hosted=process.argv.includes('--amplify');
if(Boolean(url)!==Boolean(key)||hosted&&!url)throw Error('Set AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY.');
if(url){
 const endpoint=new URL(url);
 const loopback=['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname);
 if((endpoint.protocol!=='https:'&&(!loopback||endpoint.protocol!=='http:'))||
    endpoint.username||endpoint.password||endpoint.pathname!=='/'||endpoint.search||endpoint.hash||
    !publishable(key)||hosted&&(loopback||key==='hpk_v1.local'))throw Error('Expected an Amplify backend origin and publishable key.');
}
const coach=process.env.PIN_COACH_URL;
if(coach&&(!url||!/^https:\/\/[a-z0-9-]+\.execute-api\.[a-z0-9-]+\.amazonaws\.com\/coach$/.test(coach)))throw Error('Invalid coach endpoint');
// Only ship reviewed prompts. Verify the text-to-file index before bundling.
const voices=JSON.parse(readFileSync(resolve(root,'apps/web/reviewed-voices.json'),'utf8'));
// Packs contain a sequence of uint32 big-endian lengths and MP3 bytes.
// Derive filenames from bytes and emit only recordings in the reviewed index.
const approvedPaths=new Set(Object.values(voices));
const packDir=resolve(root,'resources/reviewed-audio');
mkdirSync(resolve(root,'apps/web/voices'),{recursive:true});
function emitVoice(bytes){
 const path='voices/'+createHash('sha256').update(bytes).digest('hex')+'.mp3';
 if(approvedPaths.has(path))writeFileSync(resolve(root,'apps/web',path),bytes);
}
for(const name of readdirSync(packDir)){
 const data=readFileSync(resolve(packDir,name));
 if(name.endsWith('.mp3'))emitVoice(data);
 if(!name.endsWith('.bin'))continue;
 for(let pos=0;pos<data.length;){
  const length=data.readUInt32BE(pos);
  pos+=4;
  if(length<750||pos+length>data.length)throw Error('Invalid voice pack '+name);
  emitVoice(data.subarray(pos,pos+length));
  pos+=length;
 }
}
const prompts=new Set();
for(const [text,path] of Object.entries(voices)){
 if(!text.trim()||!/^voices\/[a-f0-9]{64}\.mp3$/.test(path))throw Error('Invalid reviewed prompt');
 const file=resolve(root,'apps/web',path);
 if(path!=='voices/'+createHash('sha256').update(readFileSync(file)).digest('hex')+'.mp3')throw Error('Changed recording for '+text);
 prompts.add(file);
}
const voiceDir=resolve(root,'apps/web/voices')+sep;
// Standalone builds embed the course. Hosted builds preload compressed bytes
// directly and include the content-addressed files in the same offline shell.
const assetsByName=new Map();
const packs={name:'course-packs',setup(builder){
 builder.onLoad({filter:/(glyphs|lexicon|contexts)\.generated\.ts$/},async({path})=>{
  const text=readFileSync(path,'utf8').split('export default ')[1].trim().replace(/;$/,'');
  const bytes=gzipSync(JSON.parse(text),{level:9});
  if(hosted){
   const name='course-'+createHash('sha256').update(bytes).digest('hex').slice(0,20)+'.bin';
   assetsByName.set(name,bytes);
   return {contents:`
    async function unpack(){
     for(let attempt=0;attempt<2;attempt++){
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),30000);
      try{
       const response=await fetch(new URL('./${name}',import.meta.url),{
        signal:controller.signal,cache:attempt?'reload':'default'
       });
       if(!response.ok||!response.body)throw Error('Missing course data');
       return await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).text();
      }catch(error){
       if(attempt){
        const app=document.getElementById('app');
        if(app)app.innerHTML='Course data unavailable. <a href="">Try again</a>';
        throw error;
       }
      }finally{clearTimeout(timer)}
     }
    }
    export default await unpack();`};
  }
  const packed=bytes.toString('base64');
  return {contents:`
   async function unpack(){
    const raw=atob('${packed}');
    const bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
   }
   export default await unpack();`};
 });
}};
const bundle=await build({absWorkingDir:root,plugins:[packs],entryPoints:['apps/web/main.ts'],define:{PIN_VOICES:JSON.stringify(voices),PIN_AMPLIFY:JSON.stringify(url?{url,key,coach}:null)},outfile:'build/apps/web/main.js',bundle:true,platform:'browser',format:'esm',target:'es2022',charset:'utf8',minify:true,metafile:true,legalComments:'inline'});
for(const output of Object.values(bundle.metafile.outputs))if(output.imports.length)throw Error('Browser bundle must not have external imports');
console.log('Pīn TypeScript + local FSRS browser bundle ready.');

const {listeningPage}=await import('./listening.mjs');
const practice=listeningPage(root);
const audioPage=resolve(root,'build/apps/web/listening.html');
if(practice)writeFileSync(audioPage,practice);
else rmSync(audioPage,{force:true});
if(hosted){
 const {APPROVED_RECORDINGS}=await import('../build/packages/learning-engine/audio-approved.generated.js');
 const released=new Set(Object.values(APPROVED_RECORDINGS).map(a=>resolve(root,'apps/web',a.file)));
 const audioDir=resolve(root,'apps/web/audio')+sep;
 const dist=resolve(root,'build/amplify-site');
 rmSync(dist,{recursive:true,force:true});
 mkdirSync(dist,{recursive:true});
 cpSync(resolve(root,'apps/web'),resolve(dist,'apps/web'),{recursive:true,filter:file=>(!file.startsWith(voiceDir)||prompts.has(file))&&!file.endsWith('reviewed-voices.json')&&!file.endsWith('.ts')&&(!file.startsWith(audioDir)||released.has(file))});
 mkdirSync(resolve(dist,'build/apps/web'),{recursive:true});
 cpSync(resolve(root,'build/apps/web/main.js'),resolve(dist,'build/apps/web/main.js'));
 const packs=[...assetsByName.keys()].sort().map(name=>'../../build/apps/web/'+name);
 for(const [name,data] of assetsByName){
  writeFileSync(resolve(root,'build/apps/web',name),data);
  writeFileSync(resolve(dist,'build/apps/web',name),data);
 }
 const index=resolve(dist,'apps/web/index.html');
 const preload=packs.map(path=>'<link rel="preload" as="fetch" crossorigin href="'+path+'">').join('');
 cpSync(resolve(root,'scripts/hosted-start.js'),resolve(dist,'apps/web/start.js'));
 writeFileSync(index,readFileSync(index,'utf8').replace('</head>',preload+'</head>')
  .replace('type="module" src="../../build/apps/web/main.js"','type="module" src="start.js"'));
 if(practice)cpSync(audioPage,resolve(dist,'build/apps/web/listening.html'));
 const release=process.env.PIN_RELEASE??'development';
 if(!/^[a-z0-9-]{1,64}$/.test(release))throw Error('Invalid release');
 writeFileSync(resolve(dist,'release.json'),JSON.stringify({release,coach:!!coach}));
 const manifest=resolve(dist,'apps/web/manifest.webmanifest');

 const webManifest=JSON.parse(readFileSync(manifest,'utf8'));
 writeFileSync(manifest,JSON.stringify({...webManifest,name:'Pīn'}));
 const worker=resolve(dist,'apps/web/sw.js');
 const version=createHash('sha256');
 for(const asset of ['build/apps/web/main.js','apps/web/index.html','apps/web/start.js','apps/web/style.css','apps/web/sw.js']){
  version.update(readFileSync(resolve(dist,asset)));
 }
 version.update(practice);
 const media=Object.values(APPROVED_RECORDINGS).map(a=>'./'+a.file);
 if(practice)media.push('../../build/apps/web/listening.html');
 writeFileSync(worker,readFileSync(worker,'utf8')
   .replace('learning-v14',version.digest('hex').slice(0,16))
   .replace(/^const files=.*$/m,line=>{
    const assets=JSON.parse(line.slice('const files='.length,-1).replaceAll("'",'"'));
    const files=assets.filter(x=>!x.startsWith('../../build/')||x.endsWith('/main.js')).concat('./start.js',packs,media);
    for(const path of files)if(!path.endsWith('/'))readFileSync(resolve(dist,'apps/web',path));
    return 'const files='+JSON.stringify(files)+';';
   }));
 writeFileSync(resolve(dist,'index.html'),'<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/apps/web/"><title>Pīn</title><a href="/apps/web/">Open Pīn</a>');
}
