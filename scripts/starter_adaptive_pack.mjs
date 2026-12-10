// Reuse the four already-existing unpaired written senses. Preserve the separately
// gated today/yesterday paired fixture; its written-only starter senses do not imply audio.
export const starterAliases={'starter-003':'he','starter-004':'she','starter-043':'listen','starter-075':'book'};
export function adaptiveStarterPack(source,compiled){
 const alias=id=>starterAliases[id]??id;
 const old=compiled.release;
 const remap=q=>({...q,version:'2',targetId:alias(q.targetId),targetIds:[...new Set(q.targetIds.map(alias))]});
 const items=old.items.filter(q=>!(q.kind==='recognition'&&Object.hasOwn(starterAliases,q.targetId))).map(remap);
 // All five sentences are original draft practice, not copied from subtitles or checks.
 const rows=[
 ['progress','starter-040','他 正在 喝 茶','He is drinking tea.',['He is drinking water.','She is drinking tea.','He drank coffee.'],'正在 makes the ongoing action explicit.'],
 ['classifier','starter-007','那 个 学生 在 看 书','That student is reading a book.',['This student is writing a book.','That teacher is reading a book.','That student is buying a book.'],'那个 identifies that one; 看书 here means reading.'],
 ['table','starter-075','桌子 上 有 书','There are books on the table.',['There are books under the table.','There is water on the table.','There are no books on the table.'],'桌子上 means on the table; 有 states existence, without specifying the number of books.'],
 ['they','starter-068','他们 在 家 喝 茶','They drink tea at home.',['We drink tea at home.','They drink coffee at home.','They drink tea at school.'],'他们 means they; 在家 locates the action.'],
 ['where','starter-047','你 在 哪里 学 中文','Where do you study Chinese?',['What do you study?','When do you study Chinese?','Who studies Chinese?'],'在哪里 asks at which place.']
 ];
 const entries=new Map(source.entries.map(e=>[e.hanzi,e]));
 for(const [name,primary,seg,correct,alts,note] of rows){
  const words=seg.split(' '),ids=[...new Set(words.flatMap(w=>entries.has(w)?[alias(entries.get(w).id)]:[]))],support=words.filter(w=>!entries.has(w));
  if(!ids.includes(alias(primary))||support.some(w=>!source.support[w]))throw Error('Missing support or target: '+name);
  const id='s1-practice-support-'+name;
  items.push({id,version:'1',family:id,bank:'practice',kind:'sentence',targetId:alias(primary),targetIds:ids,modality:'written',prompt:'What does this sentence mean?',stimulus:words.join('')+(correct.endsWith('?')?'？':'。'),options:[correct,...alts],answer:0,explanation:note,hints:[words.map(w=>w+' = '+(entries.get(w)?.gloss??source.support[w])).join('; '),note,correct],contextWords:support});
 }
 return {targets:old.targets.filter(t=>!Object.hasOwn(starterAliases,t.id)),items,introductions:Object.fromEntries(Object.entries(old.introductions).filter(([id])=>!Object.hasOwn(starterAliases,id)))};
}
