import {classify,type Target,type Outcome} from './index.js';
export type Bank = 'probe' | 'practice' | 'check';
export interface ContextMeta {required:readonly string[];characters:readonly string[];grammar:readonly string[];group:string;scene:string;intent:string;entryOrder:number}
export interface Item { band?:number; context?:ContextMeta; kind?:'recognition'|'sentence'|'grammar'|'construction'; tiles?:readonly string[]; acceptedOrders?:readonly (readonly string[])[]; contextWords?:readonly string[]; constructionId?:string; targetIds?:readonly string[]; audioPath?:string; audioStatus?:'draft'|'approved'; id:string; version:string; family:string; bank:Bank; targetId:string; modality:'written'|'audio'; prompt:string; stimulus:string; options:readonly string[]; answer:number; explanation:string; hints:readonly string[]; voice?:'A'|'B'|'C'; recordingId?:string; }
export interface Intro {contextId?:number;hanzi:string;pinyin:string;meaning:string;example:string;translation:string;usageNote?:string}
export interface Release { starterLearning?:true; experiencePolicy?:'practical-v2'; learningPolicy?:'context-v2'; vocabulary?:Readonly<Record<string,{hanzi:string;meaning:string}>>; introductions?:Readonly<Record<string,Intro>>; lineageId:string; lineageVersion:number; compatibleFrom:number; journeys?:readonly import('./journeys.js').ExperienceJourney[]; id:string; status:'draft'|'approved'; targets:readonly Target[]; items:readonly Item[]; }
/** Original, deliberately tiny engineering fixtures; not linguistic approval. */
const targets = [ {id:'he',isolated:true,pairEligible:false}, {id:'she',isolated:true,pairEligible:false}, {id:'book',isolated:true,pairEligible:false}, {id:'listen',isolated:true,pairEligible:false}, {id:'today',isolated:true,pairEligible:true}, {id:'yesterday',isolated:true,pairEligible:true} ];
// 他/她, 书/输 and 听/厅 are homophones. Today/yesterday need audio probes, absent here.
const words = [['he','他','He / him','She / her','We / us','You'],['she','她','She / her','He / him','They','I / me'],['book','书','Book','Tea','Money','Water'],['listen','听','To listen','To write','To read','To eat'],['today','今天','Today','Yesterday','Tomorrow','Now'],['yesterday','昨天','Yesterday','Tomorrow','Today','Now']];
const wordsItems:Item[] = words.flatMap(([targetId,stimulus,...options])=> (['probe','practice'] as const).map(bank=>({id:`${bank}-${targetId}`,version:'2',family:`${bank}-${targetId}`,bank,targetId,kind:'recognition',modality:'written',prompt:'Choose the meaning.',stimulus,options,answer:0,explanation:`${stimulus} — ${options[0]}.`,hints:[]})));
const sentence = (id:string,bank:Bank,targetId:string,stimulus:string,options:string[],explanation:string,hints:string[]=[]):Item=>({id,version:'2',family:id,bank,targetId,kind:'sentence',modality:'written',prompt:'What does this sentence mean?',stimulus,options,answer:0,explanation,hints});
export const fixture:Release = {lineageId:'local-context-v2',lineageVersion:1,compatibleFrom:1,id:'local-draft-2',status:'draft',targets,items:[...wordsItems,
 {...sentence('p-book-1','practice','book','我在看书。',['I am reading a book.','I am writing a book.','I am drinking tea.','I am buying a book.'],'看书 means read a book.',['书 = book']),constructionId:'progressive',targetIds:['book']},
 {...sentence('p-listen-1','practice','listen','我在听音乐。',['I am listening to music.','I am reading a book.','I am playing music.','I am writing a song.'],'听音乐 means listen to music.',['听 = listen']),constructionId:'progressive',targetIds:['listen']},
 sentence('p-book-2','practice','book','她买了一本书。',['She bought a book.','She read a book.','He bought a book.','She bought two books.'],'一本书 means one book.',['一本 = one (book)']),
 {...sentence('p-listen-2','practice','listen','他在听老师说话。',['He is listening to the teacher speak.','She is listening to the teacher speak.','He is speaking to the teacher.','He is reading to the teacher.'],'听老师说话 means listen to the teacher speak.',['听 = listen']),constructionId:'progressive',targetIds:['listen']},
 sentence('c-book','check','book','他把书放在桌子上。',['He put the book on the table.','He put the book under the table.','She put the book on the table.','He took the book off the table.'],'放在桌子上 means put on the table.'),
 sentence('c-listen','check','listen','她没听见电话响。',['She did not hear the phone ring.','She heard the phone ring.','He did not hear the phone ring.','She did not answer the phone.'],'没听见 means did not hear.') ]};
