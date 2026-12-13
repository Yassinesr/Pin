import {pinyin} from 'pinyin-pro';
import type {Analysis} from './coach.js';
import {escapeText as esc} from './onboarding.js';
const han=(t:string)=>t.replace(/[^\u3400-\u9fff]/g,'');
export function surface(text:string):{char:string;base:string;initial:string;final:string;tone:number}[]{
 if(/[。，！？、；]/.test(text))return text.split(/[。，！？、；]/).filter(Boolean).flatMap(surface);
 const raw=pinyin(text,{type:'array',toneType:'num',nonZh:'removed'});
 const chars=han(text),tones=raw.map(s=>+(s.match(/[1-5]$/)?.[0]??5));
 const syllables=raw.map((s,i)=>{
  const next=tones[i+1];
  let tone=tones[i];
  if(tone===3&&next===3)tone=2;
  if(chars[i]==='不'&&next===4)tone=2;
  if(chars[i]==='一'&&chars[i-1]!=='第'&&next&&next!==5)tone=next===4?2:4;
  const base=s.replace(/[1-5]$/,'');
  const initial=base.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])/u)?.[0]??'';
  return {char:chars[i],base,initial,final:base.slice(initial.length),tone};
 });
 return syllables;
}
export function quality(x:Float32Array){
 let power=0,clipped=0;
 for(const v of x){power+=v*v;if(Math.abs(v)>.995)clipped++}
 if(x.length<2400||power/x.length<.00001||!Number.isFinite(power))return 'Too little clear sound. Move closer and record again.';
 if(clipped/x.length>.08)return 'The recording is distorted. Move a little farther from the microphone.';
 return '';
}
export function contour(x:Float32Array,start:number,end:number){
 const out:number[]=[];
 for(let i=Math.floor(start*16000);i+640<=Math.min(end*16000,x.length);i+=160){
  let best=.68,lag=0;
  for(let l=40;l<240;l++){
   let ab=0,aa=0,bb=0;
   for(let j=i;j<i+400;j+=2){const a=x[j],b=x[j+l];ab+=a*b;aa+=a*a;bb+=b*b}
   const corr=ab/Math.sqrt(aa*bb)-l*.0002;
   if(aa>.002&&corr>best){best=corr;lag=l}
  }
  if(lag)out.push(12*Math.log2(16000/lag));
 }
 if(out.length<6)return [];
 const median=(a:number[])=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
 const center=median(out),clean=out.filter(v=>Math.abs(v-center)<7);
 if(clean.length<out.length*.75)return [];
 return Array.from({length:6},(_,i)=>median(clean.slice(Math.floor(i*clean.length/6),Math.ceil((i+1)*clean.length/6)))-center);
}
const graph=(v:number[],color:string)=>'<polyline stroke="'+color+'" fill="none" stroke-width="2.5" points="'+v.map((n,i)=>[i*38+5,38-n*5].join(',')).join(' ')+'"/>';
const shape=(a:number[])=>a[5]-a[0]>2?'rising':a[0]-a[5]>2?'falling':'level or curved';
export function diagnose(target:string,a:Analysis,ref?:Analysis){
 const problem=quality(a.samples);
 if(problem)return {note:problem,html:''};
 const want=surface(target),got=surface(a.text);
 if(!want.length||!a.spans.length||a.spans.some(s=>!(s.conf>=.78)))return {note:'Uncertain transcript. Replay and try a shorter phrase.',html:''};
 if(want.length!==got.length)return {note:'I heard '+got.length+' syllables for '+want.length+' expected. Try one phrase at a time.',html:''};
 if(ref&&surface(ref.text).map(x=>x.base).join(' ')!==want.map(x=>x.base).join(' '))return {note:'The recognizer struggled with the reference. Compare by ear instead.',html:''};
 const mismatch=want.findIndex((x,i)=>x.base!==got[i].base);
 if(mismatch>=0){
  const w=want[mismatch],g=got[mismatch],part=w.initial!==g.initial?'initial':'final';
  return {note:'Check '+w.char+' · listen for the '+part+' in '+w.base+'. I heard something closer to '+g.base+'.',html:''};
 }
 const spans=(b:Analysis)=>b.spans.flatMap(s=>[...han(s.word)].map((_,i,arr)=>({...s,start:s.start+(s.end-s.start)*i/arr.length,end:s.start+(s.end-s.start)*(i+1)/arr.length,approx:arr.length>1})));
 const mine=spans(a),theirs=ref&&han(ref.text)===han(target)?spans(ref):[];
 let note='',html='';
 want.forEach((w,i)=>{
  const s=mine[i],r=theirs[i];if(!s||!r||!ref||r.conf<.8||s.word!==r.word)return;
  const x=contour(a.samples,s.start,s.end),y=contour(ref.samples,r.start,r.end);
  if(!x.length||!y.length)return;
  if(!note&&!s.approx&&!r.approx&&shape(x)!==shape(y)&&w.tone!==5)note=w.char+' · your pitch sounded '+shape(x)+'. Listen to the '+shape(y)+' movement in the model.';
  html+='<details><summary>'+esc(w.char)+' · '+esc(w.base)+' · '+(w.tone===5?'neutral':'tone '+w.tone)+'</summary><svg viewBox="0 0 200 76" role="img" aria-label="Relative pitch comparison">'+graph(y,'currentColor')+graph(x,'#d18a18')+'</svg><small>Amber is yours · '+(s.approx||r.approx?'estimated boundaries':'aligned by the recognizer')+'</small></details>';
 });
 const gaps=a.spans.filter((s,i)=>i&&s.start-a.spans[i-1].end>.85).length;
 return {note:note||(gaps?'Try connecting the words across the long pause.':'The recognized syllables match. Compare the sound by ear.'),html:html?'<section><b>Pitch comparison</b><small>Practice cues only · tone marks are estimates.</small>'+html+'</section>':''};
}
