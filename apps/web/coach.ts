import {pinyin} from 'pinyin-pro';
type Span={word:string;start:number;end:number;conf:number};
export type Analysis={text:string;spans:Span[];samples:Float32Array};
declare global{interface Window{PinMandarinASR?:{preload?:()=>Promise<boolean>;transcribe:(f:Blob,options:{signal:AbortSignal;onStatus:(m:string)=>void;details:true})=>Promise<Analysis>}}}
const han=(s:string)=>s.replace(/[^\u3400-\u9fff]/g,'');
const syl=(s:string)=>pinyin(han(s),{toneType:'none',type:'array'});
function pitch(x:Float32Array,i:number){
 // Normalized autocorrelation over a 40 ms window at 16 kHz.
 let best=.6,lag=0;
 for(let l=40;l<=230;l+=2){
  let a=0,b=0,c=0;
  for(let k=i;k<i+400;k+=2){
   a+=x[k]*x[k];b+=x[k+l]*x[k+l];c+=x[k]*x[k+l];
  }
  const score=c/Math.sqrt(a*b);
  if(a>.002&&score>best){best=score;lag=l}
 }
 return lag?16000/lag:0;
}
function movement(data:Analysis,s:Span){
 const f=[];
 for(let k=Math.round(s.start*16000);k+640<s.end*16000&&k+640<data.samples.length;k+=160){
  const hz=pitch(data.samples,k);if(hz)f.push(hz);
 }
 if(f.length<9)return;
 const n=Math.floor(f.length/3);
 const mid=(a:number[])=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
 const change=12*Math.log2(mid(f.slice(-n))/mid(f.slice(0,n)));
 if(Math.abs(change)>10)return;
 return change>2?'rising':change< -2?'falling':'fairly level';
}
export function readingFeedback(target:string,a:Analysis,reference?:Analysis){
 const expected=syl(target),actual=syl(a.text);
 if(!actual.length)return 'No clear Mandarin detected. Try a shorter recording closer to the microphone.';
 const dp=Array.from({length:expected.length+1},(_,i)=>Array.from({length:actual.length+1},(_,j)=>i+j));
 for(let i=1;i<=expected.length;i++)for(let j=1;j<=actual.length;j++)
  dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+Number(expected[i-1]!==actual[j-1]));
 let i=expected.length,j=actual.length;
 const missing:string[]=[];
 while(i||j){
  if(i&&j&&expected[i-1]===actual[j-1]){i--;j--;continue}
  if(j&&dp[i][j]===dp[i][j-1]+1){j--;continue}
  if(j&&dp[i][j]!==dp[i-1][j]+1)j--;
  missing.unshift(han(target)[--i]);
 }
 const errors=dp[expected.length][actual.length];
 if(errors&&reference&&syl(reference.text).join(' ')!==expected.join(' '))return 'The recognizer also struggled with the example. Compare the recordings by ear. No correction applied.';
 if(errors&&a.spans.some(w=>w.conf<.65))return 'Low recognition confidence. Please retry in a quieter place.';
 if(errors)return missing.length?'Try this part again · '+missing.slice(0,4).map(c=>c+' '+pinyin(c)).join(' · ')+'. The recognizer may also have misheard you.':'I heard extra syllables. Try reading just the line.';
 const words=['The syllables matched.'];
 if(a.spans.some((s,i)=>i&&s.start-a.spans[i-1].end>1))words.push('Try connecting the words with shorter pauses.');
 if(reference&&han(reference.text)===han(target)&&han(a.text)===han(target)){
  for(let i=0;i<a.spans.length;i++){
   const s=a.spans[i],r=reference.spans[i];
   if(!r||r.word!==s.word||s.conf<.8||r.conf<.8||s.word.length>2)continue;
   const m=movement(a,s),n=movement(reference,r);
   if(m&&n&&m!==n){words.push(s.word+' · your pitch sounded '+m+', the example '+n+'. Replay this part.');break}
  }
 }
 return words.join(' ')+' This checks recognition and pitch movement, not tone accuracy.';
}
// Conservative intent routing. A learner can correct the transcript or choose a different path.
const intents:[RegExp,RegExp][]=[
 [/苹果|水果|香蕉|橙|梨|西瓜|葡萄|草莓|桃子/,/随便|看一?看|不买|没想好/],
 [/老师|教书|教英语|是的|对啊/,/不是|学生|上学|工作|上班/],
 [/当然|可以|没问题|能等|请坐/,/不行|不可以|不能|别在|不方便/],
 [/我喝|我要|给我|我来|一杯/,/不喝|都不|不要|没人/],
 [/[一二三四五六七八九十百千万两\d].*(块|元|钱)?/,/没有|没带|没钱|不够/],
 [/好啊|也喝|绿茶|红茶|可以|好吧/,/咖啡|不喝|不想/],
 [/送|开车|一起走/,/再见|拜拜|明天见|回头见/],
 [/[两二三四五六七八九十\d].*(位|人|个)?/,/一位|一个人|我自己/],
 [/在家|在的|在啊|回来了/,/不在|出门|上班|还没回/],
 [/火车站|高铁站|车站/,/学校|大学|校园/],
 [/有空|可以|有时间|怎么了|没事/,/加班|忙|没空|没有|不行|没时间|没空/],
 [/照常|带伞|还去|照去|继续/,/不去|改天|算了|取消|推迟/],
 [/明白|懂了|知道了|清楚/,/没听|不懂|不明白|没.*懂|再说|慢一点|没.*明白/],
 [/小了|太小|紧|穿不下/,/颜色|色差|照片/],
 [/能|可以|没问题|来得及/,/不能|不行|时间不够|需要|来不及|不可以|明天|做不完/],
 [/工作|就业|生意|外贸/,/电影|电视剧|电视|影视/]
];
export function intent(scene:number,text:string){
 const pair=intents[scene];if(!pair||!text.trim())return;
 if(pair[1].test(text))return 1;
 if(pair[0].test(text)&&!/(不|没|别)/.test(text.replace('没问题','')))return 0;
}