export function validateRelease(r:Release,allowDraft=false):void {
 if(!r.id || (r.status!=='approved' && !(allowDraft && r.status==='draft'))) throw Error('Content is not approved');
 const targetIds=new Set(r.targets.map(t=>t.id)); if(targetIds.size!==r.targets.length) throw Error('Duplicate target');
 const ids=new Set<string>(),families=new Map<string,Bank>();
 for(const q of r.items){
  if(!q.id||!q.version||!q.family||ids.has(q.id)||!targetIds.has(q.targetId)||(q.kind==='construction'?q.options.length!==0:q.options.length!==4||q.options.some(o=>!o.trim())||new Set(q.options.map(o=>o.trim().toLowerCase())).size!==4)||!Number.isInteger(q.answer)||q.answer<0||q.answer>3)throw Error('Invalid item');
  if(families.has(q.family)&&families.get(q.family)!==q.bank)throw Error('Family crosses banks'); ids.add(q.id);families.set(q.family,q.bank);
  if(q.targetIds && (!q.targetIds.includes(q.targetId)||q.targetIds.some(id=>!targetIds.has(id))))throw Error('Invalid additional targets');
  if(q.kind==='construction'&&(!q.tiles||new Set(q.tiles).size!==q.tiles.length||!q.acceptedOrders?.length||q.acceptedOrders.some(a=>a.length!==q.tiles!.length-1||new Set(a).size!==a.length||a.some(t=>!q.tiles!.includes(t)))||q.modality!=='written'||q.bank!=='practice'))throw Error('Invalid guided construction');
  if(q.context){const c=q.context;if(r.learningPolicy!=='context-v2'||r.status!=='draft'||(q.kind!=='sentence'&&!(r.experiencePolicy==='practical-v2'&&q.kind==='construction'))||q.bank!=='practice'||q.modality!=='written'||!c.required.includes(q.targetId)||c.required.some(id=>!targetIds.has(id)||!r.vocabulary?.[id]||r.targets.find(t=>t.id===id)?.isolated)||new Set(c.required).size!==c.required.length||!c.characters.length||c.characters.some(ch=>!/^\p{Script=Han}$/u.test(ch))||!c.group||!c.scene||!c.intent||!Number.isInteger(c.entryOrder)||c.entryOrder<0||q.hints.length!==3)throw Error('Invalid contextual fixture');}
  if(q.kind==='recognition'&&q.hints.length)throw Error('Word hints prohibited');
  if(q.bank!=='practice'&&q.hints.length)throw Error('Probe hints prohibited');
  if(q.modality==='audio'&&(!q.recordingId||!q.voice||!['A','B','C'].includes(q.voice)||(q.bank==='practice'?q.voice==='C':q.voice!=='C')||(r.status==='approved'&&(q.audioStatus!=='approved'||!q.audioPath))))throw Error('Invalid recording role');
 }
}

export type Response=number|'not_sure'|'skipped'|'technical_failure'|readonly string[];
export function classifyItem(q:Item,response:Response):Outcome {
 if(q.kind==='construction' && Array.isArray(response)){
  if(!response.length||new Set(response).size!==response.length||response.some(t=>!q.tiles?.includes(t)))throw Error('Invalid tiles');
  return q.acceptedOrders?.some(a=>a.length===response.length&&a.every((t,i)=>t===response[i]))?'correct':'incorrect';
 }
 if(Array.isArray(response)||q.kind==='construction'&&typeof response==='number')throw Error('Wrong response format');
 return classify(response as number|'not_sure'|'skipped'|'technical_failure',q.answer);
}
export const answerText=(q:Item)=>q.kind==='construction'?q.acceptedOrders!.map(a=>a.join('')).join(' / '):q.options[q.answer];
// Separate development release; no old pinned item is changed in its original release.
const reveals:Record<string,readonly string[]>={
 'p-book-1':['我 = I; 书 = book; 看 = read here.','在 + verb describes an action in progress here.','I am reading a book.'],
 'p-listen-1':['听 = listen; 音乐 = music.','在 + 听 describes listening in progress here.','I am listening to music.'],
 'p-book-2':['她 = she; 买 = buy; 一本书 = one book.','买了 describes a completed purchase in this sentence.','She bought a book.'],
 'p-listen-2':['他 = he; 听 = listen; 老师 = teacher; 说话 = speak.','在 + 听 describes ongoing listening; 老师说话 is what he hears.','He is listening to the teacher speak.']};
