import {freehand} from './context.js';
type Clip=(line:string)=>string|undefined;
const scenes=[
 ['At the café','You want your coffee without sugar.','要加糖吗？','Yào jiā táng ma?','Would you like sugar?','糖','sugar','不用了谢谢','Bú yòng le, xièxie.','No, thanks.','Sugar','Milk','Ice','小杯就行','A small one is fine.'],
 ['At lunch','You already have enough food.','需要米饭吗','Xūyào mǐfàn ma?','Would you like rice?','米饭','rice','不用了','Bú yòng le.','No, thanks.','A drink','Rice','The bill','我喝水。','I’ll have water.'],
 ['Meeting friends','A friend wants to bring someone. Say yes.','可以带朋友来吗','Kěyǐ dài péngyou lái ma?','Can I bring a friend?','朋友','friend','可以','Kěyǐ.','Sure.','A gift','A pet','A friend','不用了','No, thanks.']
];
function art(i:number){
 const steam=[0,1,2].map(n=>'<path class="curl" style="animation-delay:-'+n*.8+'s" d="M'+(184+n*36)+' 127q-16-17 0-33t0-33"/>').join('');
 return `<svg class="still" viewBox="0 0 440 328" aria-hidden="true" fill="none" stroke="#222328" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
 <circle cx="217" cy="164" r="137" fill="#FFF0CE" stroke="none"/>
 <path d="M30 270h380M78 285h56m173 0h56" stroke-width="2"/>
 <g fill="#222328"><ellipse cx="218" cy="261" rx="142" ry="10"/>
 <path d="M89 97q0 19 15 19-15 0-15 19 0-19-15-19 15 0 15-19M341 57q0 15 12 15-12 0-12 15 0-15-12-15 12 0 12-15" stroke-width="2"/></g>
 ${i===2?'<g fill="#FFC34B"><circle cx="155" cy="177" r="75"/><circle cx="285" cy="177" r="75" fill="#fff"/></g><path d="M138 161v8m31-8v8m98-8v8m31-8v8m-155 22q10 14 21 0m109 0q10 14 21 0M201 80l-8-20m27 16V48m19 32 10-20"/>':`
 <g stroke-width="5">${steam}</g>
 <path d="M75 237q22 29 145 27t145-27Z" fill="#fff"/>
 ${i===0?'<path fill="#FFC34B" fill-rule="evenodd" d="M286 150h38a34 34 0 010 68h-38Zm14 16v36h22a18 18 0 000-36Z"/><path d="M121 142h184v29q0 48-49 66h-84q-51-18-51-66Z" fill="#FFC34B"/><ellipse cx="213" cy="142" rx="92" ry="13" fill="#fff"/><ellipse cx="213" cy="146" rx="75" ry="7" fill="#222328"/><path d="M140 168q0 26 17 39" stroke="#fff" stroke-width="7"/>':'<path d="M123 156q-3-21 23-24 2-22 25-17 12-26 39-9 25-24 47 4 31-6 31 21 27 1 28 25" fill="#fff"/><path d="M100 155h240q-14 62-79 75v8h-82v-8q-65-13-79-75Z" fill="#FFC34B"/><path d="M269 127l74-87m-51 98 74-79"/>'}
 <path d="M194 182v7m43-7v7m-34 9q11 13 23 0" stroke-width="5"/>
 ${i===0?'<g fill="#fff" stroke-width="3"><path d="M65 231l23-11 26 10v29l-24 11-25-10Z"/><path d="M65 231l25 10 24-11m-24 11v29"/><path d="M104 248l22-10 25 8v24l-22 9-25-8Z"/><path d="M104 248l25 8 22-10m-22 10v23"/></g>':''}`}
 </svg>`
}
const goals=['Order coffee','Choose a side','Make plans'];
export function sceneDeck(index:number,quiet:boolean){
 return `<div class="scene-deck"><div class="scene-tabs" role="group" aria-label="Choose a situation">${scenes.map(([name],n)=>`<button data-action="choose-scene-${n}" aria-pressed="${n===index}">${name}</button>`).join('')}</div>
 <div class="cover"><div><small>ONE EXCHANGE</small><h1 tabindex="-1">${goals[index]}</h1>
 <p>${['Tell the barista how you like it.','Respond to an offer at lunch.','Answer a friend about dinner.'][index]}</p></div>${art(index)}</div>
 <button class="primary" data-action="scene-preview">${quiet?'Read and reply':'Listen and reply'} <span aria-hidden="true">→</span></button></div>`
}
export function moment(host:HTMLElement,clip:Clip,exit:()=>void,start=0,quiet=false,pinyin=true){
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
  host.innerHTML=`<div class="moment"><header><strong>Pīn<span>.</span></strong>${button('exit',start<0?'Sign in':'Back to Today','light')}</header>
   <div class="spread"><div class="print">${art(i)}<div class="caption">0${i+1} &nbsp; / &nbsp; ${place}</div></div>
   <div class="copy"><div class="steps">${[0,1,2].map((n)=>'<span class="'+(n<=step?'on':'')+'">'+['Catch','Reply','Compare'][n]+'</span>').join('')}</div>
   <h1 tabindex="-1">${step===0?['Catch the barista’s question.','What’s the waiter offering?','What’s your friend asking?'][i]:step===1?goal:recall?'How did yours sound?':['You declined sugar.','You declined rice.','You welcomed a friend.'][i]}</h1>
   ${step===0?(reading?phrase:replay)+button('mode',reading?'Listen instead':'Read instead','light')+(heard||reading?'<p>What are they asking about?</p>'+pick([a,b,c]):'<p class="hint">Listen for one word. You can replay it.</p>'):
   step===1&&recall?phrase+'<p>'+en+'</p><p>Say your reply or think it through. Your microphone stays off.</p>'+button('play','Hear the question','light')+button('compare','Show a sample reply','listen')+button('options','Help me choose','light'):
   step===1?phrase+'<p>'+en+' · <b>'+key+' = '+meaning+'</b></p>'+button('memory','Try without choices →','light')+pick((i===1?[other,answer]:[answer,other]).map(v=>'<span lang="zh-Hans">'+v+'</span>'))+button('play','Hear the question','light'):
   '<div class="exchange-note">'+(recall?'One possible reply':helped?'With a hint':'Your chosen reply')+'</div>'+phrase+'<p>'+en+'</p><div class="reply"><div lang="zh-Hans">'+answer+'</div>'+(pinyin?ap+'<br>':'')+translation+'</div>'+button('play','Hear question','light')+button('answer','Hear reply','light')+button('ink','Write '+key.slice(-1),'light')+button('retry','Try again','light')+button('next',i===2?(start<0?'Continue to sign in':'Back to Today'):'Next scene →','listen')}
   <div role="status"></div></div></div></div>`;
  host.querySelector('h1')?.focus({preventScroll:true});
  host.onclick=e=>{
   const el=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-m]');if(!el)return;
   const action=el.dataset.m!;
   if(action==='exit'||(action==='next'&&i===2)){stop();host.onclick=null;exit();return}
   if(action==='play'||action==='answer'){if(!heard&&!step){heard=true;draw()}play(action==='answer'?answer:q);return}
   stop();
   if(action==='memory'||action==='options'){recall=action==='memory';draw();return}
   if(action==='compare'){step=2;draw();return}
   if(action==='retry'){step=0;recall=true;heard=false;helped=false;draw();return}
   if(action==='ink'){freehand(key.slice(-1));return}
   if(action==='mode'){reading=!reading;if(!reading){heard=true;draw();play(q);return}}
   else if(action==='next'){i++;step=0;heard=false;recall=true;helped=false}
   else if(Number(action)===(step===0?i:i===1?1:0))step++;
   else{helped=true;el.classList.add('wrong');host.querySelector('[role=status]')!.textContent=step===0?'The key word is '+key+' ('+meaning+'). Try again.':other+' means “'+ot+'” '+goal;return}
   draw()
  }
 }
 if(i<0)i=0;
 draw()
}
