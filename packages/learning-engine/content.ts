import type { Target } from './index.js';
export type Bank = 'probe' | 'practice' | 'check';
export interface Item { kind?:'recognition'|'sentence'; constructionId?:string; targetIds?:readonly string[]; audioPath?:string; audioStatus?:'draft'|'approved'; id:string; version:string; family:string; bank:Bank; targetId:string; modality:'written'|'audio'; prompt:string; stimulus:string; options:readonly string[]; answer:number; explanation:string; hints:readonly string[]; voice?:'A'|'B'|'C'; recordingId?:string; }
export interface Release { id:string; status:'draft'|'approved'; targets:readonly Target[]; items:readonly Item[]; }
/** Original, deliberately tiny engineering fixtures; not linguistic approval. */
const targets = [ {id:'he',isolated:true,pairEligible:false}, {id:'she',isolated:true,pairEligible:false}, {id:'book',isolated:true,pairEligible:false}, {id:'listen',isolated:true,pairEligible:false}, {id:'today',isolated:true,pairEligible:true}, {id:'yesterday',isolated:true,pairEligible:true} ];
// 他/她, 书/输 and 听/厅 are homophones. Today/yesterday need audio probes, absent here.
const words = [['he','他','He / him','She / her','We / us','You'],['she','她','She / her','He / him','They','I / me'],['book','书','Book','Tea','Money','Water'],['listen','听','To listen','To write','To read','To eat'],['today','今天','Today','Yesterday','Tomorrow','Now'],['yesterday','昨天','Yesterday','Tomorrow','Today','Now']];
const wordsItems:Item[] = words.flatMap(([targetId,stimulus,...options])=> (['probe','practice'] as const).map(bank=>({id:`${bank}-${targetId}`,version:'2',family:`${bank}-${targetId}`,bank,targetId,kind:'recognition',modality:'written',prompt:'Choose the meaning.',stimulus,options,answer:0,explanation:`${stimulus} — ${options[0]}.`,hints:[]})));
const sentence = (id:string,bank:Bank,targetId:string,stimulus:string,options:string[],explanation:string,hints:string[]=[]):Item=>({id,version:'2',family:id,bank,targetId,kind:'sentence',modality:'written',prompt:'What does this sentence mean?',stimulus,options,answer:0,explanation,hints});
export const fixture:Release = {id:'local-draft-2',status:'draft',targets,items:[...wordsItems,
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
  if(!q.id||!q.version||!q.family||ids.has(q.id)||!targetIds.has(q.targetId)||q.options.length!==4||q.options.some(o=>!o.trim())||new Set(q.options.map(o=>o.trim().toLowerCase())).size!==4||!Number.isInteger(q.answer)||q.answer<0||q.answer>3)throw Error('Invalid item');
  if(families.has(q.family)&&families.get(q.family)!==q.bank)throw Error('Family crosses banks'); ids.add(q.id);families.set(q.family,q.bank);
  if(q.targetIds && (!q.targetIds.includes(q.targetId)||q.targetIds.some(id=>!targetIds.has(id))))throw Error('Invalid additional targets');
  if(q.kind==='recognition'&&q.hints.length)throw Error('Word hints prohibited');
  if(q.bank!=='practice'&&q.hints.length)throw Error('Probe hints prohibited');
  if(q.modality==='audio'&&(!q.recordingId||!q.voice||!['A','B','C'].includes(q.voice)||(q.bank==='practice'?q.voice==='C':q.voice!=='C')||(r.status==='approved'&&(q.audioStatus!=='approved'||!q.audioPath))))throw Error('Invalid recording role');
 }
}
