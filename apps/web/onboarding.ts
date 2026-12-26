import {sceneReading} from './scene-readings.js';
import {topicChoices} from './topics.js';
import {pinyin} from 'pinyin-pro';
import {icon,wordmark} from './symbols.js';
import {mixControls} from './mix-controls.js';
import type {FollowUpCharacter,OnboardingProgress} from '../../packages/learning-engine/onboarding.js';

export const escapeText = (value: string) => value.replace(/[&<>"']/g, char =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]!));

export function pronunciation(hanzi: string, enabled: boolean, supplied?: string): string {
  if (!enabled || !/\p{Script=Han}/u.test(hanzi)) return '';
  const reading = supplied ?? sceneReading(hanzi) ?? pinyin(hanzi, {segmentit: 2}).replace(/\s+([。？！、，])/g,'$1');
  return '<span class="pinyin-line" lang="zh-Latn">' + escapeText(reading) + '</span>';
}

type Choice = {value:string; label:string; example?:string; note?:string};
const focuses: readonly Choice[] = [
  {value:'listening', label:'Understand people at normal speed'},
  {value:'reading', label:'Read more comfortably'},
  {value:'beginner', label:'Build my Mandarin from scratch'},
  {value:'starting-point', label:'Find my starting point'},
];
const levels: readonly Choice[] = [
  {value:'new', label:'Just starting', example:'谢谢！'},
  {value:'short', label:'A simple question', example:'这个多少钱？'},
  {value:'everyday', label:'A change of plans', example:'你们先点菜吧，我还在路上。'},
  {value:'complex', label:'A plan with a condition', example:'要是下雨，我们就改天去。'},
  {value:'unsure', label:'Not sure'},
];

interface Exercise {text:string; choices:readonly string[]; correct:number; scene:string; pinyin:string; recording?:string}
const beginner:Exercise={text:'谢谢！',choices:['Hello','Thank you','See you later'],correct:1,scene:'Someone holds the door for you.',pinyin:'Xièxie!'};
const greeting:Exercise={text:'你好！',choices:['Hello','Thank you','See you later'],correct:0,scene:'A neighbor greets you in the hallway.',pinyin:'Nǐ hǎo!'};
const price:Exercise={text:'这个多少钱？',choices:['How much is this?','Where did you buy it?','Which one is yours?'],correct:0,scene:'Someone picks up a bag at a market.',pinyin:'Zhège duōshao qián?'};
const arrival:Exercise={text:'我快到了。',choices:['I just left.','I’m running late.','I’m almost there.'],correct:2,scene:'A friend sends you an update before dinner.',pinyin:'Wǒ kuài dào le.'};
const evening:Exercise={text:'要是下雨，我们就改到明天吧。',choices:['Let’s go tomorrow if it rains.','It stopped raining, so we can go now.','Let’s go even if it rains.'],correct:0,scene:'A friend is making plans for an outdoor movie.',pinyin:'Yàoshi xiàyǔ, wǒmen jiù gǎi dào míngtiān ba.'};

const dinner:Exercise={text:'我还在路上，你们先点菜吧。',choices:['Order before they arrive','Wait before ordering','Ask for the bill'],correct:0,scene:'A friend texts you',pinyin:'Wǒ hái zài lùshang, nǐmen xiān diǎncài ba.'};

// These short contrasts are practice only. Keep the delayed example unseen.
type Contrast = {key:string; idea:string; next:Exercise; later:Exercise};
export function contrast(level:OnboardingProgress['level']):Contrast {
  switch(level){
    case 'new':return {
      key:'谢谢',idea:'谢谢 thanks someone. Add 你 to say who you’re thanking.',
      next:{scene:'A neighbor sends this. What are they doing?',text:'谢谢你帮我。',pinyin:'Xièxie nǐ bāng wǒ.',choices:['Saying goodbye','Saying hello','Thanking you for helping'],correct:2},
      later:{scene:'What is this person doing?',text:'谢谢大家！',pinyin:'Xièxie dàjiā!',choices:['Greeting everyone','Thanking everyone','Saying goodbye'],correct:1}
    };
    case 'short':return {
      key:'多少钱',idea:'多少钱 asks about the price. Look just before it to see what’s being priced.',
      next:{scene:'At a fruit stall, what do you want to know?',text:'两个多少钱？',pinyin:'Liǎng ge duōshao qián?',choices:['The price of one','The price of two','How many are left'],correct:1},
      later:{scene:'What does the customer want to know?',text:'一共多少钱？',pinyin:'Yígòng duōshao qián?',choices:['The price of each item','The change due','The total price'],correct:2}
    };
    case 'complex':return {
      key:'要是',idea:'要是 introduces a condition. 就 points to what happens if it comes true.',
      next:{scene:'When should you call?',text:'要是找不到我，就给我打电话。',pinyin:'Yàoshi zhǎo bu dào wǒ, jiù gěi wǒ dǎ diànhuà.',choices:['After you find me','If you can’t find me','Before leaving home'],correct:1},
      later:{scene:'When will you take a taxi?',text:'要是赶不上地铁，我们就打车吧。',pinyin:'Yàoshi gǎn bu shàng dìtiě, wǒmen jiù dǎchē ba.',choices:['Before the subway opens','Whenever it rains','If we miss the subway'],correct:2}
    };
    default:return {
      key:'先',idea:'先 marks what happens first. Look at the action right after it.',
      next:{scene:'You get this message at the cinema. What should you do?',text:'你先进去吧，我去买票。',pinyin:'Nǐ xiān jìnqu ba, wǒ qù mǎi piào.',choices:['Buy the tickets','Wait outside','Go in ahead'],correct:2},
      later:{text:'你先回家吧，我还得加班。',pinyin:'Nǐ xiān huí jiā ba, wǒ hái děi jiābān.',scene:'What should you do?',choices:['Work late too','Go home ahead','Wait for them'],correct:1}
    };
  }
}

export function firstExercise(progress:OnboardingProgress, recordingFor:(text:string)=>string|undefined=()=>undefined): Exercise {
  const {focus,level,firstAnswer,step}=progress;
  if(progress.transfer)return contrast(level).next;
  const start=level==='new'||focus==='beginner'?beginner:level==='complex'?evening:level==='short'?price:arrival;
  if(progress.guided&&focus==='reading'&&level==='everyday')return dinner;
  let exercise=start;
  if(focus==='starting-point'&&firstAnswer!==undefined){
    if(start===beginner)exercise=firstAnswer===start.correct?price:greeting;
    else if(firstAnswer===start.correct)exercise=start===arrival?evening:arrival;
    else exercise=start===price?beginner:price;
  }else if(start===beginner&&focus!=='listening'&&focus!=='starting-point'&&step!=='encounter'){
    exercise={...beginner,text:'谢谢你！',pinyin:'Xièxie nǐ!'};
  }
  return {...exercise,recording:recordingFor(exercise.text)};
}

const followUps:Record<FollowUpCharacter,Exercise>={
  he:{text:'他已经在门口等了。',choices:['He is already waiting.','She is already waiting.','They are already waiting.'],correct:0,scene:'What does 他 tell you?',pinyin:'Tā yǐjīng zài ménkǒu děng le.'},
  she:{text:'她说晚上有空。',choices:['He says he’s free.','She says she’s free.','They’re both free.'],correct:1,scene:'What does 她 tell you?',pinyin:'Tā shuō wǎnshang yǒu kòng.'},
  book:{text:'你桌上的那本书是谁的？',choices:['A bag','A phone','A book'],correct:2,scene:'What is the person asking about?',pinyin:'Nǐ zhuō shàng de nà běn shū shì shéi de?'},
  listen:{text:'你听得见我吗？',choices:['Can you see me?','Can you hear me?','Can you help me?'],correct:1,scene:'What is someone asking during a call?',pinyin:'Nǐ tīng de jiàn wǒ ma?'},
  arrive:{text:'你几点到公司？',choices:['What time do you get to work?','What time do you leave work?','What time does work end?'],correct:0,scene:'What does this message ask?',pinyin:'Nǐ jǐ diǎn dào gōngsī?'},
};
type Button=(label:string,action:string,primary?:boolean,disabled?:boolean)=>string;
const chinese=(text:string)=>'<span lang="zh-Hans">'+escapeText(text)+'</span>';
const options=(name:string,choices:readonly Choice[])=>'<fieldset class="options onboarding-options"><legend class="visually-hidden">Choose one</legend>'+choices.map((x,i)=>
  '<label>'+(name==='onboard-focus'?'<i class="symbol">'+icon(['sprout','bag','clock','messages'][i])+'</i>':'')+
  '<input type="radio" name="'+name+'" value="'+x.value+'"><span><strong>'+escapeText(x.label)+'</strong>'+
  (x.example?chinese(x.example):'')+(x.note?'<small>'+escapeText(x.note)+'</small>':'')+'</span></label>').join('')+'</fieldset>';
const answers=(q:Exercise)=>options('onboard-answer',[...q.choices,'Not sure'].map((label,i)=>({label,value:String(i)})));
const heading=(copy:string)=>'<h1 tabindex="-1">'+escapeText(copy)+'</h1>';
function lessonNote(q:Exercise,level:OnboardingProgress['level']){
  const readings:Record<string,string>={
    '我还在路上，你们先点菜吧。':'I’m still on my way. Go ahead and order without me.',
    '你先进去吧，我去买票。':'Go in ahead of me. I’ll buy the tickets.',
    '你先回家吧，我还得加班。':'Go home without me. I still have to work late.',
    '要是下雨，我们就改到明天吧。':'If it rains, let’s move it to tomorrow.',
    '要是找不到我，就给我打电话。':'If you can’t find me, give me a call.',
    '要是赶不上地铁，我们就打车吧。':'If we miss the subway, let’s take a taxi.',
    '两个多少钱？':'How much for two?',
    '一共多少钱？':'How much is it altogether?',
    '谢谢大家！':'Thank you, everyone!',
    '谢谢你帮我。':'Thanks for helping me.'
  };
  const link=contrast(level);
  return '<aside class="pattern">'+(readings[q.text]?'<p>'+readings[q.text]+'</p>':'')+
    '<span lang="zh-Hans">'+link.key+'</span>'+link.idea.slice(link.key.length)+'</aside>';
}

const feedback=(q:Exercise, answer:number, showPinyin:boolean)=>heading(answer===q.correct?'You understood it.':'Here’s what it means.')+
 '<div class="hanzi" lang="zh-Hans">'+escapeText(q.text)+'</div>'+pronunciation(q.text,showPinyin,q.pinyin)+'<p>'+escapeText(q.choices[q.correct])+'</p>';

export function onboardingView(progress:OnboardingProgress|undefined, showPinyin:boolean, btn:Button, heard=false, writtenFallback=false, recordingFor?:(text:string)=>string|undefined):string {
  if(!progress||progress.guided)return guidedSetup(progress,showPinyin,btn);
  const step=progress?.step;
  const number=step?['focus','level','pinyin','encounter','try','feedback'].indexOf(step)+1:0;
  const segments=Array.from({length:6},(_,i)=>'<i class="'+(i<number?'filled':'')+'"></i>').join('');
  const header=step
    ? '<header class="setup-header"><button aria-label="Back" data-action="onboard-back">Back</button><div class="setup-progress" role="progressbar" aria-label="Setup progress" aria-valuemin="0" aria-valuemax="6" aria-valuenow="'+number+'">'+segments+'</div><b class="small-wordmark">Pīn</b></header>'
    : '<header class="setup-brand">Pīn</header>';
  let body:string;
  if (!progress) body=heading('Set up your practice.')+'<p>Choose a focus, set your pinyin preference, and try an everyday phrase.</p>'+btn('Get started','onboard-start',true)+btn('Skip setup','onboard-skip');
  else if(step==='focus') body=heading('What would you like to do?')+options('onboard-focus',focuses)+btn('Continue','onboard-focus',true,true);
  else if(step==='level') body=heading('How much Mandarin feels familiar?')+'<p>Choose the hardest example you usually understand.</p>'+options('onboard-level',levels)+btn('Continue','onboard-level',true,true);
  else if(step==='pinyin') body=heading('Show pinyin with Chinese?')+'<p>You can change this anytime in Settings.</p>'+options('onboard-pinyin',[
    {value:'show',label:'Show pinyin',example:'我快到了。',note:'Wǒ kuài dào le.'},
    {value:'hide',label:'Hide pinyin',example:'我快到了。'},
  ])+btn('Continue','onboard-pinyin',true,true);
  else {
    const q=firstExercise(progress,recordingFor);
    if(step==='encounter') body=heading('Meet an everyday phrase.')+'<p>'+q.scene+'</p><div class="hanzi" lang="zh-Hans">'+escapeText(q.text)+'</div>'+pronunciation(q.text,showPinyin,q.pinyin)+'<p>'+q.choices[q.correct]+'</p>'+btn('Try it','onboard-try',true);
    else if(step==='feedback') body=feedback(q,progress.answer!,showPinyin)+btn('Start daily practice','onboard-done',true);
    else {
      const wantsAudio=progress.focus==='listening'||progress.focus==='starting-point'&&progress.firstAnswer!==undefined;
      const audio=wantsAudio&&q.recording&&!writtenFallback;
      body=heading(audio?'What did you hear?':'What does this mean?')+
        (progress.focus==='starting-point'?'<p class="quiet">Starting check · '+(progress.firstAnswer===undefined?'1':'2')+' of 2</p>':'')+'<p>'+q.scene+'</p>'+
        (audio?btn('Play audio','onboard-play')+btn('Use written example','onboard-written'):
          (wantsAudio?'<p class="quiet">Audio is unavailable for this example. Try it in writing.</p>':'')+
          '<div class="hanzi" lang="zh-Hans">'+escapeText(q.text)+'</div>')+
        (audio&&!heard?'':answers(q)+btn(progress.focus==='starting-point'&&progress.firstAnswer===undefined?'Continue':'Check answer','onboard-answer',true,true))+
        (progress.focus==='starting-point'?btn('Skip check','onboard-done'):'');
    }
  }
  return '<main class="training onboarding" data-step="'+(step??'welcome')+'">'+header+body+'</main>';
}

export function hanziFollowUpView(id:FollowUpCharacter, answer:number|null, showPinyin:boolean, btn:Button):string {
  const q=followUps[id];
  return '<main class="training onboarding"><div class="eyebrow">Character revisit</div>'+
    (answer===null?heading(q.scene)+'<div class="hanzi" lang="zh-Hans">'+escapeText(q.text)+'</div>'+
      answers(q)+btn('Check answer','hanzi-answer',true,true)+btn('Not now','hanzi-close'):
      feedback(q,answer,showPinyin)+btn('Back to Today','hanzi-close',true))+'</main>';
}

function guidedSetup(progress:OnboardingProgress|undefined, showPinyin:boolean, btn:Button):string {
  const step=progress?.step??'focus';
  let body:string;
  if(step==='focus'){
    body='<header class="setup-brand"><div>'+wordmark+
      '<button class="skip" data-action="onboard-skip">Skip '+icon('chevron')+'</button></div></header>'+
      '<div class="setup-form">'+heading('What feels familiar?')+
      '<p>Pick the last line you understand.</p>'+
      options('onboard-focus',[
        {value:'beginner',label:'Start from scratch',example:'谢谢！'},
        {value:'short',label:'A quick question',example:'这个多少钱？'},
        {value:'reading',label:'Running late',example:'你们先点菜吧，我还在路上。'},
        {value:'complex',label:'Weighing options',example:'与其在这儿等，不如先去取票。'},
      ])+
      '<label class="reading-choice">'+icon('languages')+'Pinyin<select name="reading-support" aria-label="Pinyin support"><option value="auto">Match my level</option><option value="on">Show pinyin</option><option value="off">Hide pinyin</option></select>'+icon('select')+'</label>'+
      '<details class="goals"><summary>My goals and topics · Optional</summary>'+
      '<fieldset><legend>Choose any that fit</legend>'+[['listen','Follow speech'],['reply','Reply aloud'],['write','Remember characters'],['life','Everyday life']].map(([value,t])=>'<label><input type="checkbox" name="goal" value="'+value+'">'+t+'</label>').join('')+'</fieldset>'+topicChoices()+'</details>'+
      btn('Continue','onboard-focus',true,true)+
      '<button class="placement-link" data-action="placement">Take a short check instead '+icon('chevron')+'</button></div>';
  }else{
    const q=firstExercise(progress!);

    const returning=progress!.focus==='reading';
    const steps=returning?['focus','try','transfer']:['focus','encounter','try','transfer'];
    const index=progress!.transfer?steps.length-Number(step!=='feedback'):
      step==='feedback'?steps.length-1:steps.indexOf(step);
    const meter='<div class="setup-progress" role="progressbar" aria-label="Completed setup steps" aria-valuemin="0" aria-valuemax="'+steps.length+'" aria-valuenow="'+index+'">'+steps.map((_,i)=>'<i class="'+(i<index?'filled':'')+'"></i>').join('')+'</div>';
    const toggle='<button class="secondary" data-action="guided-pinyin" aria-pressed="'+showPinyin+'">'+(showPinyin?'Hide pinyin':'Show pinyin')+'</button>';
    const phrase='<div class="hanzi" lang="zh-Hans">'+escapeText(q.text)+'</div>';
    if(step==='feedback'){
      const answer=progress!.answer!;
      const status=answer===q.correct?'good':answer===q.choices.length?'neutral':'bad';
      const label=status==='good'?(progress!.clueShown&&!progress!.transfer?'Correct with help':'Correct'):status==='neutral'?'Not sure':'Incorrect';
      body='<article id="feedback" tabindex="-1" class="'+status+'"><strong>'+label+'</strong></article>'+
        feedback(q,answer,showPinyin)+lessonNote(q,progress!.level)+
        (progress!.transfer?`<fieldset class="pace"><legend>How long do you usually have?</legend>
          <div>${[0,3,5,10].map(minutes=>'<label><input type="radio" name="pace" value="'+minutes+'" '+(!minutes?'checked':'')+'><span>'+(minutes?minutes+' min':'Flexible')+'</span></label>').join('')}</div>
        </fieldset>${mixControls('listen',true)}<p class="quiet">A new message will be ready tomorrow.</p>`:
          btn('Try another situation','guided-transfer',true))+
        btn('Start daily practice','onboard-done',!!progress!.transfer);
    }else if(step==='encounter')body=heading('Thank someone')+'<p>'+q.scene+'</p>'+phrase+pronunciation(q.text,showPinyin,q.pinyin)+'<p>Thank you.</p>'+toggle+btn('Try it','onboard-try',true);
    else if(progress!.transfer){
      body='<div class="eyebrow">New situation</div>'+heading(q.scene)+phrase+
        pronunciation(q.text,showPinyin,q.pinyin)+toggle+answers(q)+btn('Check answer','onboard-answer',true,true);
    }else {
      const clues=q===dinner?'先 means “first”.':progress!.level==='short'?'多少钱 asks about a price.':'要是 introduces a condition.';
      body=heading(returning?q.scene:'What does this mean?')+phrase+pronunciation(q.text,showPinyin,q.pinyin)+
        (returning?'<div class="setup-tools">'+toggle+btn('Easier','guided-easier',false,progress!.level==='short')+btn('Harder','guided-harder',false,progress!.level==='complex')+'</div>':toggle)+
        (returning?(progress!.clueShown?'<aside class="cue">'+clues+'</aside>':btn('Reveal a clue','guided-reveal')):'')+
        answers(q)+btn('Check answer','onboard-answer',true,true);
    }
    body='<header class="setup-header">'+btn('Back','guided-back')+meter+'</header>'+body;
  }
  return '<main class="training onboarding'+(step==='focus'?' welcome':'')+'">'+body+'</main>';
}

export function messageRevisit(answer:number|null,showPinyin:boolean,btn:Button,level?:OnboardingProgress['level']):string{
  const link=contrast(level), q=link.later;
  return '<main class="training onboarding"><div class="eyebrow">Back in practice</div>'+
    (answer===null?heading(q.scene)+'<div class="hanzi" lang="zh-Hans">'+q.text+'</div>'+
      '<p>Try this one without pinyin.</p>'+
      answers(q)+btn('Check answer','hanzi-answer',true,true)+btn('Not now','hanzi-close'):
      feedback(q,answer,showPinyin)+lessonNote(q,level)+
      (answer===q.correct?'':'<details class="comparison"><summary>Compare another example</summary>'+
        '<p lang="zh-Hans">'+link.next.text+'</p>'+pronunciation(link.next.text,showPinyin,link.next.pinyin)+
        '<p>'+link.next.choices[link.next.correct]+'</p></details>')+
      btn('Back to Today','hanzi-close',true))+'</main>';
}
