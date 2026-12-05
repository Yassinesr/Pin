// Local-only development server: rebuild on source edits and reload after successful builds.
import {createServer} from 'node:http';
import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import {resolve,relative,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const port=Number(process.env.PIN_DEV_PORT||8000);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid PIN_DEV_PORT');
const tsc=process.env.PIN_TSC_PATH||resolve(root,'node_modules/typescript/bin/tsc');
if(!existsSync(tsc))throw Error('Run npm install first (or set PIN_TSC_PATH to the TypeScript CLI).');
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?files(resolve(dir,d.name)):d.isFile()?[resolve(dir,d.name)]:[]);}
function fingerprint(){const h=createHash('sha256');for(const path of [...files(resolve(root,'apps/web')),...files(resolve(root,'packages')),resolve(root,'tsconfig.json')].sort()){h.update(path);h.update(readFileSync(path));}return h.digest('hex');}
let seen='',generation='',error='',snapshot=new Map();
function rebuild(){const next=fingerprint();if(next===seen)return;seen=next;const result=spawnSync(process.execPath,[tsc,'-p',resolve(root,'tsconfig.json')],{cwd:root,encoding:'utf8'});if(result.status!==0){error=(result.stdout||'')+(result.stderr||'')+(result.error?.message||'');console.error(error);return;}
 const candidate=new Map();for(const path of [...files(resolve(root,'apps/web')),...files(resolve(root,'build'))]){const key='/'+relative(root,path).split(sep).join('/');candidate.set(key,readFileSync(path));}snapshot=candidate;generation=next;error='';console.log('Pīn build ready:',generation.slice(0,10));}
rebuild();
const client=`let version=document.querySelector('meta[name=pin-build]')?.content;const banner=document.createElement('div');banner.style.cssText='position:fixed;top:0;left:0;right:0;padding:8px;background:#222328;color:white;z-index:9999;white-space:pre-wrap;font:13px system-ui;max-height:35vh;overflow:auto';async function poll(){try{const s=await fetch('/__pin_dev/status',{cache:'no-store'}).then(r=>r.json());if(s.error){banner.textContent='Build error — previous successful build retained\\n'+s.error;if(!banner.isConnected)document.body.append(banner)}else{banner.remove();if(version&&s.generation!==version)location.reload();version=s.generation}}catch{}finally{setTimeout(poll,800)}}poll();`;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=createServer((req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);return res.end();}let path;try{path=new URL(req.url,'http://127.0.0.1').pathname;}catch{res.writeHead(400);return res.end();}
 if(path==='/'){res.writeHead(302,{Location:'/apps/web/'});return res.end();}if(path==='/__pin_dev/status'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({generation,error}));}if(path==='/__pin_dev/client.js'){res.setHeader('Content-Type',mime['.js']);return res.end(client);}
 if(path==='/apps/web/')path+="index.html";if(path==='/apps/web/sw.js'){res.writeHead(404);return res.end();}let data=snapshot.get(path);if(!data){res.writeHead(404);return res.end('Not found');}
 if(path==='/apps/web/index.html')data=Buffer.from(data.toString().replace('</head>',`<meta name="pin-dev" content="1"><meta name="pin-build" content="${generation}"></head>`).replace('</body>','<script type="module" src="/__pin_dev/client.js"></script></body>'));res.setHeader('Content-Type',mime[extname(path)]||'application/octet-stream');res.end(req.method==='HEAD'?undefined:data);});
server.listen(port,'127.0.0.1',()=>console.log(`Pīn development: http://localhost:${port}/apps/web/ (local development; no service worker registration)`));
const timer=setInterval(()=>{try{rebuild()}catch(e){error=String(e);console.error(e)}},800);
server.on('close',()=>clearInterval(timer));
