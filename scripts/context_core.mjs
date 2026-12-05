// Offline candidate generation only. Never activates content or asserts linguistic approval.
const fail=(message)=>{throw Error(message)};
const require=(condition,message)=>{if(!condition)fail(message)};
const unique=a=>[...new Set(a)];
const ID=/^[a-z][a-z0-9-]*$/;
const HAN=/^\p{Script=Han}+$/u;
const punctuation=new Set(["，","。","！","？","；","："]);
const validString=x=>typeof x==="string"&&x.trim().length>0;
const key=x=>x.normalize("NFC").replace(/[\p{P}\p{Z}\s]/gu,"");
const variants=(slots)=>Object.entries(slots).reduce((out,[name,slot])=>out.flatMap(binding=>slot.values.map(v=>({...binding,[name]:v}))),[{}]);
export function compileContexts(source) {
 require(source.status==="draft"&&validString(source.id),"Draft source required");
 const senses=new Map();
 for(const s of source.senses){
  require(ID.test(s.id)&&!senses.has(s.id)&&HAN.test(s.hanzi)&&validString(s.pinyin)&&validString(s.gloss)&&Array.isArray(s.roles)&&s.roles.every(r=>ID.test(r)),"Invalid sense");
  senses.set(s.id,s);
 }
 const ids=new Set(),sentences=new Set(),contexts=[];
 for(const f of source.frames){
  require(ID.test(f.id)&&!ids.has(f.id)&&ID.test(f.scene)&&ID.test(f.construction)&&validString(f.translation)&&Array.isArray(f.sequence)&&f.sequence.length&&Array.isArray(f.targets)&&f.targets.length&&punctuation.has(f.end),"Invalid frame");
  ids.add(f.id);
  const slots=f.slots??{};
  for(const [name,slot] of Object.entries(slots)){
   require(ID.test(name)&&ID.test(slot.role)&&Array.isArray(slot.values)&&slot.values.length&&f.sequence.includes("$"+name),"Invalid slot");
   require(unique(slot.values.map(v=>v.sense)).length===slot.values.length,"Duplicate slot values");
   for(const v of slot.values)require(senses.get(v.sense)?.roles.includes(slot.role)&&validString(v.english)&&!/[{}]/.test(v.english),"Incompatible slot value");
  }
  const placeholders=[...f.translation.matchAll(/\{([a-z][a-z0-9-]*)\}/g)].map(m=>m[1]);
  require(unique(placeholders).length===Object.keys(slots).length&&placeholders.every(p=>Object.hasOwn(slots,p)),"Translation slot mismatch");
  for(const part of f.sequence)require(punctuation.has(part)||senses.has(part)||typeof part==="string"&&part.startsWith("$")&&Object.hasOwn(slots,part.slice(1)),"Unregistered token");
  require(f.targets.every(t=>f.sequence.includes(t)&&!punctuation.has(t)),"Target not present");
  const size=Object.values(slots).reduce((n,s)=>n*s.values.length,1);
  require(size<=200,"Frame expansion exceeds draft limit");
  for(const binding of variants(slots)){
   const resolve=t=>t.startsWith("$")?binding[t.slice(1)].sense:t;
   const tokens=f.sequence.map(t=>punctuation.has(t)?{text:t,sense:null}:{text:senses.get(resolve(t)).hanzi,sense:resolve(t)});
   const text=tokens.map(t=>t.text).join("")+f.end;
   const normalized=key(text);
   require(!sentences.has(normalized),"Duplicate sentence");
   sentences.add(normalized);
   const translation=f.translation.replace(/\{([a-z][a-z0-9-]*)\}/g,(_,n)=>binding[n].english);
   require(!/[{}]/.test(translation),"Unresolved translation");
   const required=unique(tokens.filter(t=>t.sense!==null).map(t=>t.sense));
   const characters=unique([...tokens.map(t=>t.sense!==null?t.text:"").join("")]);
   const targetIds=unique(f.targets.map(resolve));
   const id=f.id+Object.entries(binding).map(([k,v])=>"--"+k+"-"+v.sense).join("");
   contexts.push({id,family:f.id,scene:f.scene,construction:f.construction,bank:"practice",status:"draft",text,translation,tokens:[...tokens,{text:f.end,sense:null}],targetIds,required,characters,wordTokens:tokens.filter(t=>t.sense!==null).length});
  }
 }
 const coverage=source.senses.map(s=>{const matches=contexts.filter(c=>c.targetIds.includes(s.id));return {sense:s.id,variants:matches.length,families:unique(matches.map(c=>c.family)).length,scenes:unique(matches.map(c=>c.scene)).length};});
 return {id:source.id,status:"draft",contexts,coverage};
}
export function contextBurden(context,learner){
 const unfamiliarSenses=context.required.filter(s=>!learner.senses.has(s));
 const unfamiliarCharacters=context.characters.filter(c=>!learner.characters.has(c));
 const unfamiliarGrammar=learner.constructions.has(context.construction)?[]:[context.construction];
 return {unfamiliarSenses,unfamiliarCharacters,unfamiliarGrammar,wordTokens:context.wordTokens};
}
// Eligibility for supported practice demonstrations only; not an assessment or calibrated difficulty model.
export function reachableContexts(bank,learner,budget){
 require(["senses","characters","grammar"].every(k=>Number.isInteger(budget[k])&&budget[k]>=0),"Invalid support budget");
 return bank.contexts.map(context=>({context,burden:contextBurden(context,learner)})).filter(({burden:b})=>b.unfamiliarSenses.length<=budget.senses&&b.unfamiliarCharacters.length<=budget.characters&&b.unfamiliarGrammar.length<=budget.grammar).sort((a,b)=>a.burden.unfamiliarSenses.length-b.burden.unfamiliarSenses.length||a.burden.unfamiliarCharacters.length-b.burden.unfamiliarCharacters.length||a.context.wordTokens-b.context.wordTokens||(a.context.id<b.context.id?-1:1));
}
