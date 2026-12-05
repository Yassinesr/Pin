// Compile the pure modules for Node tests, then bundle the browser entry locally.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {build} from 'esbuild';
const root=fileURLToPath(new URL('../',import.meta.url));
if(Number(process.versions.node.split('.')[0])<24)throw Error('Pīn FSRS candidate requires Node.js 24 or newer.');
const tsc=process.env.PIN_TSC_PATH||resolve(root,'node_modules/typescript/bin/tsc');
const result=spawnSync(process.execPath,[tsc,'-p',resolve(root,'tsconfig.json')],{cwd:root,stdio:'inherit'});
if(result.status!==0)throw result.error??Error('TypeScript compilation failed');
const bundle=await build({absWorkingDir:root,entryPoints:['apps/web/main.ts'],outfile:'build/apps/web/main.js',bundle:true,platform:'browser',format:'esm',target:'es2022',metafile:true,legalComments:'inline'});
for(const output of Object.values(bundle.metafile.outputs))if(output.imports.length)throw Error('Browser bundle must not have external imports');
console.log('Pīn TypeScript + local FSRS browser bundle ready.');
