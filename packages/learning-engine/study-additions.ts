// Learning audit 2026-12-11, changes C3 (use, not only recognition) and C4 (listening placeholders).
// Draft content authored from existing practice sentences and vocabulary only. Native review pending.
// C3: English → Chinese "choose the sentence" (minimal-pair distractors) and guided tile building.
// C4: listening items in two practice voices (A, B: multi-talker exposure). They stay hidden until a recording is
//     approved in audio-approved.generated.ts (run `npm run audio:approve` after adding files to apps/web/audio/).
import type {Item,Release} from './content.js';
import type {Target} from './index.js';
import {APPROVED_RECORDINGS} from './audio-approved.generated.js';

type Choose={source:string;en:string;options:readonly [string,string,string,string];hints:readonly [string,string]};
type Build={source:string;en:string;order:readonly string[];alt?:readonly string[];extra:string;hints:readonly [string,string]};
type Tone={id:string;target:string;family:string;heard:string;options:readonly [string,string,string,string];explanation:string};

// Correct answer is always options[0] here; position is rotated when items are built.
export const CHOOSE:readonly Choose[]=[
 {source:'s1-practice-001',en:'I want to drink tea.',options:['我想喝茶。','我想喝水。','我不喝茶。','你想喝茶。'],hints:['想 before a verb says what someone wants to do.','The speaker is talking about themselves and a hot drink.']},
 {source:'s1-practice-003',en:'He is a student.',options:['他是学生。','她是学生。','他是老师。','他有学生。'],hints:['是 links a person to what they are.','Check who it is about, then what they are.']},
 {source:'s1-practice-004',en:'She is at the hospital.',options:['她在医院。','她在学校。','他在医院。','她去医院。'],hints:['在 + place says where someone is right now.','She is already there, not on the way.']},
 {source:'s1-practice-005',en:'We want to go home.',options:['我们想回家。','我们回家了。','我想回家。','我们不想回家。'],hints:['想 + verb is a wish, not something that already happened.','More than one person is speaking.']},
 {source:'s1-practice-006',en:'This is tea.',options:['这是茶。','那是茶。','这是水。','这有茶。'],hints:['这 points to something near; 那 to something farther away.','The drink is right here.']},
 {source:'s1-practice-007',en:'That is a school.',options:['那是学校。','这是学校。','那是医院。','那在学校。'],hints:['那 points to something farther away.','The building is over there, and it is a place to study.']},
 {source:'s1-practice-008',en:'Which book are you reading?',options:['你看哪本书？','你买哪本书？','你有几本书？','你看这本书吗？'],hints:['哪 + measure word asks “which one”.','The question is about reading, not buying or counting.']},
 {source:'s1-practice-009',en:'What are you buying?',options:['你买什么？','你吃什么？','谁买东西？','你买水吗？'],hints:['什么 at the end asks “what”.','The person is shopping.']},
 {source:'s1-practice-010',en:'Who is drinking coffee?',options:['谁喝咖啡？','谁喝茶？','你喝咖啡吗？','他喝咖啡。'],hints:['谁 takes the place of the person you are asking about.','It is a question about a person, and the drink is coffee.']},
 {source:'s1-practice-011',en:'How is he getting home?',options:['他怎么回家？','他回家了吗？','他怎么去学校？','谁回家？'],hints:['怎么 before a verb asks “how”.','The question is about the way home.']},
 {source:'s1-practice-012',en:'How much money do you have?',options:['你有多少钱？','你有钱吗？','你有几本书？','他有多少钱？'],hints:['多少 asks “how much” or “how many”.','The question is about an amount of money.']},
 {source:'s1-practice-013',en:'How many books do you have?',options:['你有几本书？','你看哪本书？','你有书吗？','我有几本书。'],hints:['几 + measure word asks “how many” for a small number.','It is a question to “you”.']},
 {source:'s1-practice-014',en:'She is a teacher.',options:['她是老师。','她是学生。','他是老师。','她找老师。'],hints:['是 links a person to what they are.','She teaches.']},
 {source:'s1-practice-015',en:'I have money.',options:['我有钱。','我没有钱。','你有钱。','我有书。'],hints:['有 means to have; 没有 means not to have.','A positive statement about the speaker.']},
 {source:'s1-practice-016',en:'The friend is at home.',options:['朋友在家。','朋友回家。','朋友在学校。','老师在家。'],hints:['在 + place says where someone is.','The friend is already home.']},
 {source:'s1-practice-017',en:'I do not eat breakfast.',options:['我不吃早饭。','我没吃早饭。','我吃早饭。','我不做早饭。'],hints:['不 describes a habit or choice; 没 says it did not happen.','This is about what the speaker usually does.']},
 {source:'s1-practice-021',en:'Are you a teacher?',options:['你是老师吗？','你是老师。','他是老师吗？','你是学生吗？'],hints:['吗 at the end turns a statement into a yes/no question.','You are asking the person in front of you.']},
 {source:'s1-practice-025',en:'He and I are both students.',options:['我和他都是学生。','我和他都是老师。','我和她都是学生。','我是学生，他是老师。'],hints:['和 joins two people; 都 means both or all.','Both of them are the same thing.']},
 {source:'s1-practice-027',en:'I would like water.',options:['我要水。','我要茶。','我喝水。','你要水。'],hints:['要 + thing is a polite way to ask for it.','You are asking for something to drink, not drinking it.']},
 {source:'s1-practice-029',en:'She can come today.',options:['她今天能来。','她明天能来。','她今天不能来。','她今天来了。'],hints:['能 + verb says someone is able to do it.','It is about today, and it is possible.']},
 {source:'s1-practice-030',en:'May I wait here?',options:['我可以在这里等吗？','我可以在这里吃饭吗？','我在这里等。','你可以在这里等吗？'],hints:['可以 … 吗 asks for permission.','You are asking whether you may stay and wait.']},
 {source:'s1-practice-031',en:'I like fruit.',options:['我喜欢水果。','我买水果。','我不喜欢水果。','我喜欢茶。'],hints:['喜欢 + thing says what you like.','A positive statement about food.']},
 {source:'s1-practice-032',en:'I know his name.',options:['我知道他的名字。','我知道她的名字。','他知道我的名字。','我写他的名字。'],hints:['知道 means to know a fact; 的 shows whose it is.','The speaker knows; the name belongs to him.']},
 {source:'s1-practice-034',en:'I understand what you mean.',options:['我明白你的意思。','你明白我的意思。','我不明白你的意思。','我明白他的意思。'],hints:['明白 means to understand.','The speaker understands the listener.']},
 {source:'s1-practice-036',en:'We are going to the hospital tomorrow.',options:['我们明天去医院。','我们今天去医院。','我们明天去学校。','我们昨天去了医院。'],hints:['The time word comes before the verb.','A plan for tomorrow.']},
 {source:'s1-practice-040',en:'We drink coffee.',options:['我们喝咖啡。','我们喝茶。','我们买咖啡。','他们喝咖啡。'],hints:['我们 is “we”; 他们 is “they”.','The speaker is part of the group.']},
 {source:'s1-practice-042',en:'I read books in the evening.',options:['我晚上看书。','我早上看书。','我晚上听音乐。','他晚上看书。'],hints:['A time word like 晚上 usually comes before the verb.','A habit at the end of the day.']},
 {source:'s1-practice-051',en:'She gives me water.',options:['她给我水。','我给她水。','她给我茶。','她喝水。'],hints:['给 + person + thing: who receives comes right after 给.','She is the giver; the speaker receives.']},
 {source:'s1-practice-057',en:'I drink water in the morning.',options:['我早上喝水。','我晚上喝水。','我早上喝茶。','我早上不喝水。'],hints:['早上 is the start of the day.','A positive habit with a plain drink.']},
 {source:'s1-practice-063',en:'The teacher is waiting for me.',options:['老师在等我。','我在等老师。','老师在找我。','老师不等我。'],hints:['在 + verb describes something happening now.','The teacher does the waiting.']},
 {source:'s1-practice-069',en:'I do not buy coffee.',options:['我不买咖啡。','我没买咖啡。','我买咖啡。','我不喝咖啡。'],hints:['不 describes a habit or choice.','This is about buying, as a general habit.']},
 {source:'s1-practice-074',en:'He has no money.',options:['他没有钱。','他有钱。','他没有书。','我没有钱。'],hints:['没有 means not to have.','It is about him and money.']},
 {source:'s1-practice-080',en:'I have very little money.',options:['我的钱很少。','我的钱很多。','他的钱很少。','我的书很少。'],hints:['很 + adjective describes the amount.','There is not much of it, and it is the speaker’s.']},
];

