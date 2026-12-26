import type {Release} from '../../packages/learning-engine/content.js';
import {sceneTargets} from '../../packages/learning-engine/scene-plan.js';
import {pronunciation} from './onboarding.js';
import {deviceControls} from './reply-media.js';
import {followUp,savedReplies} from './follow-up.js';
import {turn} from '../../packages/learning-engine/continuations.js';
import {active,evidence,journal,replyDrills,personal,related,replyQueue,replyDue,type Entry} from '../../packages/learning-engine/encounters.js';
import {sceneById,type Scene} from './scene-library.js';
import {shuffled} from '../../packages/learning-engine/shuffle.js';
import type {Snapshot} from '../../packages/learning-engine/session.js';
import {icon,wordmark} from './symbols.js';

const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const button=(action:string,label:string,kind='light')=>'<button type="button" class="'+kind+'" data-action="scene:'+action+'">'+label+'</button>';
const main=(action:string,label:string)=>button(action,label,'primary');
const line=(s:string)=>'<span lang="zh-Hans">'+s+'</span>';
const prompt=(s:Scene)=>s.prompt.replace(/？?$/,'？');
const response=(s:Scene)=>s.reply==='不用了谢谢'?'不用了，谢谢。':s.reply;
const transcript=(s:Scene,py:boolean,en:boolean)=>'<div class="utterance">'+line(prompt(s))+(py?'<small lang="zh-Latn">'+s.reading+'</small>':'')+(en?'<p>'+s.english+'</p>':'')+'</div>';
const replay=(s:Scene)=>button('listen:'+s.id,icon('listen')+'Question')+button('voice:'+s.id,icon('play')+'Reply');
const choices=(v:Entry,s:Scene)=>shuffled([s.topic,...s.alternatives],v.id+s.id);
const example=(s:Scene,py:boolean)=>'<div class="utterance own">'+line(response(s))+(py?'<small lang="zh-Latn">'+s.sound+'</small>':'')+'<p>'+s.translation+'</p></div>';
export function chooseTopic(v:Entry,n:string):Partial<Entry>{
 const s=sceneById(v.scene)!;
 const hit=choices(v,s)[Number(n)]===s.topic;
 return {attempts:v.attempts+1,first:v.first??(hit?'match':n==='unsure'?'unsure':'miss'),
   phase:hit||n==='unsure'?'reply':'hear',hint:v.hint||!hit,meaning:v.meaning||n==='unsure',transcript:v.transcript||!hit};
}

