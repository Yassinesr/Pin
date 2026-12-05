// Human attestations only. No publication or approval generation.
const need=(v,m)=>{if(!v)throw Error(m)};
const SHA=/^[0-9a-f]{64}$/;
const criteria={sense:["meaning","pronunciation","register","segmentation"],grammar:["meaning","scope","examples"],context:["naturalness","grammar","translation","sense-alignment","support-burden","intent"],dialogue:["coherence","speaker-intent","naturalness","translation","support-burden"]};
export function refinedQueue(source,bank,hash){
 need(source.id===bank.id&&bank.status==="draft","Draft identity mismatch");
 const rows=[],map=new Map();
 function add(kind,id,payload,keys=[]){
  const key=kind+":"+id;need(!map.has(key),"Duplicate review entry");
  const dependencies=keys.map(k=>{const q=map.get(k);need(q,"Missing review dependency");return {key:k,sha256:q.sha256};});
  const sha256=hash(JSON.stringify({schema:3,source:source.id,key,payload,dependencies,criteria:criteria[kind]}));need(SHA.test(sha256),"Invalid digest");
  const q={key,kind,id,payload,dependencies,criteria:criteria[kind],sha256};rows.push(q);map.set(key,q);
 }
 for(const s of source.senses)add("sense",s.id,s);
 for(const g of source.grammar)add("grammar",g.id,g);
 for(const c of bank.contexts)add("context",c.id,{context:c,frame:source.frames.find(f=>f.id===c.family)},[...c.required.map(s=>"sense:"+s),...c.grammar.map(g=>"grammar:"+g)]);
 for(const d of bank.dialogues)add("dialogue",d.id,d,d.turns.map(t=>"context:"+t.context.id));
 return rows;
}
export function checkRefinedReviews(queue,records,validateReviews){
 const initial=validateReviews(queue,records),rows=[],states=new Map();
 for(let i=0;i<queue.length;i++){
  const q=queue[i],r=initial.rows[i];need(q.key===r.key,"Review order mismatch");
  const blocked=q.dependencies.filter(d=>{const p=states.get(d.key);need(p&&p.sha256===d.sha256,"Invalid dependency order/digest");return p.state!=="review-attested";}).map(d=>d.key);
  const state=r.decision==="approved"?(blocked.length?"blocked":"review-attested"):r.state;
  const result={...r,state,blocked};states.set(q.key,result);rows.push(result);
 }
 return {status:"review-report-only",rows,counts:Object.fromEntries(["pending","rejected","blocked","review-attested"].map(s=>[s,rows.filter(r=>r.state===s).length]))};
}