const extra:Item[]=[
 { ...sentence('g-book','practice','book','Which sentence means “She did not read a book today”?',['她今天没看书。','她今天看书了。','她昨天没看书。','她今天没买书。'],'没看 describes the action not occurring in this context.',['今天 = today; 看书 = read a book.','Use 没 + 看 for the action not occurring.','她今天没看书。']),kind:'grammar',constructionId:'nonoccurrence'},
 {...sentence('g-listen','practice','listen','Which sentence means “He did not listen to music yesterday”?',['他昨天没听音乐。','他昨天听音乐了。','他今天没听音乐。','他昨天没看书。'],'昨天 sets yesterday; 没听 describes the action not occurring.',['昨天 = yesterday; 听音乐 = listen to music.','没 + 听 marks nonoccurrence in this sentence.','他昨天没听音乐。']),kind:'grammar',constructionId:'nonoccurrence'},
 {...sentence('b-book','practice','book','Build: She did not read a book today.',[],'Both draft candidate orders convey the intended meaning.',['她 = she; 今天 = today; 看书 = read a book.','Use 没 before 看书 here; time can precede or follow the subject.','她今天没看书 / 今天她没看书']),kind:'construction',constructionId:'nonoccurrence',tiles:['书','她','今天','不','看','没'],acceptedOrders:[['她','今天','没','看','书'],['今天','她','没','看','书']]},
 {...sentence('t-listen','practice','listen','我早上没听音乐。',['I did not listen to music this morning.','I listened to music this morning.','I did not listen to music last night.','I did not read a book this morning.'],'早上 sets the morning; 没听 describes not listening.',['早上 = morning; 听音乐 = listen to music.','没 + 听 describes an action that did not occur here.','I did not listen to music this morning.']),constructionId:'nonoccurrence'},
 {...sentence('t-book','practice','book','他昨晚没看书。',['He did not read a book last night.','He read a book last night.','He did not read a book this morning.','He did not buy a book last night.'],'昨晚 means last night; 没看 describes not reading.',['昨晚 = last night; 看书 = read a book.','没 + 看 marks nonoccurrence in this context.','He did not read a book last night.']),constructionId:'nonoccurrence'},
 {...sentence('b-listen','practice','listen','Build: He did not listen to music yesterday.',[],'Both candidate orders convey the intended meaning.',['他 = he; 昨天 = yesterday; 听音乐 = listen to music.','Use 没 before 听; the time can precede or follow the subject.','他昨天没听音乐 / 昨天他没听音乐']),kind:'construction',constructionId:'nonoccurrence',tiles:['音乐','他','昨天','不','听','没'],acceptedOrders:[['他','昨天','没','听','音乐'],['昨天','他','没','听','音乐']]}
];
export const identityRelease:Release={...fixture,lineageId:'local-context-v2',lineageVersion:1,compatibleFrom:1,id:'local-draft-3',introductions:{he:{hanzi:'他',pinyin:'tā',meaning:'he / him',example:'他在学校。',translation:'He is at school.'},she:{hanzi:'她',pinyin:'tā',meaning:'she / her',example:'她在家。',translation:'She is at home.'},book:{hanzi:'书',pinyin:'shū',meaning:'book',example:'这本书很好。',translation:'This book is very good.'},listen:{hanzi:'听',pinyin:'tīng',meaning:'to listen',example:'请听我说。',translation:'Please listen to me.'}},items:[...fixture.items.map(q=>({...q,version:'3',hints:reveals[q.id]??q.hints})),...extra.map(q=>({...q,version:'3'}))]};
// The sample is not in any scored bank, and it never creates an observation.
export const sampleChallenge={stimulus:'我昨天没去学校。',options:['I went to school yesterday.','I did not go to school yesterday.','I do not go to school every day.','I did not go to school today.'],answer:1,hints:['昨天 = yesterday; 学校 = school.','没 + 去 describes an action that did not occur here.','I did not go to school yesterday.']};

const bare=(t:string)=>t.replace(/[\s\p{P}]/gu,'');
/** Answer plus explanation for feedback, without repeating an explanation that already restates the answer and without a stray full stop after 。？！?!. */
export const joinAnswerExplanation=(answer:string,explanation?:string)=>{const a=answer.trim(),x=(explanation??'').trim();if(!x)return a;const core=a.replace(/[\s\p{P}]+$/u,'');const quoted=core&&new RegExp(`(^|[\\s\\p{P}])${core.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}([\\s\\p{P}]|$)`,'u').test(x);if(!a||bare(x)===bare(a)||quoted)return x;const sep=/[.?!…。？！]$/u.test(a)?' ':/\p{Script=Han}$/u.test(a)?(/^[\x00-\x7F]/.test(x)?'。 ':'。'):'. ';return a+sep+x;};
/** Learner-visible support levels (1-based). Word-by-word glosses and cues that simply state the answer are withheld:
 * support stays sentence-level and never replaces the learner's own retrieval (owner addendum; learning audit C1). */
const wordGloss=(h:string)=>/(^|;\s*)\S+ = /.test(h);
function normalizedCue(text:string){
 return text.toLowerCase().replace(/[。.!！?？]+$/u,'').trim();
}
export function cueLevels(q:Item):number[]{
 const answers=[...q.options,String(answerText(q))].map(normalizedCue);
 return q.hints.slice(0,3).flatMap((hint,index)=>{
   if(wordGloss(hint)||answers.includes(normalizedCue(hint)))return [];
   if(index===0&&/^\p{Script=Han}+\s+(\(.+?\) )?(means|is) /u.test(hint)&&q.hints[1]&&!answers.includes(normalizedCue(q.hints[1]))&&!wordGloss(q.hints[1]))return [];
   return [index+1];
 });
}
export const feedbackText=(q:Item)=>joinAnswerExplanation(answerText(q),q.explanation);

/** Render authored word glosses clearly, without changing the stored item definition. */
export function displayHint(hint:string,level:number):string{
 return level===0?hint.split(' · ').map(part=>part.replace(/^(\p{Script=Han}+) \((.*)\)$/u,'$1 — $2')).join(' · '):hint;
}