function savedTools(state:Snapshot,s:Scene){
 const p=personal(state,s.id);
 return '<div class="phrase-tools">'+button('save:'+s.id,icon(p?.saved?'done':'proof')+(p?.saved?'Saved · Remove':'Save to My Chinese'))+
  button('edit:'+s.id,p?.example?'Edit my example':'Make it mine')+'</div>'+
  (p?.example?'<p class="personal-line">My version · '+line(escape(p.example))+'</p>':'');
}
function challenge(state:Snapshot,s:Scene){
 const p=personal(state,s.id);
 const status=p?.challenge;
 const task=s.pattern==='decline'?'Politely turn down an offer in Mandarin.':'Try this reply the next time a similar moment comes up.';
 return '<details class="challenge"><summary>'+icon('pin')+({later:'Saved for later',accepted:'Your challenge',attempted:'Tried it · self-reported',used:'Used in real life · self-reported'}[status!]??'Try it outside Pīn')+'</summary>'+
  '<p>'+task+' Or imagine the scene at home and rehearse both parts.</p>'+
  '<div class="phrase-tools">'+button('accepted:'+s.id,'Accept')+button('later:'+s.id,'Save for later')+button('skip:'+s.id,'Skip')+
  button('attempted:'+s.id,'I tried it')+button('used:'+s.id,'I used it')+button('note:'+s.id,'What happened?')+'</div></details>'+
  (p?.note?'<p>My note · '+escape(p.note)+'</p>':'');
}
function variation(state:Snapshot,s:Scene){
 const other=related(state,s);
 return other?button('related:'+s.id,icon('repeat')+'Try another situation · '+other.title):'';
}
// These are optional retrieval prompts. Answers are never put in the event log.
export function followUpDrills(v:Entry,py:boolean,clip:(text:string)=>string|undefined=()=>undefined){
 const drills=replyDrills(v);
 if(!drills.length)return '';
 return '<section class="scene-drills"><h2>Try your replies again</h2><small>Optional · ungraded</small>'+
  drills.map(({prompt,alternative},i)=>{
   const [q,en,reply,meaning]=prompt;
   const hear=(text:string,part:string,label:string)=>{
    if(v.mode==='quiet')return '';
    const key='drill:'+i+'-'+part;
    return clip(text)?button(key,'Hear '+label):deviceControls(button(key,'Device voice · '+label));
   };
   const sample=(text:string,label:string,other=false)=>'<p>'+line(escape(text))+pronunciation(text,py)+'<br>'+escape(label)+'</p>'+
    hear(text,other?'b':'a',other?'other reply':'reply');
   return '<p>'+line(escape(q))+pronunciation(q,py)+'</p>'+hear(q,'q','question')+'<p>Think of a reply in Mandarin.</p>'+
    '<details><summary>Compare with an example</summary><p>'+escape(en)+'</p>'+sample(reply,meaning)+
    (alternative?sample(alternative[2],alternative[3],true):'')+'</details>';
  }).join('')+'<small role="status"></small></section>';
}
export function keyDrill(r:Release,s:Scene,py:boolean){
 const {items}=sceneTargets(r,s);
 if(items.length>1&&items.some(q=>q.stimulus===s.key))return '';
 return '<section class="scene-drills"><small>Optional · ungraded</small><p>How would you say “'+escape(s.meaning)+'” in Mandarin?</p>'+
  '<details><summary>Reveal the expression</summary><p>'+line(escape(s.key))+pronunciation(s.key,py)+'</p></details></section>';
}
export function encounterView(state:Snapshot,preview=false,clip:(key:string)=>string|undefined=()=>undefined,release?:Release){
 const v=active(state)!,s=sceneById(v.scene)!;
 const quiet=v.mode==='quiet',spoken=v.mode==='speak',py=state.preferences?.pinyin!==false;
 const other=v.variationOf&&sceneById(v.variationOf);
 const mine=personal(state,s.id)?.example||(other&&s.pattern==='decline'&&other.pattern===s.pattern?personal(state,other.id)?.example:undefined);
 const version=mine?'<div class="takeaway"><small>Your own example · ungraded</small><p>'+line(escape(mine))+'</p></div>':'';
 const show=()=>transcript(s,py,true)+example(s,py)+(quiet?'':'<div class="phrase-tools">'+replay(s)+'</div>');
 const audio=quiet?'':'<div class="phrase-tools">'+button('listen:'+s.id,icon('listen')+(v.plays?'Replay':'Listen'))+button('slow:'+s.id,'Slow · 0.75×')+'</div>';
 const message=mine?'Try recalling your own version'+(spoken?' aloud.':'.'):spoken?'Say your reply aloud. Your microphone stays off.':'Think of a reply in Mandarin.';
 const signingIn=v.phase==='example'&&(!v.continuation||v.continuation.round===3&&v.continuation.compared);
 const goal='<p class="intention">'+s.goal+'</p>';
 let title='',body='',position=0;
 switch(v.phase){
 case 'hear':
  title='What are they asking about?';
  body=audio+(v.unavailable?'<p>Audio unavailable. Read the question instead.</p>':'')+
   (v.transcript?transcript(s,v.pinyin,v.meaning):'')+
   (v.hint?'<p class="clue">'+line(s.key)+' · '+s.meaning+'</p>':'')+
   '<div class="phrase-tools">'+(!v.hint?button('hint','Key word'):'')+(!v.transcript?button('transcript','Transcript'):(!v.pinyin?button('pinyin','Pinyin'):'')+(!v.meaning?button('meaning','Meaning'):''))+'</div>'+
   (v.plays||v.transcript?choices(v,s).map((t,i)=>button('pick:'+i,t,'pick')).join('')+button('pick:unsure','I’m not sure'):'<p>Listen for the key word, or open the transcript.</p>');
  break;
 case 'reply':
  position=1;title=v.previous?'Remember your reply?':'Your turn';
  body=(v.transcript||v.hint||v.replyHelp?transcript(s,v.pinyin||v.hint&&py,true):audio+button('help','Read the question'))+goal+'<p>'+message+'</p>'+
   main('compare',spoken?'I said it · Compare':'Compare my reply')+button('show','Teach me a reply');
  break;
 case 'example':
  position=1;title='One way to reply';
  if(v.continuation){title='';body=followUp(state,v,preview,clip);break}
  body=show()+(other?version:'')+main('more','Keep talking · 2 more questions')+
   (preview?button('signin','Continue to sign in')+button('again','Try again'):
    button('practice','Practice this exchange')+savedTools(state,s));
  break;
 case 'return':
  position=2;title='Back to the conversation';
  body=audio+(quiet||v.returnHelp?transcript(s,false,v.returnHelp):button('return-help','Read the question'))+goal+
   '<p>'+message+'</p>'+main('reflect','Compare with the example')+button('show-again','Show me the reply');
  break;
 case 'reflection':
  position=2;title='How did that feel?';
  body=show()+version+'<p>Choose what fits. This is a self-check.</p>'+main('remembered','It came to mind')+button('learning','I’m still working on it');
  break;
 case 'ending':
  position=3;title=s.title;
  const drill=release?keyDrill(release,s,py):'';
  body=(drill?drill+'<details><summary>Read the exchange again</summary>'+show()+'</details>':show())+'<div class="takeaway">'+evidence(state,v).map(m=>'<p>'+m+'</p>').join('')+'</div>'+
   savedTools(state,s)+main('finish','Finish')+button('journal','Open My Chinese')+challenge(state,s)+variation(state,s);
 }
 return '<main class="moment exchange-flow"><header>'+wordmark+(preview?(signingIn?'':button('signin','Sign in')):button('pause','Pause'))+'</header><div class="spread">'+
  '<div class="print setting-'+s.art+'"><div class="caption">'+icon('pin')+s.place+'</div></div><div class="copy">'+
  '<div class="steps">'+(preview?['Listen','Reply']:['Listen','Reply','Recall','Keep']).map((t,i)=>'<span class="'+(i<=position?'on':'')+'" '+(position===i?'aria-current="step"':'')+'>'+(quiet&&i===0?'Read':t)+'</span>').join('')+'</div>'+
  (v.variationOf?'<small>Earlier · '+sceneById(v.variationOf)!.title+' · a different situation</small>':'')+
  (title?'<h1 tabindex="-1">'+title+'</h1>':'')+body+'<p data-audio-status role="status"></p></div></div></main>';
}
export function collection(state:Snapshot){
 const {visits,personal:entries}=journal(state);
 const reviews=replyQueue(state),due=reviews.filter(x=>replyDue(x)<=Date.now()).length;
 const review=reviews.length?'<section class="kept-list">'+button('review','<span>Review my replies<small>'+reviews.length+' queued · '+
  (due?due+' due':'Next on '+new Date(replyDue(reviews[0])).toLocaleDateString('en',{month:'short',day:'numeric'}))+'</small></span>'+icon('chevron'),'visit-row')+'</section>':'';
 const recent=[...new Set([...visits].reverse().map(v=>v.scene))];
 const saved=entries.map(p=>p.scene);
 const card=(id:string)=>{
  const s=sceneById(id)!,p=personal(state,id),v=[...visits].reverse().find(x=>x.scene===id);
  const py=state.preferences?.pinyin!==false;
  return '<details class="kept" data-kept="'+s.id+'"><summary><i class="thumbnail setting-'+s.art+'"></i><span>'+
   (reviews.some(x=>x.scene===id)?'Reply queued for review':line(escape(p?.example||p?.second||p?.third||p?.alternate||response(s))))+'<small>'+s.title+' · '+(p?.challenge==='used'?'Used in real life · self-report':p?.example||p?.second||p?.third||p?.alternate?'My example':p?.saved?'Saved':'Practiced')+'</small></span></summary>'+
   transcript(s,py,true)+example(s,py)+(state.preferences?.sound==='quiet'?'':'<div class="phrase-tools">'+replay(s)+'</div>')+
   (v?'<div class="takeaway">'+evidence(state,v).map(t=>'<p>'+t+'</p>').join('')+'</div>':'')+
   (!state.run&&!active(state)?main('repeat:'+id,'Practice again')+variation(state,s):'')+
   savedTools(state,s)+savedReplies(state,id)+challenge(state,s)+(p?button('delete:'+id,'Remove my saved content'):'')+'</details>';
 };
 return review+(saved.length?'<section class="kept-list"><h2>My expressions</h2>'+saved.map(card).join('')+'</section>':'')+
  (recent.length?'<section class="kept-list"><h2>My conversations</h2>'+recent.map(id=>saved.includes(id)?
   button('open:'+id,'<span>'+sceneById(id)!.title+'<small>'+evidence(state,[...visits].reverse().find(x=>x.scene===id)!)[0]+'</small></span>'+icon('chevron'),'visit-row'):card(id)).join('')+'</section>':'');
}

