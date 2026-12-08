// Draft-only content planning. No runtime scoring or claims of linguistic validity.
const need=(v,m)=>{if(!v)throw Error(m)};
const unique=x=>[...new Set(x)];
const ID=/^[a-z][a-z0-9-]*$/;
const str=x=>typeof x==="string"&&x.trim().length>0;
const order=(a,b)=>a<b?-1:a>b?1:0;
export function refineBank(source,base){
 need(base.status==="draft"&&source.id===base.id,"Draft bank required");
 const grammars=new Map();
 for(const g of source.grammar){need(ID.test(g.id)&&!grammars.has(g.id)&&str(g.description),"Invalid grammar entry");grammars.set(g.id,g);}
 const frames=new Map(source.frames.map(f=>[f.id,f]));
 for(const f of source.frames)need(ID.test(f.intent)&&ID.test(f.diversityGroup)&&Array.isArray(f.grammar)&&unique(f.grammar).length===f.grammar.length&&f.grammar.every(g=>grammars.has(g)),"Invalid frame metadata");
 const contexts=base.contexts.map(c=>{const f=frames.get(c.family);return {...c,intent:f.intent,diversityGroup:f.diversityGroup,grammar:f.grammar,characterTokens:c.tokens.filter(t=>t.sense!==null).reduce((n,t)=>n+[...t.text].length,0),clauseSegments:1+c.tokens.filter(t=>t.text==="，"||t.text==="；").length};});
 const byId=new Map(contexts.map(c=>[c.id,c]));const seen=new Set();
 const dialogues=source.dialogues.map(d=>{
  need(ID.test(d.id)&&!seen.has(d.id)&&ID.test(d.scene)&&ID.test(d.intent)&&Array.isArray(d.turns)&&d.turns.length>=2&&d.turns.length<=8,"Invalid dialogue");seen.add(d.id);
  need(d.turns.every((t,i)=>["A","B"].includes(t.speaker)&&byId.has(t.context)&&(i===0||t.speaker!==d.turns[i-1].speaker)),"Invalid dialogue turn");
  need(unique(d.turns.map(t=>t.context)).length===d.turns.length,"Repeated dialogue turn");
  const turns=d.turns.map(t=>({speaker:t.speaker,context:byId.get(t.context)}));const cs=turns.map(t=>t.context);
  return {id:d.id,scene:d.scene,intent:d.intent,status:"draft",bank:"practice",turns,sourceFamilies:unique(cs.map(c=>c.family)),diversityGroups:unique(cs.map(c=>c.diversityGroup)),required:unique(cs.flatMap(c=>c.required)),characters:unique(cs.flatMap(c=>c.characters)),grammar:unique(cs.flatMap(c=>c.grammar)),wordTokens:cs.reduce((n,c)=>n+c.wordTokens,0),characterTokens:cs.reduce((n,c)=>n+c.characterTokens,0),clauseSegments:cs.reduce((n,c)=>n+c.clauseSegments,0)};
 });
 const coverage=source.senses.map(s=>{const target=contexts.filter(c=>c.targetIds.includes(s.id)),support=contexts.filter(c=>c.required.includes(s.id)&&!c.targetIds.includes(s.id));return {sense:s.id,targetVariants:target.length,supportVariants:support.length,targetFamilies:unique(target.map(c=>c.family)).length,diversityGroups:unique(target.map(c=>c.diversityGroup)).length,scenes:unique(target.map(c=>c.scene)).length,intents:unique(target.map(c=>c.intent)).length,needsTarget:target.length===0,needsDiversity:unique(target.map(c=>c.diversityGroup)).length<3};});
 return {...base,contexts,dialogues,coverage,grammar:source.grammar,limitations:["Authored diversity groups are conservative labels, not proof of transfer","Clause segments are punctuation-based, not syntactic parses","Draft only; no corpus ranking or validated difficulty"]};
}
export function burden(item,learner,modality="written"){
 need(["written","audio"].includes(modality),"Invalid modality");
 const known=learner[modality];need(known?.senses instanceof Set&&known?.grammar instanceof Set&&learner.characters instanceof Set,"Explicit modality knowledge required");
 const unknownSenses=item.required.filter(s=>!known.senses.has(s));
 const unknownCharacters=modality==="written"?item.characters.filter(c=>!learner.characters.has(c)):[];
 const unknownGrammar=item.grammar.filter(g=>!known.grammar.has(g));
 return {unknownSenses,unknownCharacters,unknownGrammar,wordTokens:item.wordTokens,clauseSegments:item.clauseSegments};
}
export function selectPractice(bank,learner,{target,modality="written",budget,limit=3,usedGroups=[]}){
 need(str(target)&&Number.isInteger(limit)&&limit>0&&limit<=24,"Invalid selection request");
 need(["senses","characters","grammar","wordTokens","clauseSegments"].every(k=>Number.isInteger(budget?.[k])&&budget[k]>=0),"Explicit support limits required");
 need(Array.isArray(usedGroups),"Invalid previous groups");
 const seen=new Set(usedGroups);
 const candidates=bank.contexts.filter(c=>c.targetIds.includes(target)&&c.status==="draft"&&c.bank==="practice").map(c=>({context:c,burden:burden(c,learner,modality)})).filter(({burden:b})=>b.unknownSenses.length<=budget.senses&&b.unknownCharacters.length<=budget.characters&&b.unknownGrammar.length<=budget.grammar&&b.wordTokens<=budget.wordTokens&&b.clauseSegments<=budget.clauseSegments).sort((a,b)=>a.burden.unknownSenses.length-b.burden.unknownSenses.length||a.burden.unknownGrammar.length-b.burden.unknownGrammar.length||a.burden.unknownCharacters.length-b.burden.unknownCharacters.length||a.context.wordTokens-b.context.wordTokens||order(a.context.id,b.context.id));
 const selected=[];
 for(const c of candidates){if(seen.has(c.context.diversityGroup))continue;selected.push(c);seen.add(c.context.diversityGroup);if(selected.length===limit)break;}
 return {status:"draft-selection-only",selected,eligible:candidates.length,shortfall:limit-selected.length,modality};
}
