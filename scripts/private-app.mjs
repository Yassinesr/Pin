import {build} from 'esbuild';
// Optional, local-only owner build. Never include review media in Amplify.
import {readFileSync,writeFileSync} from 'node:fs';
import {listeningPage} from './listening.mjs';
const read=file=>readFileSync(file,'utf8');
const css=read('apps/web/style.css').replace(/\.\/fonts\/(Inter_\d+\w+\.ttf)/g,(_,font)=>
 'data:font/ttf;base64,'+readFileSync('apps/web/fonts/'+font).toString('base64'));
const js=(await build({entryPoints:['apps/web/main.ts'],bundle:true,write:false,platform:'browser',format:'esm',target:'es2022',define:{PIN_AMPLIFY:'null'},legalComments:'inline'})).outputFiles[0].text;
const listening=listeningPage(process.cwd(),true);
const html=read('apps/web/index.html').replace('</body>',()=>'<script type="text/plain" id="stroke-license">'+read('apps/web/stroke-data/NOTICE.txt')+read('apps/web/stroke-data/ARPHICPL.TXT')+'</script></body>')
 .replace('<link rel="manifest" href="manifest.webmanifest">','')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
 .replace(/<script type="module".*?<\/script>/,()=>'<script type="application/json" id="listening-data">'+JSON.stringify(listening).replaceAll('<','\\u003c')+'</script><script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
writeFileSync('private-audio/Pin-Everyday.html',html);
