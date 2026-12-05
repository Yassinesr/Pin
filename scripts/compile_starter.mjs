// Draft-only compiler; no approval or runtime migration.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
function buildBank(s){
 const assert=(ok,m)=>{if(!ok)throw Error(m)},nonempty=x=>typeof x==="string"&&!!x.trim(),unique=(xs,label)=>assert(new Set(xs).size===xs.length,"duplicate "+label),key=x=>x.normalize("NFC").replace(/[。？！？\s]/g,"");
 assert(s.status==="draft"&&s.id==="starter-context-draft-1","Draft-only source");
 assert(s.entries.length===80&&s.practiceRows.length===80&&s.checkRows.length===40&&s.patternRows.length===12,"inventory");
 unique(s.entries.map(x=>x.id),"entry IDs");unique(s.entries.map(x=>x.hanzi),"lexemes");
 const bySurface=new Map(s.entries.map(e=>[e.hanzi,e])),ids=new Set(s.entries.map(e=>e.id));
 for(const e of s.entries)assert([e.id,e.hanzi,e.gloss,e.pinyin,e.example,e.translation].every(nonempty)&&e.hanzi===e.hanzi.normalize("NFC"),"entry "+e.id);
 const parse=(row,n,bank)=>{
 const [seg,correct,...tail]=row.split("|"),structure=tail.pop(),alts=tail,entry=s.entries[n-1];assert(entry&&alts.length===3&&[seg,correct,structure,...alts].every(nonempty),"row "+n);const words=seg.split(" ");assert(words.includes(entry.hanzi),"missing target "+n);
 let offset=0;const tokens=words.map(surface=>{const e=bySurface.get(surface),start=offset;offset+=[...surface].length;assert(e||nonempty(s.support[surface]),"unknown support "+surface);return {surface,start,end:offset,lexemeId:e?.id??null,senseId:e?e.id+"-sense-1":null,supportId:e?null:"support:"+surface,gloss:e?.gloss??s.support[surface]}});
 const stimulus=words.join("")+(correct.endsWith("?")?"？":"。"),id="s1-"+bank+"-"+String(n).padStart(3,"0");
 const hints=bank==="practice"?[tokens.map(t=>t.surface+" = "+t.gloss).join("; "),structure,correct]:[];
 return {id,version:"1",family:id,bank,kind:"sentence",targetId:entry.id,targetIds:[...new Set(tokens.flatMap(t=>t.lexemeId?[t.lexemeId]:[]))],stimulus,tokens,options:[correct,...alts],answer:0,structure,explanation:structure+" "+correct,hints,reviewStatus:"draft",provenance:"original-authored-draft"};
 };
 const practice=s.practiceRows.map((r,i)=>parse(r,i+1,"practice")),checks=s.checkRows.map(r=>{const i=r.indexOf("|");return parse(r.slice(i+1),Number(r.slice(0,i)),"check")});
 const pos=n=>n<=7?"pronoun/demonstrative":n<=13?"interrogative":n===17||n===18||n>=22&&n<=24?"adverb":n>=19&&n<=21?"particle":n===25?"conjunction":n<=52?"verb":n<=59?"time expression":n<=75?"noun":"adjective";
 const entries=s.entries.map((e,i)=>({...e,version:"1",senseId:e.id+"-sense-1",pos:pos(i+1),usage:practice[i].structure,isolatedCandidate:!!s.lexicalDistractors[i+1],pairEligibility:"pending_review",reviewStatus:"draft",provenance:"original-authored-draft",prerequisiteHints:practice[i].targetIds.filter(id=>id!==e.id),supportWords:practice[i].tokens.filter(t=>t.supportId).map(t=>t.supportId)}));
 const constructions=[],extras=[],recognition=[];
 for(const row of s.patternRows){const [num,cid,pattern,a,b,c,decoy,orderText]=row.split("|"),q=practice[Number(num)-1];assert(q&&[cid,pattern,a,b,c,decoy,orderText].every(nonempty),"pattern");const orders=orderText.split(";").map(x=>x.split(" ")),tiles=[...orders[0],decoy];q.constructionId=cid;constructions.push({id:cid,version:"1",pattern,prerequisiteHints:q.targetIds,reviewStatus:"draft"});
 extras.push({...q,id:q.id+"-grammar",kind:"grammar",stimulus:"Which sentence means: "+q.options[0],options:[q.stimulus,a,b,c],tokens:[],sourceSentence:q.id,prompt:"Choose the sentence.",hints:[q.hints[0],pattern,q.stimulus]},{...q,id:q.id+"-tiles",kind:"construction",stimulus:q.options[0],options:[],tokens:[],sourceSentence:q.id,prompt:"Build the sentence.",tiles,acceptedOrders:orders,hints:[q.hints[0],pattern,orders.map(x=>x.join("")).join(" / ")]});
 }
 const links={"yes-no":[[21],[2,15,21]],"nonoccurrence":[[54],[1,18,37]],"completed-action":[[72],[4,19,40]],"possessive":[[75],[6,20]],"distributive":[[65],[23,25]],"desire":[[41,67],[12,26]],"learned-ability":[[44],[28]],"progressive":[[35,50,70],[3,9,35]],"time-context":[[55,57,58],[38,39]],"location":[[64],[16]],"adjective-predicate":[[76,77,78],[24]],"additive":[[],[22]]};
 for(const [cid,[ps,cs]] of Object.entries(links)){for(const n of ps)if(!practice[n-1].constructionId)practice[n-1].constructionId=cid;for(const n of cs)if(!checks[n-1].constructionId)checks[n-1].constructionId=cid;}
 for(const [n,distractors] of Object.entries(s.lexicalDistractors)){const e=entries[Number(n)-1];assert(e&&distractors.length===3&&distractors.every(j=>entries[j-1]&&j!==Number(n)),"lexical distractors "+n);const options=[e.gloss,...distractors.map(j=>entries[j-1].gloss)];for(const bank of ["probe","practice"]){const id="s1-"+bank+"-lex-"+n.padStart(3,"0");recognition.push({id,version:"1",family:id,bank,kind:"recognition",targetId:e.id,targetIds:[e.id],stimulus:e.hanzi,options,answer:0,explanation:e.hanzi+" — "+e.gloss,hints:[],reviewStatus:"draft",provenance:"original-authored-draft",repeatedLexical:true});}}
 const items=[...recognition,...practice,...extras,...checks],audio=[...entries.map(e=>({id:"s1-intro-"+e.id+"-A",entityId:e.id,entityVersion:e.version,role:"A",transcript:e.example,kind:"introduction"})),...practice.map(q=>({id:q.id+"-B",entityId:q.id,entityVersion:q.version,role:"B",transcript:q.stimulus,kind:"practice_sentence"})),...checks.map(q=>({id:q.id+"-C",entityId:q.id,entityVersion:q.version,role:"C",transcript:q.stimulus,kind:"check_sentence"}))].map(x=>({...x,status:"draft",voice:null,model:null,licenseEvidence:null,sha256:null,reviewer:null,verdict:null}));
 unique(items.map(x=>x.id),"item IDs");unique(constructions.map(x=>x.id),"construction IDs");unique(audio.map(x=>x.id),"audio IDs");
 const families=new Map(),sentences=new Map(),constructionIds=new Set(constructions.map(x=>x.id)),itemMap=new Map(items.map(x=>[x.id,x]));
 for(const q of items){assert(q.reviewStatus==="draft"&&ids.has(q.targetId)&&q.targetIds.includes(q.targetId)&&q.targetIds.every(id=>ids.has(id)),"reference "+q.id);assert(!families.has(q.family)||families.get(q.family)===q.bank,"partition "+q.family);families.set(q.family,q.bank);assert(!q.constructionId||constructionIds.has(q.constructionId),"construction reference "+q.id);
 if(q.kind==="construction"){unique(q.tiles,"tiles "+q.id);assert(q.options.length===0&&q.acceptedOrders.length>0,"tile shape");for(const order of q.acceptedOrders){assert(order.length===q.tiles.length-1&&new Set(order).size===order.length&&order.every(x=>q.tiles.includes(x)),"tile alternative "+q.id);}assert(q.acceptedOrders.some(a=>a.join("")===itemMap.get(q.sourceSentence).stimulus.slice(0,-1)),"tile source order");}
 else {assert(q.options.length===4&&q.options.every(nonempty),"four choices "+q.id);unique(q.options.map(x=>x.trim().toLowerCase()),"choices "+q.id);}
 assert(q.bank==="practice"&&q.kind!=="recognition"?q.hints.length===3&&q.hints.every(nonempty):q.hints.length===0,"hint policy");
 if(q.kind==="sentence"){let offset=0;const cp=[...q.stimulus];for(const t of q.tokens){assert(t.start===offset&&t.end>t.start&&cp.slice(t.start,t.end).join("")===t.surface&&nonempty(t.gloss),"token offset "+q.id);assert(t.lexemeId?bySurface.get(t.surface)?.id===t.lexemeId&&t.senseId===t.lexemeId+"-sense-1":t.supportId==="support:"+t.surface&&nonempty(s.support[t.surface]),"token reference");offset=t.end}assert(offset===cp.length-1,"token coverage");const k=key(q.stimulus);assert(!sentences.has(k),"duplicate sentence "+k);sentences.set(k,q.bank);}
 if(q.sourceSentence){const p=itemMap.get(q.sourceSentence);assert(p?.family===q.family&&p.bank==="practice","variant family");}
 }
 const checkKeys=new Set(checks.map(q=>key(q.stimulus)));for(const e of entries)assert(!checkKeys.has(key(e.example)),"check leaks in intro "+e.id);
 for(const q of extras){for(const x of q.kind==="grammar"?q.options:q.acceptedOrders.map(o=>o.join("")))assert(!checkKeys.has(key(x)),"check leaks in variant "+q.id);}
 const stats={entries:entries.length,isolatedWrittenCandidates:entries.filter(e=>e.isolatedCandidate).length,contextOnlyOrDeferred:entries.filter(e=>!e.isolatedCandidate).length,practiceSentences:practice.length,checkSentences:checks.length,grammar:extras.filter(q=>q.kind==="grammar").length,construction:extras.filter(q=>q.kind==="construction").length,recognition:recognition.length,items:items.length,constructions:constructions.length,audioDrafts:audio.length,reviewed:0};
 return {id:s.id,status:"draft",entries,support:Object.entries(s.support).map(([surface,gloss])=>({id:"support:"+surface,version:"1",surface,gloss,reviewStatus:"draft"})),constructions,items,audio,stats};
}
export {buildBank};
export function loadSource(){return JSON.parse(readFileSync(resolve(root,'content/starter_bank_source.json'),'utf8'));}
/** Orthographic membership only. No character semantics or automatic word knowledge inference. */
export function characterGraph(entries){
 const nodes=new Map(),edges=[];
 for(const e of entries){
  [...e.hanzi.normalize('NFC')].forEach((hanzi,position)=>{
   if(!/\p{Script=Han}/u.test(hanzi))throw Error('Non-Han character in starter lexeme '+e.id);
   const id='hanzi-'+hanzi.codePointAt(0).toString(16);
   if(!nodes.has(id))nodes.set(id,{id,hanzi,version:'1',status:'draft'});
   edges.push({id:e.id+'-char-'+position,characterId:id,lexemeId:e.id,senseId:e.senseId,position,relation:'written_component',status:'draft'});
  });
 }
 return {version:'1',status:'draft',characters:[...nodes.values()],edges};
}
export function compile(source){
 const b=buildBank(source),characters=characterGraph(b.entries);
 const release={id:b.id,status:'draft',targets:b.entries.map(e=>({id:e.id,isolated:e.isolatedCandidate,pairEligible:false})),introductions:Object.fromEntries(b.entries.map(e=>[e.id,{hanzi:e.hanzi,pinyin:e.pinyin,meaning:e.gloss,example:e.example,translation:e.translation}])),items:b.items.map(q=>({id:q.id,version:q.version,family:q.family,bank:q.bank,kind:q.kind,targetId:q.targetId,targetIds:q.targetIds,modality:'written',prompt:q.prompt??(q.kind==='recognition'?'Choose the meaning.':'What does this sentence mean?'),stimulus:q.stimulus,options:q.options,answer:q.answer,explanation:q.explanation,hints:q.hints,...(q.constructionId?{constructionId:q.constructionId}:{}),...(q.tiles?{tiles:q.tiles,acceptedOrders:q.acceptedOrders}:{}),contextWords:q.tokens?.filter(t=>t.supportId).map(t=>t.surface)??[]}))};
 const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
 const queue=[...b.entries.map(x=>['sense',x]),...b.support.map(x=>['support',x]),...b.constructions.map(x=>['construction',x]),...b.items.map(x=>['item',x]),...b.audio.map(x=>['audio',{...x,version:x.entityVersion}])].map(([type,entity])=>({entity_type:type,entity_id:entity.id,version:entity.version,sha256:hash(entity),status:'pending_review',reviewer:'',reviewed_at:'',reason:'',payload:JSON.stringify(entity)}));
 const cell=v=>'"'+String(v).replaceAll('"','""')+'"',columns=Object.keys(queue[0]);
 const queueCSV=[columns.map(cell).join(','),...queue.map(r=>columns.map(k=>cell(r[k])).join(','))].join('\n')+'\n';
 return {bank:b,characters,release,queueCSV,manifest:{id:b.id,status:'draft',sourceSha256:hash(source),releaseSha256:hash(release),stats:b.stats,characterNodes:characters.characters.length,characterEdges:characters.edges.length,characterGuideCoverage:{availableDraft:characters.characters.filter(c=>['他','她','书','听'].includes(c.hanzi)).length,total:characters.characters.length,status:'draft'},reviewQueueRows:queue.length,releaseEligible:false,blockers:['linguistic review','near-duplicate partition review','context-only progression','reviewed pair eligibility','approved audio and rights','release integration']}};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.includes('--require-approved'))throw Error('Draft bank is not release eligible; approval import not implemented');
 const out=compile(loadSource()),folder=resolve(root,'build/content');mkdirSync(folder,{recursive:true});
 for(const [name,value] of Object.entries({starter_bank_draft:out.bank,starter_character_graph:out.characters,starter_release_draft:out.release,starter_audio_manifest:out.bank.audio,starter_manifest:out.manifest}))writeFileSync(resolve(folder,name+'.json'),JSON.stringify(value,null,2)+'\n','utf8');
 writeFileSync(resolve(folder,'starter_review_queue.csv'),'\ufeff'+out.queueCSV,'utf8');
 console.log(JSON.stringify(out.manifest,null,2));
}