// These match the information requested by each second turn; abstain on unfamiliar paraphrases.
const followups:readonly [RegExp,RegExp][]=[
 [/[一二两三四五六七八九十几半\d]|斤|公斤|全要/,/不用|不需要|谢谢|麻烦|帮我/],
 [/语|文|学|理|课|历史|体育|美术|音乐|教/,/学校|大学|学院|南京|北京|上海|在/],
 [/分钟|小时|一会|马上|很快|久|等/,/门|边|楼|外面|里面|那儿|那里|去/],
 [/糖|不加|少放|好|行|不用|要/,/茶|好|不用|行|可以|不要|想喝/],
 [/够|还差|少|多|可以|没问题/,/好|行|不用|谢谢|可以|转|付/],
 [/茶|随便|都行|都可以/,/好|行|走|去|不想|可以/],
 [/车|是|没|开|对/,/见|可以|好|不行|没空|时间/],
 [/里|外|随便|都行|哪儿/,/可以|行|好|想坐|不太/],
 [/下|马上|等|不方便|好|不行|能/,/放|行|可以|别|不要|谢谢/],
 [/赶|急|时间|慢慢|快点|不急/,/门|边|前面|这里|那儿/],
 [/好|吃|几点|不想|行|可以|改天/,/明天|空|行|好|忙|可以/],
 [/门|站|在|路|家|楼|店|公园/,/行|可以|周六|空|忙|不行/],
 [/先|要|然后|应该|去|做|给/,/要|好|麻烦|不用|说|请|谢谢/],
 [/换|试|好|要|不用|退/,/退|换|都不/],
 [/发|行|可以|没问题|好|不能/,/天|点|午|周|晚上|之前|小时/],
 [/想|做|当|工作|行业/,/电影|看|片|剧|喜剧|没有/]
];
export function nextReply(scene:number,branch:number,text:string){
 return followups[scene]?.[branch]?.test(text)
  ? 'I heard a detail that fits the follow-up. Compare how the example phrases it.'
  : 'I could not confirm the detail they asked for. Listen again and compare the example.';
}
