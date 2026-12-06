// Draft context frontier. Familiar exposure is support-planning only, never mastery.
import type {Item} from './content.js';
export interface ContextEvidence {itemId:string;familyId:string;outcome:string;hintLevel:number;}
export function chooseContext(items:readonly Item[],observations:readonly ContextEvidence[],introduced:readonly string[],exposures:readonly string[],usedIds:readonly string[],previousId?:string):Item|undefined {
 const seen=new Set(exposures),used=new Set(usedIds),familiar=new Set(introduced),forms=new Set<string>(),grammars=new Set<string>();
 const byId=new Map(items.map(q=>[q.id,q]));
 for(const e of observations){const q=byId.get(e.itemId);if(!q?.context||e.outcome!=='correct')continue;for(const id of q.context.required)familiar.add(id);for(const ch of q.context.characters)forms.add(ch);for(const g of q.context.grammar)grammars.add(g);}
 const previous=previousId?byId.get(previousId):undefined;
 const recent=observations.at(-1);const repair=recent&&recent.itemId===previousId&&(recent.outcome!=='correct'||recent.hintLevel>0);
 const candidates=items.filter(q=>q.bank==='practice'&&q.modality==='written'&&q.context&&!used.has(q.id)).map(q=>{
  const c=q.context!,newSenses=c.required.filter(x=>!familiar.has(x)).length,newChars=c.characters.filter(x=>!forms.has(x)).length,newGrammar=c.grammar.filter(x=>!grammars.has(x)).length;
  const shared=previous?.context?c.required.filter(x=>previous.context!.required.includes(x)).length:0;
  const different=previous?.context?.group!==c.group;
  const novelty=!seen.has(q.family);
  return {q,newSenses,newChars,newGrammar,shared,different,novelty,score:Number(novelty)*8+Number(different&&shared>0)*4+Math.min(shared,3)+Number(repair&&shared>0)*3};
 }).filter(x=>x.newSenses<=2&&x.newChars<=5&&x.newGrammar<=1&&(!previous?.context||x.different));
 candidates.sort((a,b)=>b.score-a.score||a.newSenses-b.newSenses||a.newGrammar-b.newGrammar||a.q.context!.entryOrder-b.q.context!.entryOrder||a.newChars-b.newChars);
 return candidates.find(x=>x.novelty)?.q??(repair?candidates.find(x=>x.shared>0)?.q:undefined);
}