export const BUILD:readonly Build[]=[
 {source:'s1-practice-001',en:'I want to drink tea.',order:['我','想','喝','茶'],extra:'不',hints:['Who, then 想, then the action.','想 comes right before the verb.']},
 {source:'s1-practice-005',en:'We want to go home.',order:['我们','想','回家'],extra:'了',hints:['Who, then 想, then where you want to go.','A wish, not something finished.']},
 {source:'s1-practice-015',en:'I have money.',order:['我','有','钱'],extra:'没',hints:['Who, then 有, then the thing.','This one is positive.']},
 {source:'s1-practice-017',en:'I do not eat breakfast.',order:['我','不','吃','早饭'],extra:'没',hints:['A habit uses 不 before the verb.','Who, then 不, then the action and the meal.']},
 {source:'s1-practice-021',en:'Are you a teacher?',order:['你','是','老师','吗'],extra:'谁',hints:['Make a statement, then add 吗.','吗 goes at the very end.']},
 {source:'s1-practice-027',en:'I would like water.',order:['我','要','水'],extra:'喝',hints:['Who, then 要, then the thing you are asking for.','Three pieces are enough.']},
 {source:'s1-practice-029',en:'She can come today.',order:['她','今天','能','来'],alt:['今天','她','能','来'],extra:'不',hints:['The time can go before or after the person.','能 comes right before the verb.']},
 {source:'s1-practice-030',en:'May I wait here?',order:['我','可以','在','这里','等','吗'],extra:'你',hints:['Who, then 可以, then where, then the action, then 吗.','You are asking about yourself.']},
 {source:'s1-practice-031',en:'I like fruit.',order:['我','喜欢','水果'],extra:'不',hints:['Who, then 喜欢, then the thing.','This one is positive.']},
 {source:'s1-practice-036',en:'We are going to the hospital tomorrow.',order:['我们','明天','去','医院'],alt:['明天','我们','去','医院'],extra:'了',hints:['The time can go before or after the people.','It has not happened yet.']},
 {source:'s1-practice-040',en:'We drink coffee.',order:['我们','喝','咖啡'],extra:'茶',hints:['Who, then the action, then the drink.','Choose the drink carefully.']},
 {source:'s1-practice-042',en:'I read books in the evening.',order:['我','晚上','看','书'],alt:['晚上','我','看','书'],extra:'没',hints:['The time can go before or after the person.','A habit needs no 没.']},
 {source:'s1-practice-051',en:'She gives me water.',order:['她','给','我','水'],extra:'喝',hints:['Giver, then 给, then who receives, then the thing.','She is the giver.']},
 {source:'s1-practice-057',en:'I drink water in the morning.',order:['我','早上','喝','水'],alt:['早上','我','喝','水'],extra:'茶',hints:['The time can go before or after the person.','Choose the drink carefully.']},
 {source:'s1-practice-062',en:'I am going to the hospital today.',order:['我','今天','去','医院'],alt:['今天','我','去','医院'],extra:'了',hints:['The time can go before or after the person.','It is still today’s plan.']},
 {source:'s1-practice-063',en:'The teacher is waiting for me.',order:['老师','在','等','我'],extra:'不',hints:['在 before a verb: it is happening now.','The teacher does the waiting.']},
 {source:'s1-practice-069',en:'I do not buy coffee.',order:['我','不','买','咖啡'],extra:'没',hints:['A habit or choice uses 不.','Who, then 不, then the action.']},
 {source:'s1-practice-074',en:'He has no money.',order:['他','没有','钱'],extra:'不',hints:['To not have uses 没有, never 不有.','Three pieces are enough.']},
];

