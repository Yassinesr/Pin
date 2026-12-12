// Local rehearsal. The learner selects the branch matching what they said.
// No machine judgment is inferred from a transcript or an example choice.
export type Mode='read'|'reply'|'scene';
export type Sound='speak'|'listen'|'quiet';
export type Attempt={mode:Mode;id:string;at:string;easy:boolean;support:boolean};
type Branch=readonly [example:string,next:string,translation:string,reply:string];
type Scene=readonly [title:string,prompt:string,translation:string,first:Branch,second:Branch];
export const scenes:readonly Scene[]=[
 ['At the fruit stall','你买什么？','What are you buying?',['我想买苹果。','要几个？','How many would you like?','两个就好。'],['我先看看。','好，需要帮忙吗？','Sure. Do you need help?','不用，谢谢。']],
 ['Meeting someone','你是老师吗？','Are you a teacher?',['是的。','你教什么？','What do you teach?','我教英语。'],['不是，我是学生。','你在哪儿上学？','Where do you go to school?','我在南京上学。']],
 ['Waiting for a friend','我可以在这里等吗？','Can I wait here?',['当然可以。','要等多久？','How long is the wait?','十分钟左右。'],['这里不行。','那我去哪儿等？','Where should I wait then?','你可以去门口等。']],
 ['Ordering drinks','谁喝咖啡？','Who drinks coffee?',['我喝。','要加糖吗？','Would you like sugar?','不用，谢谢。'],['我们都不喝。','那喝茶吗？','How about tea then?','好，来一壶茶。']],
 ['Sharing a budget','你有多少钱？','How much money do you have?',['我有五十块。','够买两杯咖啡吗？','Is that enough for two coffees?','够了。'],['我没带钱。','那我先付，可以吗？','Can I pay for now?','好，我回去转给你。']],
 ['At a café','我想喝茶。','I want to drink tea.',['好，我也喝茶。','喝什么茶？','What kind of tea?','绿茶吧。'],['我想喝咖啡。','那我们去附近的咖啡店吧？','Shall we go to the café nearby?','好，走吧。']],
 ['Heading home','我们想回家。','We want to go home.',['我送你们吧。','你开车来的吗？','Did you drive here?','对，车在门口。'],['好，再见。','明天见吗？','See you tomorrow?','明天学校见。']],
 ['At the restaurant','几位？','How many people?',['两位。','想坐里面还是外面？','Inside or outside?','里面吧。'],['就我一个人。','坐这儿可以吗？','Is this seat okay?','可以，谢谢。']],
 ['A delivery','你现在在家吗？','Are you at home now?',['在。','能下来拿一下吗？','Can you come down and get it?','我这就下来。'],['我不在家。','可以放门口吗？','Can I leave it at the door?','可以，谢谢。']],
 ['Getting around','你要去哪儿？','Where are you going?',['去火车站。','赶时间吗？','Are you in a hurry?','是的，麻烦快一点。'],['去学校。','在哪个门下车？','Which gate should I drop you at?','南门，谢谢。']],
 ['Evening plans','你今天晚上有空吗？','Are you free tonight?',['有啊，怎么了？','一起吃饭怎么样？','How about dinner together?','好啊，几点？'],['我得加班。','那明天呢？','How about tomorrow?','明天可以。']],
 ['Changing plans','要是明天下雨，我们还去吗？','Are we still going if it rains tomorrow?',['去，带把伞就行。','那我们在哪儿见？','Where shall we meet?','地铁站见吧。'],['我们改天去吧。','周六怎么样？','How about Saturday?','行，我周六有空。']],
 ['Clarifying a message','你听明白了吗？','Did you understand?',['明白了。','那下一步做什么？','What do we do next?','先给老师打电话。'],['没太听懂。','要我再说一遍吗？','Shall I say it again?','好，请说慢一点。']],
 ['Returning an item','这件衣服有什么问题？','What is wrong with this item of clothing?',['太小了。','要换大一号的吗？','Would you like one size larger?','好，我试试。'],['颜色跟照片不一样。','想退货还是换货？','Would you like a refund or an exchange?','我想退货。']],
 ['At work','今天能做完吗？','Can you finish today?',['没问题。','做好了能发给我吗？','Can you send it when it is ready?','当然可以。'],['还需要一点时间。','最晚什么时候能给我？','When can you get it to me at the latest?','明天上午之前。']],
 ['Explaining a choice','你为什么想学中文？','Why do you want to learn Chinese?',['我想在中国工作。','你想做什么工作？','What work would you like to do?','我想做外贸。'],['我喜欢看中国电影。','最近看了什么？','What have you watched recently?','最近看了一部喜剧。']]
];
export function speakingPlan(log:readonly Attempt[],level?:string){
 const recent=log.slice(-12);
 const need=(m:Mode)=>recent.filter(a=>a.mode===m&&(!a.easy||a.support)).length;
 const first:Mode=need('read')>need('reply')?'read':'reply';
 const modes:Mode[]=['read','reply'];
 if(level==='everyday'||level==='complex'||recent.length>=4)modes.push('scene');
 if(need('scene')>need(first)&&modes.includes('scene'))modes.push('scene');
 else if(need(first))modes.push(first);
 return modes;
}
export function nextScene(log:readonly Attempt[],level?:string){
 const start=level==='complex'?12:level==='everyday'?7:0;
 const ids=scenes.map((_,i)=>(i+start)%scenes.length);
 const last=log.filter(a=>a.mode!=='read');
 const retry=last.slice(0,-2).reverse().find(a=>!a.easy&&!last.slice(-2).some(b=>b.id===a.id)&&a===last.filter(b=>b.id===a.id).at(-1));
 return retry?Number(retry.id):ids.find(i=>!last.slice(1-scenes.length).some(a=>a.id===String(i)))??start;
}
