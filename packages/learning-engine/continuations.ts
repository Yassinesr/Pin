import {branches} from './branches.js';
// Draft conversation practice only. The order is part of saved progress.
// Keep original text for exact recording lookup, punctuation for display in the UI.
export type Turn = readonly [question:string, meaning:string, reply:string, translation:string];
export type Round = 2 | 3;
export type Continuation = {round:Round; compared:boolean; help:boolean; variation?:boolean; branch?:true; undecided?:true; secondHelp?:true};
export const continuations:Readonly<Record<string,readonly [Turn,Turn]>>={
 coffee:[
  ["在这儿喝还是带走？","For here or to go?","我带走","To go."],
  ["还需要别的吗","Anything else?","不用了谢谢","No thanks."]
 ],
 rice:[
  ["你想喝什么？","What would you like to drink?","我喝水。","Water for me."],
  ["还需要别的吗","Anything else?","不用了谢谢","No thanks."]
 ],
 guest:[
  ["还有谁来","Who else is coming?","小林也来。","Xiao Lin is coming too."],
  ["那我们在哪儿见？","Where shall we meet then?","学校门口","At the school gate."]
 ],
 station:[
  ["赶时间吗？","Are you in a hurry?","我还有半个小时","I have half an hour left."],
  ["在哪个门下车？","Which entrance should I drop you at?","北门，谢谢。","The north entrance, thanks."]
 ],
 fruit:[
  ["要几个？","How many would you like?","三个就行。","Three is enough."],
  ["这个多了半斤可以吗","This is half a jin over. Is that okay?","能把大的那个换掉吗","Could you swap out the big one?"]
 ],
 lesson:[
  ["哪儿不懂","Which part did you miss?","最后一句","The last sentence."],
  ["要我再说一遍吗？","Shall I repeat it?","请说慢一点。","Please speak a little slower."]
 ],
 building:[
  ["你在家吗","Are you home?","我在家","I’m home."],
  ["能下来拿一下吗？","Could you come down and get it?","我马上下来","I’ll be right down."]
 ],
 sunday:[
  ["周日上午可以吗？","Does Sunday morning work?","下午更好。","The afternoon is better."],
  ["那我们在哪儿见？","Where shall we meet then?","学校门口","At the school gate."]
 ],
 breakfast:[
  ["一个人吗","Just one guest?","是的","Yes."],
  ["想要什么样的房间？","What kind of room would you like?","一张大床就好","One large bed is fine."]
 ],
 line:[
  ["您是哪位","Who’s calling?","我是小张","It’s Xiao Zhang."],
  ["现在方便说话吗","Is now a good time to talk?","可以","Yes."]
 ],
 cook:[
  ["你想做什么菜？","What would you like to cook?","我想做面条。","I’d like to make noodles."],
  ["需要帮忙吗","Need a hand?","帮我洗菜吧。","Please help me wash the vegetables."]
 ],
 music:[
  ["你常去听现场吗？","Do you often go to live shows?","偶尔去。","Occasionally."],
  ["周六一起去吗？","Want to go together on Saturday?","周日更好","Sunday works better."]
 ],
 color:[
  ["您穿多大号","What size do you wear?","中号。","Medium."],
  ["这个大小行吗","Is this size okay?","袖子太短了","The sleeves are too short."]
 ],
 notes:[
  ["今天能做完吗？","Can you finish today?","可以","Yes."],
  ["做好了能发给我吗？","Can you send it to me when it’s ready?","好。","Sure."]
 ],
 walk:[
  ["还有多远","How much farther is it?","大概一公里","About a kilometer."],
  ["过了桥怎么走","Which way after the bridge?","右转。","Turn right."]
 ],
 name:[
  ["你在哪儿上学？","Where do you study?","我在上海上学。","I study in Shanghai."],
  ["你学了多久","How long have you been studying?","半年了","Six months."]
 ],
 workout:[
  ["你平时做什么运动","What exercise do you usually do?","我常跑步。","I often run."],
  ["每次跑多久？","How long do you run each time?","半个小时。","Half an hour."]
 ],
 subway:[
  ["还有几站？","How many stops left?","还有两站。","Two more stops."],
  ["那我们在哪儿见？","Where shall we meet then?","东门见吧。","Let’s meet at the east gate."]
 ],
 package:[
  ["外面的盒子还好吗？","Is the outer box okay?","外面的盒子破了","The outer box is damaged."],
  ["里面的东西呢？","What about what’s inside?","我先看看","Let me check first."]
 ],
 invite:[
  ["你今天晚上有空吗？","Are you free tonight?","有空。","Yes, I’m free."],
  ["那我们在哪儿见？","Where shall we meet then?","学校门口","At the school gate."]
 ],
 busy:[
  ["能帮我看一下报告吗？","Can you look over my report?","可以","Sure."],
  ["今天能做完吗？","Can you finish today?","下午就能看完。","I can finish reading it this afternoon."]
 ],
 browse:[
  ["想试试哪一件？","Which one would you like to try?","这件外套","This coat."],
  ["这个大小行吗","Does this size work?","袖子太短了","The sleeves are too short."]
 ],
 stop:[
  ["到路口吗？","As far as the intersection?","对","Right."],
  ["停在右边可以吗？","Can I stop on the right?","可以，谢谢。","Yes, thanks."]
 ],
 question:[
  ["哪儿不懂","Which part don’t you understand?","最后一句","The last sentence."],
  ["要我再说一遍吗？","Would you like me to repeat it?","好，谢谢！","Yes, thanks."]
 ],
 pet:[
  ["为什么想养猫？","Why would you like a cat?","我喜欢安静。","I like peace and quiet."],
  ["家里人同意吗？","Is your family okay with it?","还没问呢。","I haven’t asked yet."]
 ],
 solo:[
  ["住几晚？","How many nights?","两晚。","Two nights."],
  ["带护照了吗？","Did you bring your passport?","这是我的护照","Here’s my passport."]
 ],
 repeat:[
  ["要我再说一遍吗？","Shall I repeat it?","请说慢一点。","Please speak a little slower."],
  ["这次听懂了吗？","Did you get it this time?","听懂了，谢谢。","I got it, thanks."]
 ],
 caller:[
  ["您找谁？","Who are you calling for?","我找王老师。","I’m looking for Teacher Wang."],
  ["要留言吗","Would you like to leave a message?","不用了谢谢","No thanks."]
 ],
 distance:[
  ["要不要休息一下？","Shall we take a break?","好。","Sure."],
  ["坐这儿可以吗？","Is it okay to sit here?","可以","Yes."]
 ],
 leftovers:[
  ["要不要再来一杯","Would you like another drink?","不用了","No thanks."],
  ["现在结账吗？","Ready for the bill?","对","Yes."]
 ],
 chores:[
  ["你还要多久？","How much longer do you need?","五分钟。","Five minutes."],
  ["顺便拿一下快递好吗？","Could you pick up the package on the way?","可以","Sure."]
 ],
 meeting:[
  ["还要等多久？","How much longer do we have to wait?","再等一下","Just a little longer."],
  ["谁来记录","Who will take notes?","我来吧","I’ll do it."]
 ],
 met:[
  ["你们认识多久了？","How long have you known each other?","已经一年了","A year now."],
  ["你们常见面吗？","Do you see each other often?","每周都见。","Every week."]
 ],
 home:[
  ["可以放门口吗？","Can I leave it at the door?","可以","Yes."],
  ["几号楼","Which building?","三号楼","Building three."]
 ],
 rain:[
  ["你最想看什么？","What would you most like to see?","我想看喜剧。","I’d like to see a comedy."],
  ["那我们在哪儿见？","Where shall we meet then?","电影院门口见。","Let’s meet outside the cinema."]
 ],
 study:[
  ["你觉得学中文有意思吗","Do you find studying Chinese interesting?","有意思但不容易","It’s interesting but not easy."],
  ["你觉得什么最难","What do you find hardest?","听力最难。","Listening is the hardest."]
 ],
 driving:[
  ["那我晚点再打给你？","Shall I call you back later?","好。","Yes."],
  ["几点方便？","What time works for you?","停车后我给你回电话。","I’ll call you back once I’ve parked."]
 ],
 deadline:[
  ["今天能做完吗？","Can you finish today?","今天来不及。","There isn’t enough time today."],
  ["最晚什么时候能给我？","When can I have it at the latest?","周四下午","Thursday afternoon."]
 ],
 city:[
  ["你想住在哪个区","Which district would you like to live in?","我想住在市中心。","I’d like to live downtown."],
  ["为什么选那儿？","Why choose that area?","坐地铁很方便。","It’s easy to take the subway."]
 ],
 budget:[
  ["这个预算包括机票吗？","Does that budget include flights?","不包括。","No, it doesn’t."],
  ["如果超出预算怎么办？","What if we go over budget?","我们可以少住一晚。","We can stay one night less."]
 ],
 driver:[
  ["你在哪个门？","Which gate are you at?","我在东门","I’m at the east gate."],
  ["您去哪儿","Where are you going?","去车站","To the station."]
 ],
 swap:[
  ["这个大小行吗","Is this size okay?","可以","Yes."],
  ["还需要别的吗","Anything else?","不用了谢谢","No thanks."]
 ],
 battery:[
  ["现在方便说话吗","Is now a good time to talk?","现在不忙","I’m free now."],
  ["刚才说到哪儿了？","Where were we?","我们刚说到周末的安排","We were talking about weekend plans."]
 ],
 rest:[
  ["是哪里不舒服吗？","Does something hurt?","腿有点酸。","My legs are a little sore."],
  ["打算什么时候再练？","When do you plan to train again?","后天再看吧。","Let’s see how I feel the day after tomorrow."]
 ],
 refund:[
  ["你能提供什么购买证明","What proof of purchase can you provide?","我手机里有付款记录","I have the payment record on my phone."],
  ["能退到原来的账户吗？","Can we refund the original account?","可以，谢谢。","Yes, thank you."]
 ],
 delivery:[
  ["明天几点方便？","What time works tomorrow?","上午十点左右。","Around ten in the morning."],
  ["送到之前要联系你吗？","Should I contact you before delivery?","请提前给我打电话。","Please call me in advance."]
 ],
 absence:[
  ["后来几点下班的？","What time did you finally get off work?","快十点了。","It was almost ten."],
  ["周六方便吗","Does Saturday work?","周日更好","Sunday works better."]
 ],
 mandarin:[
  ["你觉得什么最难","What do you find hardest?","听懂别人说话最难。","Understanding people when they speak is hardest."],
  ["你希望我怎么帮你？","How would you like me to help?","等我说完再指出错误吧","Please point out my mistakes after I finish."]
 ],
 jobs:[
  ["你想做什么工作？","What kind of work would you like to do?","我想做产品设计。","I’d like to work in product design."],
  ["公司福利里你最看重什么","Which company benefit matters most to you?","我最看重培训机会。","I value training opportunities most."]
 ],
 detour:[
  ["过了桥怎么走","Which way after the bridge?","沿着河一直走。","Keep walking along the river."],
  ["还有多远","How much farther is it?","大概一公里","About a kilometer."]
 ],
 frozen:[
  ["现在听得见吗？","Can you hear me now?","听得见","Yes, I can hear you."],
  ["画面还卡吗？","Is the video still freezing?","现在好多了。","It’s much better now."]
 ],
 shipping:[
  ["如果成本上涨怎么办","What if costs go up?","我们可以再商量。","We can discuss it again."],
  ["你能接受分期付款吗","Can you accept payment in installments?","要看订单数量","It depends on the order size."]
 ],
 online:[
  ["你一般在网上买什么？","What do you usually buy online?","我常在网上买书。","I often buy books online."],
  ["买到不合适的怎么办？","What if something isn’t right for you?","我会先联系卖家。","I’d contact the seller first."]
 ],
 visitor:[
  ["你最想看什么景点","Which attraction do you most want to see?","我最想去故宫。","I’d most like to visit the Palace Museum."],
  ["如果约不上怎么办？","What if we can’t get a reservation?","我们可以去博物馆","We could visit a museum."]
 ],
 limit:[
  ["如果下周才能到呢？","What if it can’t arrive until next week?","那就太晚了。","That would be too late."],
  ["要不要换一种快递？","Would you like to switch couriers?","可以，运费谁来付？","Sure. Who will cover shipping?"]
 ],
 training:[
  ["为什么选晚上？","Why choose the evening?","我想把安静的早晨留给学习。","I like to save quiet mornings for studying."],
  ["那你早上做什么？","What do you do in the morning then?","我会趁安静的时候复习。","I review while it’s quiet."]
 ],
 gift:[
  ["你会告诉对方实话吗？","Would you tell them the truth?","要看我们有多熟。","It depends on how close we are."],
  ["如果对方主动问呢？","What if they ask you directly?","我想当面解释","I’d like to explain in person."]
 ],
 videos:[
  ["为什么容易看个不停？","Why is it so easy to keep watching?","每个视频都很短。","Each video is so short."],
  ["你怎么控制时间？","How do you manage your time?","我会提前设好闹钟。","I set an alarm in advance."]
 ],
 remote:[
  ["哪些工作适合在家做？","What kinds of work suit working from home?","需要专心的工作。","Tasks that need concentration."],
  ["那团队沟通怎么办？","How would you handle team communication?","可以约好每天开个短会。","We could agree to have a short meeting every day."]
 ],
 growth:[
  ["具体应该怎么算？","How would you calculate that in practice?","先估算治理污染的费用。","First estimate the cost of pollution control."],
  ["如果成本上涨怎么办","What if costs increase?","可以分阶段推行。","We could introduce it in stages."]
 ],
};
// Equivalent final prompts keep the learner's own answer usable on a return.
export const variations:Readonly<Record<string,readonly [string,string]>>={
 coffee:["还有别的需要吗？","Do you need anything else?"],
 rice:["还要点儿什么？","What else would you like?"],
 guest:["在哪儿碰头？","Where shall we meet up?"],
 station:["您想在哪个入口下？","Which entrance would you like to get out at?"],
 fruit:["多了半斤，您看行吗？","It’s half a jin over. Is that all right?"],
 lesson:["要不要再听一遍？","Would you like to hear it again?"],
 building:["方便下来拿快递吗？","Can you come down for the package?"],
 sunday:["咱们在哪儿碰面？","Where should we meet up?"],
 breakfast:["对房间有什么要求吗？","Any preferences for the room?"],
 line:["现在能聊两句吗？","Can we talk for a moment?"],
 cook:["有什么我能帮忙的吗？","Is there anything I can help with?"],
 music:["周六方便吗","Does Saturday work for you?"],
 color:["穿着合适吗？","Does it fit?"],
 notes:["做完发我一份，行吗？","Could you send me a copy when you’re done?"],
 walk:["过桥以后往哪边走？","Which way do I go after crossing the bridge?"],
 name:["你学中文多长时间了？","How long have you studied Chinese?"],
 workout:["一般一次跑多长时间？","How long is a typical run for you?"],
 subway:["在哪儿等你？","Where should I wait for you?"],
 package:["里面的东西有没有坏？","Is anything inside damaged?"],
 invite:["我们在哪儿碰头？","Where shall we meet up?"],
 busy:["能不能今天看完？","Can you finish reading it today?"],
 browse:["这件合身吗？","Does this one fit?"],
 stop:["靠右停行吗？","Is it okay if I pull over on the right?"],
 question:["需要我再说一遍吗？","Do you need me to say it again?"],
 pet:["家里人怎么说？","What does your family say?"],
 solo:["能看一下您的护照吗？","May I see your passport?"],
 repeat:["现在明白了吗？","Does it make sense now?"],
 caller:["需要我帮您带个话吗？","Would you like me to pass on a message?"],
 distance:["在这儿坐会儿行吗？","Can we sit here a while?"],
 leftovers:["您要买单吗？","Would you like to pay now?"],
 chores:["回来的时候能帮我拿个快递吗？","Could you get a package for me on your way back?"],
 meeting:["谁来做会议记录？","Who’ll take the meeting minutes?"],
 met:["你们多久见一次？","How often do you see each other?"],
 home:["您住几号楼？","Which building do you live in?"],
 rain:["去哪里碰头？","Where should we meet up?"],
 study:["对你来说，哪部分最难？","Which part is hardest for you?"],
 driving:["什么时候再联系？","When should we talk again?"],
 deadline:["你最迟什么时候能交？","What’s the latest you can turn it in?"],
 city:["那个地方有什么好处？","What’s good about that area?"],
 budget:["钱不够的话怎么办？","What if we don’t have enough money?"],
 driver:["你要去哪儿？","Where are you going?"],
 swap:["还要点别的吗？","Would you like anything else?"],
 battery:["我们刚才在聊什么？","What were we talking about?"],
 rest:["什么时候恢复训练？","When will you get back to training?"],
 refund:["原路退款可以吗？","Is a refund to the original payment method okay?"],
 delivery:["要不要送之前给您打电话？","Should I call before delivering it?"],
 absence:["这个星期六有空吗？","Are you free this Saturday?"],
 mandarin:["我什么时候帮你纠正错误比较好？","When should I correct your mistakes?"],
 jobs:["你觉得哪项福利最重要？","Which benefit is most important to you?"],
 detour:["还得走多远？","How much farther do I have to walk?"],
 frozen:["现在画面流畅吗？","Is the video smooth now?"],
 shipping:["能分几次付吗？","Can we pay in several installments?"],
 online:["买的东西不合适，你会怎么办？","What would you do if a purchase didn’t suit you?"],
 visitor:["订不到票的话去哪儿？","Where can we go if we can’t get tickets?"],
 limit:["换家快递公司行吗？","Would another delivery company work?"],
 training:["你通常怎么利用早上的时间？","How do you usually use your mornings?"],
 gift:["人家问起的话，你会怎么说？","What would you say if they asked?"],
 videos:["你有什么办法提醒自己停下来？","How do you remind yourself to stop?"],
 remote:["团队成员之间怎么保持联系？","How could the team stay in touch?"],
 growth:["要是费用增加了呢？","What if expenses rise?"],
};
// Match complete authored phrases plus a polite closing. A free reply may be
// equally appropriate. Never infer intent from a keyword inside a sentence.
export const wording=(s:string)=>s.normalize('NFKC').replace(/[，。！？、,.!?\s]/gu,'');
export function matchesOriginal(id:string,attempt:string){
 const value=wording(attempt);
 const examples=[continuations[id][0][2],...(id==='coffee'?['带走','我要带走','我想带走']:[])];
 return examples.some(line=>[line,line+'谢谢',line+'谢谢你'].some(x=>wording(x)===value));
}
export function matchesBranch(id:string,attempt:string){
 const alt=branches[id],value=wording(attempt);
 if(!value||value===wording(continuations[id][0][2]))return false;
 return [alt.reply,...alt.aliases].some(line=>{
  const exact=wording(line);
  return value===exact||value===exact+'谢谢'||value===exact+'谢谢你';
 });
}
export const replyField=(round:Round,branch=false)=>round===2?'second':branch?'alternate':'third';
export function turn(id:string,round:Round,variation=false,branch=false):Turn{
 if(branch){
  const alt=branches[id];
  if(round===2){
   const [question,en]=continuations[id][0];
   return [question,en,alt.reply,alt.meaning];
  }
  return variation?[...alt.reworded,alt.closing[2],alt.closing[3]]:alt.closing;
 }
 const original=continuations[id][round===2?0:1];
 if(round===2||!variation)return original;
 const [question,meaning]=variations[id];
 return [question,meaning,original[2],original[3]];
}
