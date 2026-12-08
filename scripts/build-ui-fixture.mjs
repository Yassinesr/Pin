// Actual scheduler and application code; replace only IndexedDB for memory UI tests.
import {build} from 'esbuild';
const result=await build({entryPoints:['apps/web/main.ts'],bundle:true,platform:'browser',format:'esm',target:'es2022',write:false,legalComments:'inline',banner:{js:"if(!crypto.randomUUID){let id=0;Object.defineProperty(crypto,'randomUUID',{value:()=> 'fixture-'+(++id)})}"},
plugins:[{name:'pin-test-storage',setup(b){
b.onResolve({filter:/packages\/local-storage\/index\.js$/},()=>({path:'memory-store',namespace:'pin-test'}));
b.onLoad({filter:/.*/,namespace:'pin-test'},()=>({contents:'export class LocalStore{static async open(){return new this()}async load(){return window.__snapshot}async commit(expected,next){if((window.__snapshot?.revision??0)!==expected||next.revision!==expected)throw Error("Revision conflict");return window.__snapshot=structuredClone({...next,revision:expected+1})}}',loader:'js'}));
}}]});
process.stdout.write(result.outputFiles[0].text);