/** Sentences to record for listening practice, in two voices each. */
export const LISTEN:readonly string[]=['s1-practice-001','s1-practice-004','s1-practice-005','s1-practice-009','s1-practice-010','s1-practice-012','s1-practice-015','s1-practice-017','s1-practice-018','s1-practice-021','s1-practice-027','s1-practice-029','s1-practice-030','s1-practice-031','s1-practice-036','s1-practice-042','s1-practice-051','s1-practice-057','s1-practice-063','s1-practice-074'];

/** Tone and sound contrasts: the options differ in one syllable (mǎi/mài, shuǐ/shuì). */
export const TONES:readonly Tone[]=[
 {id:'tone-mai-book',target:'starter-055',family:'s1-practice-055',heard:'我想买书。',options:['我想买书。','我想卖书。','我想看书。','我想读书。'],explanation:'买 mǎi (third tone) means buy; 卖 mài (fourth tone) means sell.'},
 {id:'tone-shui-want',target:'starter-027',family:'s1-practice-027',heard:'我要水。',options:['我要水。','我要睡。','我要书。','我要茶。'],explanation:'水 shuǐ (third tone) is water; 睡 shuì (fourth tone) is sleep.'},
 {id:'tone-mai-fruit',target:'starter-019',family:'s1-practice-019',heard:'他卖了水果。',options:['他卖了水果。','他买了水果。','他买了书。','他吃了水果。'],explanation:'卖 mài (fourth tone, falling) means sell; 买 mǎi (third tone, dipping) means buy.'},
];

