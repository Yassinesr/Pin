// Compile the pure modules for Node tests, then bundle the browser entry locally.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve,sep} from 'node:path';
import {build} from 'esbuild';
import {cpSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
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
    !key.startsWith('hpk_v1.'))throw Error('Expected an Amplify backend origin and publishable key.');
}
const coach=process.env.PIN_COACH_URL;
if(coach&&(!url||!/^https:\/\/[a-z0-9-]+\.execute-api\.[a-z0-9-]+\.amazonaws\.com\/coach$/.test(coach)))throw Error('Invalid coach endpoint');
const bundle=await build({absWorkingDir:root,entryPoints:['apps/web/main.ts'],define:{PIN_AMPLIFY:JSON.stringify(url?{url,key,coach}:null)},outfile:'build/apps/web/main.js',bundle:true,platform:'browser',format:'esm',target:'es2022',metafile:true,legalComments:'inline'});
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
 cpSync(resolve(root,'apps/web'),resolve(dist,'apps/web'),{recursive:true,filter:file=>!file.endsWith('.ts')&&(!file.startsWith(audioDir)||released.has(file))});
 for(const source of ['apps/web','packages/learning-engine','packages/local-storage']){
  cpSync(resolve(root,'build',source),resolve(dist,'build',source),{recursive:true});
 }

 const manifest=resolve(dist,'apps/web/manifest.webmanifest');

 const webManifest=JSON.parse(readFileSync(manifest,'utf8'));
 writeFileSync(manifest,JSON.stringify({...webManifest,name:'Pīn'}));
 const worker=resolve(dist,'apps/web/sw.js');
 const version=createHash('sha256');
 for(const asset of ['build/apps/web/main.js','apps/web/index.html','apps/web/style.css','apps/web/sw.js']){
  version.update(readFileSync(resolve(dist,asset)));
 }
 version.update(practice);
 const media=Object.values(APPROVED_RECORDINGS).map(a=>'./'+a.file);
 if(practice)media.push('../../build/apps/web/listening.html');
 writeFileSync(worker,readFileSync(worker,'utf8')
   .replace('learning-v14',version.digest('hex').slice(0,16))
   .replace('const files=[','const files=[...'+JSON.stringify(media)+','));
 writeFileSync(resolve(dist,'index.html'),'<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/apps/web/"><title>Pīn</title><a href="/apps/web/">Open Pīn</a>');
}
