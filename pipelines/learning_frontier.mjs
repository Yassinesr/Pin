// Pure prototype: consumes reviewed original contexts and separate evidence, never raw subtitle text.
const known=(s,k,id)=>s[k]?.[id]==='demonstrated';
const unique=xs=>[...new Set(xs)];
export const FRONTIER_DEFAULTS=Object.freeze({maxNewCharacters:2,maxNewSenses:1,maxNewConstructions:1});
export function learningFrontier(graph,contexts,state,config=FRONTIER_DEFAULTS){
 for(const k of Object.keys(FRONTIER_DEFAULTS))if(!Number.isInteger(config[k])||config[k]<0)throw Error('Invalid support budget');
 const chars=new Map(graph.characters.map(c=>[c.id,c])),words=new Map(graph.words.map(w=>[w.id,w]));
 const candidates=[];
 for(const c of contexts){
  // Must be pre-authored, reviewed and practice-only. No live LLM generation.
  if(c.status!=='approved'||c.origin!=='original'||c.partition!=='practice'||!c.id||!c.senseIds?.length||!c.characterIds?.length||!Array.isArray(c.wordIds)||!Array.isArray(c.constructionIds))continue;
  if(c.characterIds.some(id=>!chars.has(id))||c.wordIds.some(id=>!words.has(id)))continue;
  const newCharacters=unique(c.characterIds.filter(id=>!known(state,'characters',id)));
  const newSenses=unique(c.senseIds.filter(id=>!known(state,'senses',id)));
  const newConstructions=unique(c.constructionIds.filter(id=>!known(state,'constructions',id)));
  if(newCharacters.length>config.maxNewCharacters||newSenses.length>config.maxNewSenses||newConstructions.length>config.maxNewConstructions)continue;
  const due=unique(c.senseIds.filter(id=>state.dueSenses?.includes(id))).length;
  const newness=newCharacters.length+newSenses.length+newConstructions.length;
  const utility=c.wordIds.reduce((n,id)=>n+Math.log1p(words.get(id).records??0),0)/Math.max(1,c.wordIds.length);
  // Provisional scoring: distinct support burdens, due work and context utility.
  const score=due*5+Math.min(newness,2)*2+utility-0.75*newCharacters.length-0.5*newConstructions.length;
  candidates.push({id:c.id,score,newCharacters,newSenses,newConstructions,due,mode:newness?'supported_learning':'application'});
 }
 return candidates.sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));
}