const rotate=<T,>(xs:readonly T[],k:number):{options:T[];answer:number}=>{const n=xs.length,shift=k%n;const options=xs.map((_,i)=>xs[(i+shift)%n]);return {options,answer:(n-shift)%n};};
export const audioFile=(id:string)=>APPROVED_RECORDINGS[id]?.file??`audio/${id}.mp3`;
const audioStatus=(id:string):'draft'|'approved'=>APPROVED_RECORDINGS[id]?'approved':'draft';

export function studyAdditions(base:Release):{items:Item[];targets:Target[]}{
 const find=(id:string)=>{const q=base.items.find(q=>q.id===id);if(!q)throw Error('Missing source item '+id);return q;};
 const items:Item[]=[];
 CHOOSE.forEach((c,k)=>{const q=find(c.source);const {options,answer}=rotate(c.options,k);items.push({id:`${q.family}-produce`,version:'1',family:q.family,bank:'practice',kind:'grammar',targetId:q.targetId,targetIds:q.targetIds,modality:'written',prompt:'Choose the sentence.',stimulus:`Which sentence means: ${c.en}`,options,answer,explanation:q.explanation,hints:[...c.hints],...(q.constructionId?{constructionId:q.constructionId}:{}),contextWords:[]} as Item);});
 BUILD.forEach((b,k)=>{const q=find(b.source);const all=[...b.order,b.extra];const tiles=all.map((_,i)=>all[(i*3+k+1)%all.length]);if(new Set(tiles).size!==all.length)throw Error('Tile shuffle collision '+b.source);items.push({id:`${q.family}-build`,version:'1',family:q.family,bank:'practice',kind:'construction',targetId:q.targetId,targetIds:q.targetIds,modality:'written',prompt:'Build the sentence.',stimulus:`Build: ${b.en}`,options:[],answer:0,explanation:q.explanation,hints:[...b.hints],...(q.constructionId?{constructionId:q.constructionId}:{}),tiles,acceptedOrders:[b.order,...(b.alt?[b.alt]:[])]} as Item);});
 LISTEN.forEach(id=>{
 const source=find(id);
 // Spoken tā cannot distinguish 她 from 他. Keep this contrast in writing only.
 const q=id==='s1-practice-004'?{...source,
   options:['At the hospital.','At home.','At school.','On the way to the hospital.'],
   answer:0,explanation:'在 places someone at the hospital. Spoken tā can mean he or she.',
   hints:['Listen for the location.','在 introduces where someone is.']
 }:source;
 for(const voice of ['A','B'] as const){const rec=`pin-listen-${id}-${voice}`;items.push({id:`${q.family}-listen-${voice.toLowerCase()}`,version:'1',family:`${q.family}-listen`,bank:'practice',kind:'sentence',targetId:q.targetId,targetIds:q.targetIds,modality:'audio',prompt:id==='s1-practice-004'?'Where is the person?':'Listen. What does it mean?',stimulus:q.stimulus,options:[...q.options],answer:q.answer,explanation:q.explanation,hints:[...q.hints],...(q.constructionId?{constructionId:q.constructionId}:{}),recordingId:rec,voice,audioPath:audioFile(rec),audioStatus:audioStatus(rec)} as Item);}});
 TONES.forEach((t,k)=>{for(const voice of ['A','B'] as const){const rec=`pin-${t.id}-${voice}`;const {options,answer}=rotate(t.options,k+1);items.push({id:`${t.id}-${voice.toLowerCase()}`,version:'1',family:`${t.family}-tone`,bank:'practice',kind:'sentence',targetId:t.target,modality:'audio',prompt:'Listen. Which sentence did you hear?',stimulus:t.heard,options,answer,explanation:t.explanation,hints:[],recordingId:rec,voice,audioPath:audioFile(rec),audioStatus:audioStatus(rec)} as Item);}});
 return {items,targets:[]};
}

/** Every recording the owner needs to make, for the manifest and the approval script. */
export function recordingManifest(r:Release){return r.items.filter(q=>q.modality==='audio'&&q.recordingId?.startsWith('pin-')).map(q=>({recordingId:q.recordingId!,voice:q.voice!,transcript:q.stimulus,file:q.audioPath!,status:q.audioStatus??'draft'}));}
