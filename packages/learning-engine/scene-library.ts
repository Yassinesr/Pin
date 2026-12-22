// Existing everyday dialogue. Text remains draft practice. Audio keys are exact.
export type Scene = {
  id:string; band:number; chunks:string; extra:string; words:string; pattern:string;
  group:string; art:string; place:string; title:string; summary:string; goal:string;
  prompt:string; reading:string; english:string;
  key:string; write:string; meaning:string; topic:string; alternatives:[string,string];
  reply:string; sound:string; translation:string; other:string; otherMeaning:string;
};

export const scenes:readonly Scene[] = [
  {
    id:'coffee', band:0, chunks:'要 加 糖 吗', extra:'盐', words:'糖 不用 谢谢', pattern:'decline',
    group:'Food & shopping', art:'cafe', place:'At the café', title:'Order coffee',
    summary:'Tell the barista how you like it.', goal:'You want your coffee without sugar.',
    prompt:'要加糖吗？', reading:'Yào jiā táng ma?', english:'Would you like sugar?',
    key:'糖', write:'糖', meaning:'sugar', topic:'Sugar', alternatives:['Milk','Ice'],
    reply:'不用了谢谢', sound:'Bú yòng le, xièxie.', translation:'No, thanks.',
    other:'小杯就行', otherMeaning:'A small one is fine.'
  },
  {
    id:'rice', band:0, chunks:'需要 米饭 吗', extra:'面条', words:'米饭 不用 需要', pattern:'decline',
    group:'Food & shopping', art:'lunch', place:'At lunch', title:'Order a side',
    summary:'Respond to an offer at lunch.', goal:'You already have enough food.',
    prompt:'需要米饭吗', reading:'Xūyào mǐfàn ma?', english:'Would you like rice?',
    key:'米饭', write:'饭', meaning:'rice', topic:'Rice', alternatives:['A drink','The bill'],
    reply:'不用了', sound:'Bú yòng le.', translation:'No, thanks.',
    other:'我喝水。', otherMeaning:'I’ll have water.'
  },
  {
    id:'guest', band:0, chunks:'可以 带 朋友 来 吗', extra:'去', words:'朋友 可以', pattern:'permission',
    group:'Friends', art:'friends', place:'Meeting friends', title:'Make plans',
    summary:'Answer a friend about dinner.', goal:'A friend wants to bring someone. Say yes.',
    prompt:'可以带朋友来吗', reading:'Kěyǐ dài péngyou lái ma?', english:'Can I bring a friend?',
    key:'朋友', write:'友', meaning:'friend', topic:'Bringing a friend', alternatives:['Bringing a gift','Bringing a pet'],
    reply:'可以', sound:'Kěyǐ.', translation:'Sure.',
    other:'不用了', otherMeaning:'No, thanks.'
  },
  {
    id:'station', band:0, chunks:'您 去 哪儿', extra:'来', words:'车站 哪儿', pattern:'destination',
    group:'Travel', art:'taxi', place:'In a taxi', title:'Catch a taxi',
    summary:'Give the driver your destination.', goal:'You’re heading to the station.',
    prompt:'您去哪儿', reading:'Nín qù nǎr?', english:'Where are you going?',
    key:'哪儿', write:'站', meaning:'where', topic:'Your destination', alternatives:['Your luggage','Your name'],
    reply:'去车站', sound:'Qù chēzhàn.', translation:'To the station.',
    other:'我走路', otherMeaning:'I’ll walk.'
  },
  {
    id:'fruit', band:1, chunks:'还 需要 别的 吗', extra:'什么', words:'别的 橙子', pattern:'order',
    group:'Food & shopping', art:'market', place:'At the market', title:'Buy fresh fruit',
    summary:'Finish your order at a fruit stall.', goal:'Ask for a few more oranges.',
    prompt:'还需要别的吗', reading:'Hái xūyào bié de ma?', english:'Do you need anything else?',
    key:'别的', write:'橙', meaning:'anything else', topic:'Adding to your order', alternatives:['Paying in cash','Getting a bag'],
    reply:'再来几个橙子', sound:'Zài lái jǐ ge chéngzi.', translation:'A few more oranges, please.',
    other:'不用了', otherMeaning:'No, thanks.'
  },
  {
    id:'lesson', band:0, chunks:'听懂 了 吗', extra:'没', words:'听懂', pattern:'clarify',
    group:'Study', art:'class', place:'In class', title:'Ask for help',
    summary:'Let your teacher know how it went.', goal:'Tell your teacher you didn’t understand.',
    prompt:'听懂了吗', reading:'Tīngdǒng le ma?', english:'Did you understand?',
    key:'听懂', write:'懂', meaning:'understand what you heard', topic:'Understanding the lesson', alternatives:['Finishing homework','Being on time'],
    reply:'没听懂', sound:'Méi tīngdǒng.', translation:'I didn’t understand.',
    other:'听得见', otherMeaning:'I can hear you.'
  },
  {
    id:'building', band:0, chunks:'几 号 楼', extra:'层', words:'几', pattern:'number',
    group:'Home', art:'parcel', place:'A delivery', title:'Find your building',
    summary:'Guide a courier to your door.', goal:'Your package goes to building three.',
    prompt:'几号楼', reading:'Jǐ hào lóu?', english:'Which building number?',
    key:'楼', write:'楼', meaning:'building', topic:'A building number', alternatives:['A phone number','A delivery time'],
    reply:'三号楼', sound:'Sān hào lóu.', translation:'Building three.',
    other:'听得见', otherMeaning:'I can hear you.'
  },
  {
    id:'sunday', band:1, chunks:'周六 方便 吗', extra:'周日', words:'方便', pattern:'availability',
    group:'Friends', art:'calendar', place:'Weekend plans', title:'Suggest another day',
    summary:'Find a time that works for both of you.', goal:'Sunday works better for you.',
    prompt:'周六方便吗', reading:'Zhōuliù fāngbiàn ma?', english:'Does Saturday work for you?',
    key:'周六', write:'周', meaning:'Saturday', topic:'Saturday', alternatives:['Friday','Sunday'],
    reply:'周日更好', sound:'Zhōurì gèng hǎo.', translation:'Sunday is better.',
    other:'可以', otherMeaning:'That works.'
  },
  {
    id:'breakfast', band:0, chunks:'需要 早餐 吗', extra:'午饭', words:'早餐 不用 谢谢', pattern:'decline',
    group:'Travel', art:'hotel', place:'At the hotel', title:'Check in',
    summary:'Choose what to include in your stay.', goal:'Decline breakfast politely.',
    prompt:'需要早餐吗', reading:'Xūyào zǎocān ma?', english:'Would you like breakfast?',
    key:'早餐', write:'早', meaning:'breakfast', topic:'Breakfast', alternatives:['Wi-Fi','A room key'],
    reply:'不用谢谢', sound:'Bú yòng, xièxie.', translation:'No, thank you.',
    other:'可以', otherMeaning:'Sure.'
  },
  {
    id:'line', band:1, chunks:'喂 听得见 吗', extra:'看得见', words:'听得见', pattern:'clarify',
    group:'Calls', art:'phone', place:'On the phone', title:'Check the line',
    summary:'Get a call off to a good start.', goal:'Tell the caller you can hear them.',
    prompt:'喂听得见吗', reading:'Wéi, tīng de jiàn ma?', english:'Hello, can you hear me?',
    key:'听得见', write:'听', meaning:'can hear', topic:'Whether you can hear', alternatives:['Who is calling','Where you are'],
    reply:'听得见', sound:'Tīng de jiàn.', translation:'I can hear you.',
    other:'我是小张', otherMeaning:'This is Xiao Zhang.'
  },
  {
    id:'cook', band:0, chunks:'今天 谁 做饭', extra:'明天', words:'做饭 今天', pattern:'volunteer',
    group:'Home', art:'kitchen', place:'At home', title:'Cook dinner',
    summary:'Sort out dinner with a housemate.', goal:'Volunteer to cook tonight.',
    prompt:'今天谁做饭', reading:'Jīntiān shéi zuò fàn?', english:'Who’s cooking today?',
    key:'做饭', write:'做', meaning:'cook', topic:'Cooking', alternatives:['Washing clothes','Cleaning up'],
    reply:'我来做', sound:'Wǒ lái zuò.', translation:'I’ll cook.',
    other:'我在开车', otherMeaning:'I’m driving.'
  },
  {
    id:'music', band:1, chunks:'你 喜欢 什么 音乐', extra:'电影', words:'音乐 喜欢 摇滚', pattern:'preference',
    group:'Friends', art:'music', place:'Talking music', title:'Share your taste',
    summary:'Chat about your favorite music.', goal:'Tell a friend that you like rock.',
    prompt:'你喜欢什么音乐', reading:'Nǐ xǐhuan shénme yīnyuè?', english:'What kind of music do you like?',
    key:'音乐', write:'乐', meaning:'music', topic:'Music', alternatives:['Movies','Sports'],
    reply:'我喜欢摇滚', sound:'Wǒ xǐhuan yáogǔn.', translation:'I like rock music.',
    other:'我想养猫', otherMeaning:'I’d like a cat.'
  },
  {
    id:'color', band:0, chunks:'喜欢 什么 颜色', extra:'尺寸', words:'颜色 黑色 喜欢', pattern:'preference',
    group:'Food & shopping', art:'shop', place:'Clothes shopping', title:'Pick a color',
    summary:'Tell the shop assistant what you like.', goal:'You’d like the black one.',
    prompt:'喜欢什么颜色', reading:'Xǐhuan shénme yánsè?', english:'What color do you like?',
    key:'颜色', write:'色', meaning:'color', topic:'Color', alternatives:['Size','Price'],
    reply:'黑色', sound:'Hēisè.', translation:'Black.',
    other:'我先看看', otherMeaning:'I’ll just look around.'
  },
  {
    id:'notes', band:1, chunks:'谁 来 记录', extra:'写', words:'记录 谁', pattern:'volunteer',
    group:'Work', art:'office', place:'In a meeting', title:'Take notes',
    summary:'Offer to help your team.', goal:'Volunteer to take the notes.',
    prompt:'谁来记录', reading:'Shéi lái jìlù?', english:'Who will take notes?',
    key:'记录', write:'记', meaning:'take notes', topic:'Taking notes', alternatives:['Leading the meeting','Making a call'],
    reply:'我来吧', sound:'Wǒ lái ba.', translation:'I’ll do it.',
    other:'还没开始', otherMeaning:'It hasn’t started yet.'
  },
  {
    id:'walk', band:0, chunks:'你 怎么 去', extra:'来', words:'走路 怎么', pattern:'route',
    group:'Travel', art:'park', place:'On the way', title:'Get around',
    summary:'Talk about how you’ll get there.', goal:'Say that you’ll walk.',
    prompt:'你怎么去', reading:'Nǐ zěnme qù?', english:'How are you getting there?',
    key:'怎么去', write:'走', meaning:'how to get there', topic:'How you’ll travel', alternatives:['How much it costs','When you’ll leave'],
    reply:'我走路', sound:'Wǒ zǒulù.', translation:'I’ll walk.',
    other:'去车站', otherMeaning:'To the station.'
  },
  {
    id:'name', band:0, chunks:'你 叫 什么 名字', extra:'谁', words:'名字 什么', pattern:'identity',
    group:'Study', art:'class', place:'First day of class', title:'Introduce yourself',
    summary:'Meet a new classmate.', goal:'You’re playing Xiao Lin. Introduce yourself.',
    prompt:'你叫什么名字', reading:'Nǐ jiào shénme míngzi?', english:'What’s your name?',
    key:'名字', write:'名', meaning:'name', topic:'Your name', alternatives:['Your age','Your hometown'],
    reply:'我叫小林', sound:'Wǒ jiào Xiǎo Lín.', translation:'My name is Xiao Lin.',
    other:'我们是同学', otherMeaning:'We’re classmates.'
  },
  {
    id:'workout', band:1, chunks:'你 什么时候 去 健身房', extra:'公园', words:'健身房 晚上', pattern:'when',
    group:'Daily life', art:'gym', place:'At the gym', title:'Plan a workout',
    summary:'Chat about your exercise routine.', goal:'You go in the evening.',
    prompt:'你什么时候去健身房', reading:'Nǐ shénme shíhou qù jiànshēnfáng?', english:'When do you go to the gym?',
    key:'健身房', write:'健', meaning:'gym', topic:'A gym visit', alternatives:['A study session','A shopping trip'],
    reply:'晚上去', sound:'Wǎnshang qù.', translation:'In the evening.',
    other:'我喜欢摇滚', otherMeaning:'I like rock music.'
  },
  {
    id:'subway', band:1, chunks:'你 怎么 还没 到', extra:'走', words:'地铁', pattern:'late',
    group:'Friends', art:'train', place:'On the metro', title:'Running late',
    summary:'Give a friend a quick update.', goal:'You’ve just got on the subway.',
    prompt:'你怎么还没到', reading:'Nǐ zěnme hái méi dào?', english:'Why aren’t you here yet?',
    key:'还没到', write:'铁', meaning:'haven’t arrived yet', topic:'A late arrival', alternatives:['A dinner order','A meeting place'],
    reply:'我刚上地铁', sound:'Wǒ gāng shàng dìtiě.', translation:'I just got on the subway.',
    other:'周日更好', otherMeaning:'Sunday is better.'
  },
  {
    id:'package', band:0, chunks:'是 你 的 吗', extra:'他', words:'的', pattern:'possession',
    group:'Home', art:'parcel', place:'At your door', title:'Claim a package',
    summary:'Check a parcel with the courier.', goal:'The parcel is yours. Say so.',
    prompt:'是你的吗', reading:'Shì nǐ de ma?', english:'Is this yours?',
    key:'你的', write:'我', meaning:'yours', topic:'Who it belongs to', alternatives:['What’s inside','How much it weighs'],
    reply:'是我的', sound:'Shì wǒ de.', translation:'It’s mine.',
    other:'三号楼', otherMeaning:'Building three.'
  },
  {
    id:'invite', band:0, chunks:'一起 吃饭 吗', extra:'走', words:'吃饭 一起 可以', pattern:'permission',
    group:'Friends', art:'lunch', place:'Dinner plans', title:'Accept an invite',
    summary:'Respond to a friend’s invitation.', goal:'You’d love to eat together. Say yes.',
    prompt:'一起吃饭吗', reading:'Yìqǐ chīfàn ma?', english:'Want to eat together?',
    key:'吃饭', write:'吃', meaning:'eat a meal', topic:'Eating together', alternatives:['Going for a walk','Watching a movie'],
    reply:'可以', sound:'Kěyǐ.', translation:'Sure.',
    other:'不用了谢谢', otherMeaning:'No, thanks.'
  },
  {
    id:'busy', band:0, chunks:'你 忙 吗', extra:'他', words:'现在', pattern:'availability',
    group:'Work', art:'office', place:'At the office', title:'Make time to talk',
    summary:'Let a colleague know you’re free.', goal:'You have time to talk right now.',
    prompt:'你忙吗', reading:'Nǐ máng ma?', english:'Are you busy?',
    key:'忙', write:'忙', meaning:'busy', topic:'How busy you are', alternatives:['Where you work','What you do'],
    reply:'现在不忙', sound:'Xiànzài bù máng.', translation:'I’m free right now.',
    other:'等我一下', otherMeaning:'Give me a moment.'
  },
  {
    id:'browse', band:1, chunks:'需要 帮忙 吗', extra:'袋子', words:'帮忙 看看', pattern:'offer',
    group:'Food & shopping', art:'shop', place:'Clothes shopping', title:'Browse a shop',
    summary:'Respond to a sales assistant.', goal:'You’d like to browse on your own.',
    prompt:'需要帮忙吗', reading:'Xūyào bāngmáng ma?', english:'Do you need help?',
    key:'帮忙', write:'看', meaning:'help', topic:'Getting help', alternatives:['Picking a size','Choosing a color'],
    reply:'我先看看', sound:'Wǒ xiān kànkan.', translation:'I’ll just look around first.',
    other:'可以', otherMeaning:'Sure.'
  },
  {
    id:'stop', band:1, chunks:'这里 停车 行 吗', extra:'那里', words:'停车 这里', pattern:'route',
    group:'Travel', art:'taxi', place:'In a taxi', title:'Pick a drop-off',
    summary:'Help your driver find the right spot.', goal:'Ask to go a little farther.',
    prompt:'这里停车行吗', reading:'Zhèlǐ tíngchē xíng ma?', english:'Is it okay to stop here?',
    key:'停车', write:'车', meaning:'stop the car', topic:'Where to stop', alternatives:['When to leave','How to pay'],
    reply:'再往前一点', sound:'Zài wǎng qián yìdiǎn.', translation:'A little farther, please.',
    other:'可以', otherMeaning:'That’s fine.'
  },
  {
    id:'question', band:0, chunks:'有 问题 吗', extra:'没', words:'问题 有', pattern:'clarify',
    group:'Study', art:'study', place:'After class', title:'Speak up in class',
    summary:'Join the discussion after a lesson.', goal:'You have one question.',
    prompt:'有问题吗', reading:'Yǒu wèntí ma?', english:'Any questions?',
    key:'问题', write:'问', meaning:'question', topic:'Questions', alternatives:['Homework','Notes'],
    reply:'有一个', sound:'Yǒu yí ge.', translation:'I have one.',
    other:'不用了', otherMeaning:'No, thanks.'
  },
  {
    id:'pet', band:1, chunks:'你 想 养 什么 宠物', extra:'买', words:'宠物 想', pattern:'preference',
    group:'Friends', art:'cat', place:'Talking about pets', title:'Choose a pet',
    summary:'Talk about living with a pet.', goal:'You’d like to have a cat.',
    prompt:'你想养什么宠物', reading:'Nǐ xiǎng yǎng shénme chǒngwù?', english:'What kind of pet would you like?',
    key:'宠物', write:'猫', meaning:'pet', topic:'Pets', alternatives:['Music','Food'],
    reply:'我想养猫', sound:'Wǒ xiǎng yǎng māo.', translation:'I’d like to have a cat.',
    other:'我喜欢摇滚', otherMeaning:'I like rock music.'
  },
  {
    id:'solo', band:0, chunks:'一个 人 吗', extra:'两个', words:'人', pattern:'number',
    group:'Travel', art:'hotel', place:'At reception', title:'Travel solo',
    summary:'Confirm a detail of your booking.', goal:'You’re staying on your own.',
    prompt:'一个人吗', reading:'Yí ge rén ma?', english:'Just one person?',
    key:'一个人', write:'人', meaning:'one person', topic:'Number of guests', alternatives:['Length of stay','Number of bags'],
    reply:'是的', sound:'Shì de.', translation:'Yes.',
    other:'我们是同学', otherMeaning:'We’re classmates.'
  },
  {
    id:'repeat', band:1, chunks:'哪儿 不 懂', extra:'听', words:'最后 一句', pattern:'clarify',
    group:'Study', art:'class', place:'In class', title:'Clear up a doubt',
    summary:'Point out the part you missed.', goal:'You missed the last sentence.',
    prompt:'哪儿不懂', reading:'Nǎr bù dǒng?', english:'Which part didn’t you understand?',
    key:'不懂', write:'懂', meaning:'don’t understand', topic:'The confusing part', alternatives:['The next lesson','The classroom number'],
    reply:'最后一句', sound:'Zuìhòu yí jù.', translation:'The last sentence.',
    other:'半年了', otherMeaning:'Half a year.'
  },
  {
    id:'caller', band:1, chunks:'您 是 哪位', extra:'我', words:'是', pattern:'identity',
    group:'Calls', art:'phone', place:'On the phone', title:'Name the caller',
    summary:'Introduce yourself on a call.', goal:'Take the role of Xiao Zhang.',
    prompt:'您是哪位', reading:'Nín shì nǎ wèi?', english:'Who’s calling, please?',
    key:'哪位', write:'张', meaning:'who', topic:'Who is calling', alternatives:['Who to call back','What time it is'],
    reply:'我是小张', sound:'Wǒ shì Xiǎo Zhāng.', translation:'This is Xiao Zhang.',
    other:'听得见', otherMeaning:'I can hear you.'
  },
  {
    id:'distance', band:1, chunks:'还 有 多远', extra:'多久', words:'公里 大概', pattern:'number',
    group:'Travel', art:'park', place:'Out for a walk', title:'Estimate distance',
    summary:'Help a friend on the way there.', goal:'There’s about one kilometer to go.',
    prompt:'还有多远', reading:'Hái yǒu duō yuǎn?', english:'How much farther is it?',
    key:'多远', write:'远', meaning:'how far', topic:'Distance', alternatives:['Travel time','Direction'],
    reply:'大概一公里', sound:'Dàgài yì gōnglǐ.', translation:'About a kilometer.',
    other:'我走路', otherMeaning:'I’ll walk.'
  },
  {
    id:'leftovers', band:1, chunks:'剩下 的 菜 还要 吗', extra:'饭', words:'剩下 不用 谢谢', pattern:'decline',
    group:'Food & shopping', art:'lunch', place:'After dinner', title:'Finish a meal',
    summary:'Answer the server before you leave.', goal:'Politely decline the leftovers.',
    prompt:'剩下的菜还要吗', reading:'Shèngxia de cài hái yào ma?', english:'Would you like to keep the remaining food?',
    key:'剩下', write:'剩', meaning:'left over', topic:'Leftovers', alternatives:['Ordering dessert','Paying the bill'],
    reply:'不用了谢谢', sound:'Bú yòng le, xièxie.', translation:'No, thank you.',
    other:'可以', otherMeaning:'Sure.'
  },
  {
    id:'chores', band:1, chunks:'你 能 倒 垃圾 吗', extra:'我', words:'垃圾 等', pattern:'request',
    group:'Home', art:'kitchen', place:'Household chores', title:'Share the chores',
    summary:'Answer a request from your housemate.', goal:'Ask your housemate to wait a moment.',
    prompt:'你能倒垃圾吗', reading:'Nǐ néng dào lājī ma?', english:'Can you take out the trash?',
    key:'垃圾', write:'等', meaning:'trash', topic:'Taking out trash', alternatives:['Cooking dinner','Doing laundry'],
    reply:'等我一下', sound:'Děng wǒ yíxià.', translation:'Give me a moment.',
    other:'我喜欢城市', otherMeaning:'I like cities.'
  },
  {
    id:'meeting', band:1, chunks:'开会 了 吗', extra:'还没', words:'开会 开始', pattern:'late',
    group:'Work', art:'office', place:'At the office', title:'Check a meeting',
    summary:'Update a colleague who just arrived.', goal:'The meeting hasn’t started yet.',
    prompt:'开会了吗', reading:'Kāihuì le ma?', english:'Has the meeting started?',
    key:'开会', write:'会', meaning:'have a meeting', topic:'A meeting', alternatives:['A report','A deadline'],
    reply:'还没开始', sound:'Hái méi kāishǐ.', translation:'It hasn’t started yet.',
    other:'我来吧', otherMeaning:'I’ll do it.'
  },
  {
    id:'met', band:1, chunks:'你们 是 怎么 认识 的', extra:'我们', words:'认识 同学', pattern:'identity',
    group:'Friends', art:'friends', place:'Meeting new people', title:'Tell your story',
    summary:'Talk about how a friendship began.', goal:'You met in class.',
    prompt:'你们是怎么认识的', reading:'Nǐmen shì zěnme rènshi de?', english:'How did you two meet?',
    key:'认识', write:'学', meaning:'meet someone', topic:'How you met', alternatives:['Where you live','Your weekend plans'],
    reply:'我们是同学', sound:'Wǒmen shì tóngxué.', translation:'We’re classmates.',
    other:'我来做', otherMeaning:'I’ll do it.'
  },
  {
    id:'home', band:0, chunks:'你 在 家 吗', extra:'我', words:'家 在', pattern:'availability',
    group:'Home', art:'parcel', place:'A delivery', title:'Answer a courier',
    summary:'Say whether you can take a delivery.', goal:'You’re away from home.',
    prompt:'你在家吗', reading:'Nǐ zài jiā ma?', english:'Are you at home?',
    key:'在家', write:'家', meaning:'at home', topic:'Being at home', alternatives:['A parcel’s size','A phone number'],
    reply:'不在', sound:'Bú zài.', translation:'No, I’m out.',
    other:'是的', otherMeaning:'Yes.'
  },
  {
    id:'rain', band:2, chunks:'如果 明天 下雨 怎么办', extra:'下雪', words:'下雨 电影 如果', pattern:'contingency',
    group:'Friends', art:'cinema', place:'A rainy weekend', title:'Make a backup plan',
    summary:'Find something to do if it rains.', goal:'Suggest going to the movies instead.',
    prompt:'如果明天下雨怎么办', reading:'Rúguǒ míngtiān xiàyǔ zěnme bàn?', english:'What if it rains tomorrow?',
    key:'下雨', write:'雨', meaning:'rain', topic:'Rain', alternatives:['Snow','Heat'],
    reply:'那就改去看电影', sound:'Nà jiù gǎi qù kàn diànyǐng.', translation:'Let’s go to a movie instead.',
    other:'我刚上地铁', otherMeaning:'I just got on the subway.'
  },
  {
    id:'study', band:1, chunks:'你 学 了 多久', extra:'我', words:'多久 学', pattern:'duration',
    group:'Study', art:'study', place:'Language exchange', title:'Talk about studying',
    summary:'Tell someone about your Mandarin studies.', goal:'You started six months ago.',
    prompt:'你学了多久', reading:'Nǐ xué le duō jiǔ?', english:'How long have you been studying?',
    key:'多久', write:'年', meaning:'how long', topic:'Time spent learning', alternatives:['Your teacher’s name','Your next class'],
    reply:'半年了', sound:'Bàn nián le.', translation:'Half a year.',
    other:'最后一句', otherMeaning:'The last sentence.'
  },
  {
    id:'driving', band:1, chunks:'现在 方便 说话 吗', extra:'明天', words:'方便 说话 现在', pattern:'availability',
    group:'Calls', art:'taxi', place:'A call on the road', title:'Take a call later',
    summary:'Explain why you can’t talk right now.', goal:'You’re driving. Let the caller know.',
    prompt:'现在方便说话吗', reading:'Xiànzài fāngbiàn shuōhuà ma?', english:'Is now a good time to talk?',
    key:'方便', write:'车', meaning:'convenient', topic:'Whether you can talk', alternatives:['Who you’re calling','A bad connection'],
    reply:'我在开车', sound:'Wǒ zài kāichē.', translation:'I’m driving.',
    other:'现在不忙', otherMeaning:'I’m free now.'
  },
  {
    id:'deadline', band:2, chunks:'报告 什么时候 交', extra:'写', words:'之前', pattern:'when',
    group:'Work', art:'calendar', place:'At the office', title:'Set a deadline',
    summary:'Confirm when a report is due.', goal:'It’s due before Friday.',
    prompt:'报告什么时候交', reading:'Bàogào shénme shíhou jiāo?', english:'When is the report due?',
    key:'报告', write:'报', meaning:'report', topic:'A report', alternatives:['A delivery','A meeting'],
    reply:'周五之前', sound:'Zhōuwǔ zhīqián.', translation:'Before Friday.',
    other:'三号楼', otherMeaning:'Building three.'
  },
  {
    id:'city', band:1, chunks:'你 喜欢 城市 还是 农村', extra:'山区', words:'城市 喜欢', pattern:'preference',
    group:'Daily life', art:'city', place:'Where to live', title:'City or country',
    summary:'Talk about your ideal surroundings.', goal:'You prefer city life.',
    prompt:'你喜欢城市还是农村', reading:'Nǐ xǐhuan chéngshì háishi nóngcūn?', english:'Do you prefer cities or the countryside?',
    key:'城市', write:'市', meaning:'city', topic:'Where you prefer to live', alternatives:['Your work hours','Your weekend plans'],
    reply:'我喜欢城市', sound:'Wǒ xǐhuan chéngshì.', translation:'I like cities.',
    other:'我喜欢摇滚', otherMeaning:'I like rock music.'
  },
  {
    id:'budget', band:2, chunks:'旅行 预算 是 多少', extra:'时间', words:'预算 旅行 多少', pattern:'number',
    group:'Travel', art:'travel', place:'Planning a trip', title:'Set a budget',
    summary:'Talk through what you can spend.', goal:'You plan to spend about 3,000 yuan.',
    prompt:'旅行预算是多少', reading:'Lǚxíng yùsuàn shì duōshao?', english:'What’s the travel budget?',
    key:'预算', write:'块', meaning:'budget', topic:'The budget', alternatives:['The destination','The trip length'],
    reply:'大概三千块', sound:'Dàgài sān qiān kuài.', translation:'About 3,000 yuan.',
    other:'大概一公里', otherMeaning:'About one kilometer.'
  },
  {
    id:'driver', band:2, chunks:'能 在 路口 对面 等我 吗', extra:'旁边', words:'对面 蓝色 外套', pattern:'request',
    group:'Travel', art:'taxi', place:'A pickup point', title:'Meet your driver',
    summary:'Help your driver spot you.', goal:'Agree and mention your blue coat.',
    prompt:'能在路口对面等我吗', reading:'Néng zài lùkǒu duìmiàn děng wǒ ma?', english:'Can you wait across the intersection for me?',
    key:'路口', write:'蓝', meaning:'intersection', topic:'A meeting point', alternatives:['A fare','A departure time'],
    reply:'可以我穿蓝色外套', sound:'Kěyǐ, wǒ chuān lánsè wàitào.', translation:'Sure, I’m wearing a blue coat.',
    other:'我刚上地铁', otherMeaning:'I just got on the subway.'
  },
  {
    id:'swap', band:2, chunks:'这个 多了 半斤 可以 吗', extra:'一斤', words:'可以 那个', pattern:'permission',
    group:'Food & shopping', art:'market', place:'At the market', title:'Adjust an order',
    summary:'Respond when the fruit weighs too much.', goal:'Ask to swap the large one.',
    prompt:'这个多了半斤可以吗', reading:'Zhège duō le bàn jīn kěyǐ ma?', english:'It’s half a jin over. Is that okay?',
    key:'半斤', write:'斤', meaning:'half a jin, about 250 grams', topic:'Extra weight', alternatives:['Extra packaging','A change of price'],
    reply:'能把大的那个换掉吗', sound:'Néng bǎ dà de nàge huàn diào ma?', translation:'Could you swap the big one?',
    other:'可以', otherMeaning:'That’s fine.'
  },
  {
    id:'battery', band:2, chunks:'怎么 突然 挂 了', extra:'又', words:'手机 突然 刚才', pattern:'reason',
    group:'Calls', art:'phone', place:'Calling back', title:'Explain a dropped call',
    summary:'Tell a friend why you got cut off.', goal:'Your phone ran out of power.',
    prompt:'怎么突然挂了', reading:'Zěnme tūrán guà le?', english:'Why did you suddenly hang up?',
    key:'挂了', write:'电', meaning:'hung up', topic:'A call ending', alternatives:['A wrong number','A missed text'],
    reply:'刚才手机没电了', sound:'Gāngcái shǒujī méi diàn le.', translation:'My phone just ran out of battery.',
    other:'听得见', otherMeaning:'I can hear you.'
  },
  {
    id:'rest', band:2, chunks:'为什么 换了 训练 计划', extra:'学习', words:'训练 休息 计划', pattern:'reason',
    group:'Daily life', art:'gym', place:'At the gym', title:'Plan a rest day',
    summary:'Explain a change in your routine.', goal:'You’d like one more day off.',
    prompt:'为什么换了训练计划', reading:'Wèishénme huàn le xùnliàn jìhuà?', english:'Why did you change your training plan?',
    key:'训练计划', write:'休', meaning:'training plan', topic:'A change in training', alternatives:['A new gym','A team event'],
    reply:'我想多休息一天', sound:'Wǒ xiǎng duō xiūxi yì tiān.', translation:'I want an extra day of rest.',
    other:'晚上去', otherMeaning:'I go in the evening.'
  },
  {
    id:'refund', band:2, chunks:'你 希望 怎么 赔偿', extra:'我', words:'希望', pattern:'request',
    group:'Food & shopping', art:'shop', place:'Customer service', title:'Ask for a refund',
    summary:'Resolve a problem with a purchase.', goal:'You’d like all your money back.',
    prompt:'你希望怎么赔偿', reading:'Nǐ xīwàng zěnme péicháng?', english:'How would you like to be compensated?',
    key:'赔偿', write:'退', meaning:'compensation', topic:'Compensation', alternatives:['Payment methods','Delivery options'],
    reply:'我希望全额退款', sound:'Wǒ xīwàng quán’é tuìkuǎn.', translation:'I’d like a full refund.',
    other:'我先看看', otherMeaning:'I’ll just look around.'
  },
  {
    id:'delivery', band:2, chunks:'今天 送不到 可以 吗', extra:'明天', words:'明天 上午 可以', pattern:'permission',
    group:'Home', art:'parcel', place:'A delayed delivery', title:'Move a delivery',
    summary:'Find another time for a parcel.', goal:'Ask for delivery tomorrow morning.',
    prompt:'今天送不到可以吗', reading:'Jīntiān sòng bu dào kěyǐ ma?', english:'Is it okay if we can’t deliver today?',
    key:'送不到', write:'送', meaning:'can’t deliver', topic:'A delivery delay', alternatives:['A missing item','A delivery fee'],
    reply:'那就明天上午送吧', sound:'Nà jiù míngtiān shàngwǔ sòng ba.', translation:'Then please deliver it tomorrow morning.',
    other:'再往前一点', otherMeaning:'A little farther.'
  },
  {
    id:'absence', band:2, chunks:'你 为什么 没 参加 聚会', extra:'我', words:'聚会 加班 参加', pattern:'reason',
    group:'Friends', art:'friends', place:'Catching up', title:'Explain an absence',
    summary:'Tell a friend why you missed a party.', goal:'You had to work late that day.',
    prompt:'你为什么没参加聚会', reading:'Nǐ wèishénme méi cānjiā jùhuì?', english:'Why didn’t you come to the party?',
    key:'聚会', write:'班', meaning:'party', topic:'Missing a gathering', alternatives:['Hosting a dinner','Arriving early'],
    reply:'我那天加班', sound:'Wǒ nà tiān jiābān.', translation:'I worked overtime that day.',
    other:'我们是同学', otherMeaning:'We’re classmates.'
  },
  {
    id:'mandarin', band:2, chunks:'你 觉得 学 中文 有意思 吗', extra:'英语', words:'有意思 容易 觉得', pattern:'opinion',
    group:'Study', art:'study', place:'Language exchange', title:'How’s Mandarin?',
    summary:'Share how learning Chinese feels.', goal:'You find it interesting but challenging.',
    prompt:'你觉得学中文有意思吗', reading:'Nǐ juéde xué Zhōngwén yǒu yìsi ma?', english:'Do you find learning Chinese interesting?',
    key:'有意思', write:'意', meaning:'interesting', topic:'Interest in learning', alternatives:['Time spent studying','Your class schedule'],
    reply:'有意思但不容易', sound:'Yǒu yìsi, dàn bù róngyì.', translation:'It’s interesting, but it isn’t easy.',
    other:'半年了', otherMeaning:'Half a year.'
  },
  {
    id:'jobs', band:2, chunks:'你 为什么 想 换 工作', extra:'我', words:'东西 为什么', pattern:'reason',
    group:'Work', art:'office', place:'An interview', title:'Change jobs',
    summary:'Explain what you want from a new job.', goal:'You want to learn new things.',
    prompt:'你为什么想换工作', reading:'Nǐ wèishénme xiǎng huàn gōngzuò?', english:'Why do you want to change jobs?',
    key:'换工作', write:'工', meaning:'change jobs', topic:'A job change', alternatives:['A project deadline','A pay rise'],
    reply:'我想学新东西', sound:'Wǒ xiǎng xué xīn dōngxi.', translation:'I want to learn new things.',
    other:'周五之前', otherMeaning:'Before Friday.'
  },
  {
    id:'detour', band:2, chunks:'这条 路 在 施工 怎么 过去', extra:'那条', words:'施工 穿过 公园', pattern:'route',
    group:'Travel', art:'park', place:'Giving directions', title:'Find a detour',
    summary:'Help someone get past roadworks.', goal:'Tell them to go through the park.',
    prompt:'这条路在施工怎么过去', reading:'Zhè tiáo lù zài shīgōng, zěnme guòqu?', english:'This road is under construction. How do we get across?',
    key:'施工', write:'园', meaning:'construction', topic:'Getting past roadworks', alternatives:['Finding a taxi','Paying a fare'],
    reply:'穿过公园就能到对面', sound:'Chuānguò gōngyuán jiù néng dào duìmiàn.', translation:'Go through the park to get to the other side.',
    other:'大概一公里', otherMeaning:'About a kilometer.'
  },
  {
    id:'frozen', band:2, chunks:'视频 怎么 卡住 了', extra:'又', words:'视频 网络', pattern:'reason',
    group:'Calls', art:'phone', place:'A video call', title:'Fix a frozen call',
    summary:'Respond to a video interruption.', goal:'You’ll try another network.',
    prompt:'视频怎么卡住了', reading:'Shìpín zěnme kǎzhù le?', english:'Why did the video freeze?',
    key:'卡住', write:'换', meaning:'freeze', topic:'A frozen video', alternatives:['A silent microphone','A lost phone'],
    reply:'我换个网络试试', sound:'Wǒ huàn ge wǎngluò shìshi.', translation:'I’ll try another network.',
    other:'我是小张', otherMeaning:'This is Xiao Zhang.'
  },
  {
    id:'shipping', band:2, chunks:'运费 谁 来 付', extra:'车费', words:'谁 我们', pattern:'volunteer',
    group:'Work', art:'parcel', place:'Shipping an order', title:'Cover shipping',
    summary:'Agree on delivery costs.', goal:'Your team will pay for shipping.',
    prompt:'运费谁来付', reading:'Yùnfèi shéi lái fù?', english:'Who will pay for shipping?',
    key:'运费', write:'费', meaning:'shipping cost', topic:'Delivery costs', alternatives:['Delivery dates','Order quantities'],
    reply:'我们来付', sound:'Wǒmen lái fù.', translation:'We’ll pay.',
    other:'最多三天', otherMeaning:'Three days at most.'
  },
  {
    id:'online', band:2, chunks:'你 怎么看 网上 购物', extra:'学习', words:'购物 网上 觉得', pattern:'opinion',
    group:'Daily life', art:'shop', place:'Online shopping', title:'Share an opinion',
    summary:'Talk about shopping online.', goal:'You think it’s really convenient.',
    prompt:'你怎么看网上购物', reading:'Nǐ zěnme kàn wǎngshàng gòuwù?', english:'What do you think about online shopping?',
    key:'网上购物', write:'购', meaning:'online shopping', topic:'Shopping online', alternatives:['Social media','Working online'],
    reply:'我觉得很方便', sound:'Wǒ juéde hěn fāngbiàn.', translation:'I find it very convenient.',
    other:'我走路', otherMeaning:'I’ll walk.'
  },
  {
    id:'visitor', band:2, chunks:'你 会 给 第一次 来的 人 什么 建议', extra:'第二次', words:'建议 预约 提前', pattern:'advice',
    group:'Travel', art:'travel', place:'Travel advice', title:'Give a travel tip',
    summary:'Help someone plan their first visit.', goal:'Recommend booking online in advance.',
    prompt:'你会给第一次来的人什么建议', reading:'Nǐ huì gěi dì yī cì lái de rén shénme jiànyì?', english:'What advice would you give a first-time visitor?',
    key:'建议', write:'约', meaning:'advice', topic:'Advice for visitors', alternatives:['The price of a ticket','The length of a visit'],
    reply:'提前在网上预约', sound:'Tíqián zài wǎngshàng yùyuē.', translation:'Book online in advance.',
    other:'大概三千块', otherMeaning:'About 3,000 yuan.'
  },
  {
    id:'limit', band:1, chunks:'你 可以 等 几天', extra:'几周', words:'等 可以', pattern:'duration',
    group:'Work', art:'calendar', place:'Making a deal', title:'Set a time limit',
    summary:'Agree on a reasonable wait.', goal:'Three days is the longest you can wait.',
    prompt:'你可以等几天', reading:'Nǐ kěyǐ děng jǐ tiān?', english:'How many days can you wait?',
    key:'几天', write:'天', meaning:'how many days', topic:'How long you can wait', alternatives:['Why you can’t come','When you can meet'],
    reply:'最多三天', sound:'Zuìduō sān tiān.', translation:'Three days at most.',
    other:'我们来付', otherMeaning:'We’ll pay.'
  },
  {
    id:'training', band:3, chunks:'你 怎么 平衡 训练 和 学习', extra:'工作', words:'平衡 运动 安排', pattern:'route',
    group:'Daily life', art:'gym', place:'Daily routines', title:'Make time to train',
    summary:'Balance studying with exercise.', goal:'You exercise in the evenings.',
    prompt:'你怎么平衡训练和学习', reading:'Nǐ zěnme pínghéng xùnliàn hé xuéxí?', english:'How do you balance training and studying?',
    key:'平衡', write:'运', meaning:'balance', topic:'Balancing two routines', alternatives:['Choosing a sport','Joining a class'],
    reply:'我把运动安排在晚上', sound:'Wǒ bǎ yùndòng ānpái zài wǎnshang.', translation:'I schedule my workouts in the evening.',
    other:'我想学新东西', otherMeaning:'I want to learn new things.'
  },
  {
    id:'gift', band:2, chunks:'收到 不喜欢 的 礼物 怎么办', extra:'喜欢', words:'礼物 收到 谢谢', pattern:'contingency',
    group:'Friends', art:'parcel', place:'A gift from a friend', title:'Accept a gift',
    summary:'Navigate an awkward moment.', goal:'You’d still thank the person.',
    prompt:'收到不喜欢的礼物怎么办', reading:'Shōudào bù xǐhuan de lǐwù zěnme bàn?', english:'What if you get a gift you don’t like?',
    key:'礼物', write:'礼', meaning:'gift', topic:'An unwanted gift', alternatives:['A late invitation','A missed call'],
    reply:'我还是会谢谢对方', sound:'Wǒ háishi huì xièxie duìfāng.', translation:'I’d still thank them.',
    other:'我喜欢城市', otherMeaning:'I like cities.'
  },
  {
    id:'videos', band:2, chunks:'你 觉得 短视频 有 什么 缺点', extra:'优点', words:'缺点 浪费 时间', pattern:'opinion',
    group:'Daily life', art:'phone', place:'Social media', title:'Talk about videos',
    summary:'Discuss your screen habits.', goal:'Mention how easily you lose time.',
    prompt:'你觉得短视频有什么缺点', reading:'Nǐ juéde duǎn shìpín yǒu shénme quēdiǎn?', english:'What are the downsides of short videos?',
    key:'缺点', write:'点', meaning:'drawback', topic:'Drawbacks', alternatives:['Popular topics','Editing tips'],
    reply:'容易浪费时间', sound:'Róngyì làngfèi shíjiān.', translation:'It’s easy to waste time.',
    other:'我觉得很方便', otherMeaning:'I find it convenient.'
  },
  {
    id:'remote', band:3, chunks:'你 认为 远程 办公 效率 高 吗', extra:'低', words:'认为', pattern:'opinion',
    group:'Work', art:'office', place:'At work', title:'Discuss remote work',
    summary:'Talk about productivity at home.', goal:'Say it depends on the kind of work.',
    prompt:'你认为远程办公效率高吗', reading:'Nǐ rènwéi yuǎnchéng bàngōng xiàolǜ gāo ma?', english:'Do you think remote work is efficient?',
    key:'远程办公', write:'性', meaning:'working remotely', topic:'Remote work', alternatives:['Commuting costs','Finding a job'],
    reply:'要看工作的性质', sound:'Yào kàn gōngzuò de xìngzhì.', translation:'It depends on the nature of the work.',
    other:'我们来付', otherMeaning:'We’ll pay.'
  },
  {
    id:'growth', band:3, chunks:'经济 发展 和 环境 保护 怎样 兼顾', extra:'城市', words:'经济 环境 保护 考虑', pattern:'advice',
    group:'Daily life', art:'city', place:'A discussion', title:'Discuss growth',
    summary:'Share a view on growth and nature.', goal:'Say that environmental costs should count.',
    prompt:'经济发展和环境保护怎样兼顾', reading:'Jīngjì fāzhǎn hé huánjìng bǎohù zěnyàng jiāngù?', english:'How can we balance economic growth and environmental protection?',
    key:'环境保护', write:'环', meaning:'environmental protection', topic:'Growth and the environment', alternatives:['Work and family','Time and money'],
    reply:'应该把环境成本考虑进去', sound:'Yīnggāi bǎ huánjìng chéngběn kǎolǜ jìnqu.', translation:'We should take environmental costs into account.',
    other:'我喜欢城市', otherMeaning:'I like cities.'
  },
];
export const sceneById=(id?:string)=>scenes.find(x=>x.id===id);
export const sceneTopics=[...new Set(scenes.map(scene=>scene.group))];
