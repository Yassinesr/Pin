// Review records are human-supplied attestations; this module never creates approval or publishes content.
const need=(x,m)=>{if(!x)throw Error(m)};
const text=x=>typeof x==="string"&&x.trim().length>0;
const SHA=/^[0-9a-f]{64}$/;
const criteria={sense:["meaning","pronunciation","register","segmentation"],context:["naturalness","grammar","translation","sense-alignment","support-burden"]};
export function buildQueue(source,bank,hash){
 need(source.id===bank.id&&source.status==="draft"&&bank.status==="draft","Draft identity mismatch");
 const entry=(kind,id,payload,dependencies=[])=>{const key=kind+":"+id;const sha256=hash(JSON.stringify({schema:1,source:source.id,key,payload,dependencies,criteria:criteria[kind]}));need(SHA.test(sha256),"Invalid review digest");return {key,kind,id,sha256,criteria:criteria[kind],dependencies,payload};};
 const senses=source.senses.map(s=>entry("sense",s.id,s));
 const senseMap=new Map(senses.map(s=>[s.id,s]));
 const contexts=bank.contexts.map(c=>entry("context",c.id,{context:c,frame:source.frames.find(f=>f.id===c.family)},c.required.map(id=>{const s=senseMap.get(id);need(s,"Unknown sense dependency");return {key:s.key,sha256:s.sha256};})));
 return [...senses,...contexts];
}
export function validateReviews(queue,records){
 need(Array.isArray(queue)&&Array.isArray(records),"Invalid review data");
 const byKey=new Map(queue.map(q=>[q.key,q]));need(byKey.size===queue.length,"Duplicate queue key");
 const found=new Map();
 for(const r of records){
  const q=byKey.get(r.key);
  need(q&&!found.has(r.key),"Unknown or duplicate review key");
  need(r.sha256===q.sha256,"Stale review");
  need(["approved","rejected"].includes(r.decision)&&text(r.reviewer)&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&!Number.isNaN(Date.parse(r.date+"T00:00:00Z"))&&new Date(r.date+"T00:00:00Z").toISOString().slice(0,10)===r.date&&text(r.notes),"Invalid review attestation");
  if(r.decision==="approved")need(r.checks&&q.criteria.every(c=>r.checks[c]===true),"Incomplete approval checklist");
  found.set(r.key,r);
 }
 const rows=queue.map(q=>{const r=found.get(q.key);const blocked=q.dependencies.filter(d=>{const dep=found.get(d.key);return !dep||dep.sha256!==d.sha256||dep.decision!=="approved";}).map(d=>d.key);
  return {key:q.key,sha256:q.sha256,decision:r?.decision??"pending",state:!r?"pending":r.decision==="rejected"?"rejected":blocked.length?"blocked":"review-attested",blocked};});
 return {status:"review-report-only",rows,counts:Object.fromEntries(["pending","rejected","blocked","review-attested"].map(s=>[s,rows.filter(r=>r.state===s).length]))};
}