// User-authored examples never enter the course, microphone, or external coach.
export function personalEditor(state:Snapshot,s:Scene,note:boolean,save:(value:string)=>void,round?:2|3,attempt='',alternate=false){
 const p=personal(state,s.id);
 const dialog=document.createElement('dialog');
 dialog.className='entry-editor';
 dialog.setAttribute('aria-labelledby','editor-title');
 const current=active(state);
 const currentTurn=current?.scene===s.id&&current.phase==='example'?current.continuation:undefined;
 const follow=round&&turn(s.id,round,currentTurn?.variation,round===2?currentTurn?.branch:alternate);
 const models=follow?[follow[2]]:s.pattern==='decline'?['不用了，谢谢。','不用，谢谢。','不用了。']:s.id==='music'?['我喜欢摇滚','我喜欢音乐。']:s.id==='city'?['我喜欢城市','我喜欢农村']:[s.reply];
 dialog.innerHTML='<form method="dialog"><header><h2 id="editor-title">'+(note?'What happened?':'Make it mine')+'</h2><button value="cancel">Cancel</button></header>'+
  (note?'': '<p>'+(follow?'<span lang="zh-Hans">'+follow[0]+'</span> · '+follow[1]:'Start with an example or write your own line.')+'</p><div class="phrase-tools">'+models.map(x=>'<button type="button" lang="zh-Hans">'+x+'</button>').join('')+'</div>')+
  '<label>'+(note?'My experience':'My example')+'<textarea autofocus maxlength="240" rows="3" autocomplete="off"></textarea></label>'+
  '<small>Saved with your progress. Personal writing is ungraded. Leave blank to remove it.</small><button value="save" class="primary">Save</button></form>';
 const input=dialog.querySelector('textarea')!;
 input.value=(note?p?.note:round===2?p?.second:alternate?p?.alternate:round===3?p?.third:p?.example)??attempt;
 dialog.querySelectorAll<HTMLButtonElement>('[type=button]').forEach(b=>b.onclick=()=>{input.value=b.textContent!;input.focus()});
 dialog.onclose=()=>{if(dialog.returnValue==='save')save(input.value.trim().replace(/\s+/g,' '));dialog.remove()};
 document.body.append(dialog);dialog.showModal();
}
