import {bank} from './contexts.js';
export const stages=['First words','Short replies','Everyday','Independent','Advanced','Debate'];
export type Talk={id:number;at:string;level:number;turns:number;help:number;easy:boolean;spoken:number};
export function validTalk(log:readonly Talk[]){
 return Array.isArray(log)&&log.length<=400&&log.every(x=>x&&typeof x.at==='string'&&Number.isFinite(Date.parse(x.at))&&typeof x.easy==='boolean'&&[x.id,x.level,x.turns,x.help,x.spoken].every(n=>Number.isInteger(n)&&n>=0)&&x.id<bank.roles.length&&x.level<6&&x.turns>0&&x.turns<=8&&x.help<=7&&x.spoken<=x.turns);
}
export function level(log:readonly Talk[],base:number){
 return conversationLevel(log,base).level;
}
export function conversationLevel(log:readonly Talk[],base:number){
 let n=[0,1,3,5][base],good=0,bad=0,estimated=true;
 for(const x of log){
  if(x.level!==n||!x.spoken)continue;
  if(x.easy&&x.help<=1&&x.spoken===x.turns)good++;else if(!x.easy||x.help>=5)bad++;
  if(good>=4){estimated=false;n=Math.min(5,n+1);good=bad=0}
  if(bad>=2){estimated=false;n=Math.max(0,n-1);good=bad=0}
 }
 return {level:n,estimated};
}
export function suggest(log:readonly Talk[],n:number,now:number){
 const seen=new Map(log.map(x=>[x.id,x]));
 let best=-Infinity,id=0;
 bank.roles.forEach((row,i)=>{
  const last=seen.get(i),age=last?(now-Date.parse(last.at))/86400000:0;
  const due=last&&age>=(!last.easy||last.help>1?1:7);
  const score=(due?20:last?-12:0)-Math.abs(i%10-[0,2,4,6,8,9][n])*3+(i*71+log.length*13)%97/97-(log.slice(-3).some(x=>bank.roles[x.id][0]===row[0])?8:0);
  if(score>best){best=score;id=i}
 });
 return id;
}
export type Exchange={q:string;a:string};
const follow:Record<string,string>={
 'Café':'您想什么时候取？','Restaurant':'还需要加点什么吗？','Market':'要不要我帮您装好？','Clothing shop':'要不要再试一件？','Taxi':'到地方以后您还要用车吗？','Rail station':'您想让我帮您查一下时间吗？','Hotel':'您还有什么特别的要求吗？','Directions':'要不要我带你走一段？','Meeting friends':'还想叫谁一起去？','Home':'还有什么需要我帮忙的吗？','Delivery':'方便留个取件时间吗？','Classroom':'需要我举个例子吗？','Office':'那下一步谁来负责？','Phone call':'什么时候再联系比较好？','Bike shop':'您打算什么时候来店里？',
 'Transport':'你还需要我帮你查什么？','Health and fitness':'你打算怎么安排时间？','University':'你觉得最难的部分是什么？','Work':'你打算怎么跟同事沟通？','Housing':'你还有哪些要求？','Travel':'你打算跟谁一起去？','Social life':'朋友们怎么说？','Service problems':'希望我们怎么处理呢？','Opinions':'能举个生活中的例子吗？','Negotiation':'如果对方不同意呢？'
};
// A standalone request for clarification does not answer the question.
export function requestsRepeat(text:string){
 // Match a whole repair. Keep a request followed by an actual answer as a turn.
 const line=text.normalize('NFKC').replace(/[，。！？、,.!?\s]/gu,'')
  .replace(/^(?:对不起|抱歉|不好意思)/u,'').replace(/谢谢(?:你|您)?$/u,'');
 const rest=line.replace(/^(?:我)?(?:刚才)?没(?:有)?(?:听清楚?|听懂|明白)/u,'');
 if(!rest)return !!line;
 const request=rest.replace(/^(?:请问|请|麻烦|能麻烦|能不能麻烦)?(?:你|您)?(?:可不可以|可以|能不能|能)?(?:请)?/u,'')
  .replace(/(?:好不好|可以吗|行吗|好吗|吗|吧|一下吧)$/u,'');
 return /^(?:再说|再讲|再重复|重复)(?:一遍|一次|一下)?$/u.test(request)||
  /^(?:(?:说|讲)(?:得)?)?(?:再)?慢(?:一点|点)(?:儿)?(?:再说一遍)?$/u.test(request)||
  /^(?:再)?慢(?:一点|点)(?:儿)?(?:说|讲)(?:一遍|一次)?$/u.test(request);
}
export function respond(id:number,n:number,history:Exchange[]){
 const [place]=bank.roles[id],{a,q}=history.at(-1)!;
 if(requestsRepeat(a))return q;
 if(/多少钱|价格|贵吗/.test(a)&&['Café','Restaurant','Market','Clothing shop'].includes(place))return place==='Café'?'中杯二十四块，大杯二十八块。您要哪一种？':'这个三十块，您觉得怎么样？';
 if(/几点|什么时候/.test(a)&&/[？?]|吗|呢|几点|什么时候/.test(a))return '下午三点可以吗？';
 if(/可以吗|行吗|能不能/.test(a))return '我先确认一下。还有别的要求吗？';
 if(/你呢|你觉得呢/.test(a))return '我还没想好。你有什么建议？';
 if(/不知道|不确定|没想好/.test(a))return '没关系，你想先了解什么？';
 const remembered=history.map(x=>x.a.match(/(?:我住在|我来自|我喜欢|我想去)([\u4e00-\u9fff]{2,8})/)?.[1]).find(Boolean);
 if(remembered&&history.length===2)return '你刚才提到'+remembered+'，能多说一点吗？';
 if(place==='Café'&&id===0){
  const order=history.map(x=>x.a).join('，');
  if(!/茶|咖啡|拿铁|美式|卡布奇诺|果汁|水|牛奶/.test(order))return '您想喝咖啡还是茶？';
  if(!/大杯|中杯|小杯/.test(order.replace(/[^，]*多少钱[^，]*/g,'')))return '您想要多大杯的？';
  if(!/冰|热|温|常温/.test(order))return '您想要冰的还是热的？';
  if(!/糖|甜/.test(order))return '需要加糖吗？';
  if(!/带走|打包|这儿|这里|店里/.test(order))return '您在这里喝还是带走？';
  return '好的，还需要别的吗？';
 }
 if(history.length===1)return follow[place]??'还有呢？';
 const next=['还有吗？','这样可以吗？','你为什么这么想？','如果情况变了，你会怎么办？','你觉得还有别的办法吗？','如果有人不同意你的看法，你会怎么回应？','最后你会怎么决定？'];
 return next.slice(Math.min(6,history.length-2+Math.min(3,n))).find(q=>!history.some(h=>h.q===q))??'你想再补充什么吗？';
}
export const lengthFor=(n:number)=>[2,3,4,5,6,7][n];
export function cue(q:string){
 for(const [pattern,word,start] of [
  [/喝点什么|想喝什么/,'喝 · drink','我想喝…'],
  [/为什么|原因/,'因为 · because','因为…'],[/多少|几位|几张|几天/,'两 · two','我需要…'],[/什么时候|几点|时间/,'下午 · afternoon','我想约在…'],[/哪儿|哪里|去哪/,'附近 · nearby','我想去…'],[/怎么|如果/,'可以 · could','我觉得可以…'],[/吗|要不要/,'不用 · no need','我想…'],[/谁/,'朋友 · friend','我跟…']
 ] as const)if(pattern.test(q))return [word,start];
 return ['觉得 · think','我觉得…'];
}

export function localTip(h:Exchange[]){
 const a=h.at(-1)?.a??'';
 if(/[一两三四五六七八九十]个(拿铁|咖啡|奶茶|美式)/.test(a))return 'For a cup of coffee or tea, try 杯 instead of 个.';
 if(/我是很(高兴|喜欢|开心)/.test(a))return 'You can omit 是 here. Try 我很…';
 if(/我有去过/.test(a))return 'For a past experience, 我去过… is a common option.';
 return '';
}
