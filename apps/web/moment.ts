import {icon,wordmark} from './symbols.js';
import {freehand} from './context.js';
type Clip=(line:string)=>string|undefined;
const scenes=[
 ['At the café','You want your coffee without sugar.','要加糖吗？','Yào jiā táng ma?','Would you like sugar?','糖','sugar','不用了谢谢','Bú yòng le, xièxie.','No, thanks.','Sugar','Milk','Ice','小杯就行','A small one is fine.'],
 ['At lunch','You already have enough food.','需要米饭吗','Xūyào mǐfàn ma?','Would you like rice?','米饭','rice','不用了','Bú yòng le.','No, thanks.','A drink','Rice','The bill','我喝水。','I’ll have water.'],
 ['Meeting friends','A friend wants to bring someone. Say yes.','可以带朋友来吗','Kěyǐ dài péngyou lái ma?','Can I bring a friend?','朋友','friend','可以','Kěyǐ.','Sure.','A gift','A pet','A friend','不用了','No, thanks.']
];
const goals=['Order coffee','Choose a side','Make plans'];
const situations=['Café','Lunch','Friends'];
const badges=['cafe','lunch','friends'];
const titles=['Tell the barista how you like it.','Respond to an offer at lunch.','Answer a friend about dinner.'];

export function exchange(index:number,py:boolean,again=false){
 const [place,,question,reading,english,,,reply,sound,meaning]=scenes[index];
 return `<section class="keepsake"><div class="eyebrow">${icon(badges[index])} ${place} · Sample exchange</div>
  <div class="bubble"><b lang="zh-Hans">${question}${question.endsWith('？')?'':'？'}</b>${py?'<small lang="zh-Latn">'+reading+'</small>':''}<p>${english}</p></div>
  <div class="bubble mine"><b lang="zh-Hans">${reply}</b>${py?'<small lang="zh-Latn">'+sound+'</small>':''}<p>${meaning}</p></div>
  ${again?'<button class="secondary" data-action="repeat-exchange">'+icon('repeat')+'Try the exchange again</button>':''}</section>`;
}
export function sceneDeck(index:number,quiet:boolean,primary=true){
 return `<div class="scene-deck">
  <div class="scene-tabs" role="group" aria-label="Choose a situation">
  ${situations.map((name,n)=>`<button data-action="choose-scene-${n}" aria-pressed="${n===index}">${icon(badges[n])}${name}</button>`).join('')}
  </div>
  <div class="cover setting-${index}">
    <div class="place">${icon('pin')}${scenes[index][0]}</div>
    <h1 tabindex="-1">${goals[index]}</h1>
    <p>${titles[index]}</p>
    <button class="${primary?'primary':'secondary'}" data-action="scene-preview">${icon(quiet?'proof':'listening')}${quiet?'Read and reply':'Listen and reply'}</button>
  </div>
 </div>`;
}
export function moment(host:HTMLElement,clip:Clip,exit:()=>void,start=0,quiet=false,pinyin=true,finish?:(scene:number,practice:boolean)=>void){
 let recall=true,helped=false;
 let i=start,step=0,reading=quiet,heard=false,player:HTMLAudioElement|undefined;
 const stop=()=>{player?.pause();player=undefined;host.querySelector('.sounds')?.classList.remove('sounds')};
 function play(line:string){
  stop();const src=clip(line),playButton=host.querySelector<HTMLElement>('[data-m=play]');
  const failed=()=>{stop();if(step===0&&!reading){reading=true;draw()}else host.querySelector('[role=status]')!.textContent='Audio unavailable. Read the line above.'};
  if(!src){failed();return}
  const a=player=new Audio(src);a.onerror=()=>{if(player===a)failed()};
  playButton?.classList.add('sounds');
  a.onended=()=>{if(player===a)playButton?.classList.remove('sounds')};
  a.play().catch(()=>{if(player===a)failed()})
 }
 function draw(){
  const [place,goal,q,py,en,key,meaning,answer,ap,translation,a,b,c,other,ot]=scenes[i];
  const button=(id:string,label:string,cls='')=>'<button type="button" class="'+cls+'" data-m="'+id+'">'+label+'</button>';
  const wave='<span class="pulse" aria-hidden="true">'+[9,17,24,13,20,10].map((h,n)=>'<i style="height:'+h+'px;animation-delay:-'+n*.13+'s"></i>').join('')+'</span>';
  const replay=button('play',wave+(heard||step?'Replay':'Listen'),'listen');
  const phrase='<div class="phrase" lang="zh-Hans">'+q.replace(key,'<mark>'+key+'</mark>')+(q.endsWith('？')?'':'？')+'</div>'+(pinyin?'<div>'+py+'</div>':'');
  const pick=(ids:string[])=>ids.map((v,n)=>button(String(n),v,'pick')).join('');
  host.innerHTML=`<main class="moment"><header>${wordmark}${button('exit',start<0?'Sign in':'Back to Today','light')}</header>
   <div class="spread"><div class="print setting-${i}"><div class="caption">${icon(badges[i])}${place}</div></div>
   <div class="copy"><div class="steps">${[0,1,2].map((n)=>'<span class="'+(n<=step?'on':'')+'">'+['Understand','Reply','Compare'][n]+'</span>').join('')}</div>
   <h1 tabindex="-1">${step===0?['Catch the barista’s question.','What’s the waiter offering?','What’s your friend asking?'][i]:step===1?goal:recall?'Compare your reply':['Declining sugar','Declining rice','Welcoming a friend'][i]}</h1>
   ${step===0?(reading?phrase:replay)+button('mode',reading?'Listen instead':'Read instead','light')+(heard||reading?'<p>What are they asking about?</p>'+pick([a,b,c]):'<p class="hint">Listen for one word. You can replay it.</p>'):
   step===1&&recall?phrase+'<p>'+en+'</p><p>Say your reply or think it through. Your microphone stays off.</p>'+button('play','Hear the question','light')+button('compare','Show a sample reply','listen')+button('options','Help me choose','light'):
   step===1?phrase+'<p>'+en+' · <b>'+key+' = '+meaning+'</b></p>'+button('memory','Try without choices →','light')+pick((i===1?[other,answer]:[answer,other]).map(v=>'<span lang="zh-Hans">'+v+'</span>'))+button('play','Hear the question','light'):
   '<div class="exchange-note">'+(recall?'One possible reply':helped?'With a hint':'Your chosen reply')+'</div>'+phrase+'<p>'+en+'</p><div class="reply"><div lang="zh-Hans">'+answer+'</div>'+(pinyin?ap+'<br>':'')+translation+'</div>'+'<div class="replay-tools" role="group" aria-label="Listen again or practice">'+button('play',icon('listen')+'Hear question')+button('answer',icon('listen')+'Hear reply')+button('ink',icon('write')+'Write '+key.slice(-1))+button('retry',icon('repeat')+'Try again')+'</div>'+(finish?button('practice','Continue to daily practice '+icon('next'),'listen')+button('remember','See in My Chinese','light'):'')+(finish&&i===2?'':button('next',i===2?(start<0?'Continue to sign in':'Back to Today'):'Next scene '+icon('next'),finish?'light':'listen'))}
   <div role="status"></div></div></div></main>`;
  window.scrollTo(0,0);host.querySelector('h1')?.focus({preventScroll:true});
  host.onclick=e=>{
   const el=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-m]');if(!el)return;
   const action=el.dataset.m!;
   if(finish&&step===2&&(action==='practice'||action==='remember')){
    stop();host.onclick=null;finish(i,action==='practice');return
   }
   if(action==='exit'||(action==='next'&&i===2)){stop();host.onclick=null;exit();return}
   if(action==='play'||action==='answer'){if(!heard&&!step){heard=true;draw()}play(action==='answer'?answer:q);return}
   stop();
   if(action==='memory'||action==='options'){recall=action==='memory';draw();return}
   if(action==='compare'){step=2;draw();return}
   if(action==='retry'){reading=quiet;step=0;recall=true;heard=false;helped=false;draw();return}
   if(action==='ink'){freehand(key.slice(-1));return}
   if(action==='mode'){reading=!reading;if(!reading){heard=true;draw();play(q);return}}
   else if(action==='next'){i++;reading=quiet;step=0;heard=false;recall=true;helped=false}
   else if(Number(action)===(step===0?i:i===1?1:0))step++;
   else{helped=true;el.classList.add('wrong');host.querySelector('[role=status]')!.textContent=step===0?'The key word is '+key+' ('+meaning+'). Try again.':other+' means “'+ot+'” '+goal;return}
   draw()
  }
 }
 if(i<0)i=0;
 draw()
}
