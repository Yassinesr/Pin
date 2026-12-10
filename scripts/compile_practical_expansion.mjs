// Compile the draft source and full transitive review queue, never publish content.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileContexts} from './context_core.mjs';
import {refineBank} from './context_refined.mjs';
import {refinedQueue,checkRefinedReviews} from './context_refined_review.mjs';
import {validateReviews} from './context_review.mjs';
import {practicalPack,taskReviewQueue,generatedModule} from './practical_expansion.mjs';
const root=new URL('../',import.meta.url);
const read=p=>JSON.parse(readFileSync(new URL(p,root),'utf8'));
const args=process.argv.slice(2),writeGenerated=args.length===1&&args[0]==='--write-generated';if(!writeGenerated&&args.length!==0&&(args.length!==2||args[0]!=='--reviews'))throw Error('Usage: node scripts/compile_practical_expansion.mjs [--reviews path.json | --write-generated]');
const source=read('content/practical_expansion_source.json'),spec=read('content/practical_expansion_tasks.json');
const bank=refineBank(source,compileContexts(source)),pack=practicalPack(source,bank,spec);
const hash=s=>createHash('sha256').update(s).digest('hex');
const queue=taskReviewQueue(source,bank,spec,pack,refinedQueue(source,bank,hash),hash);
const report=checkRefinedReviews(queue,args.length===2?JSON.parse(readFileSync(args[1],'utf8')):[],validateReviews);
const out=new URL('build/practical-expansion/',root);mkdirSync(out,{recursive:true});
for(const [name,data] of Object.entries({contexts_draft:bank,review_queue:queue,review_report:report,runtime_draft:pack}))writeFileSync(new URL(name+'.json',out),JSON.stringify(data,null,2)+'\n');
const generated=generatedModule(pack),path=new URL('packages/learning-engine/practical-expansion.generated.ts',root);
const previous=readFileSync(path,'utf8').replace(/\r\n/g,'\n');
if(previous!==generated){
 if(!writeGenerated)throw Error('Generated draft runtime differs from authored source; review the task versions and run npm run content:practical -- --write-generated.');
 const marker=' = {',start=previous.indexOf(marker);if(start<0||!previous.trimEnd().endsWith('};'))throw Error('Invalid previous generated module');
 const prior=JSON.parse(previous.slice(start+3).trimEnd().slice(0,-1)),byId=new Map(prior.items.map(q=>[q.id,q]));
 for(const q of pack.items){const old=byId.get(q.id);if(old&&JSON.stringify(old)!==JSON.stringify(q)&&Number(q.version)<=Number(old.version))throw Error('Bump changed task version: '+q.id);}
 writeFileSync(path,generated,'utf8');
}
console.log('Draft only:',bank.contexts.length,'contexts;',pack.items.length,'practice tasks;',pack.journeys.length,'journeys;',JSON.stringify(report.counts));
