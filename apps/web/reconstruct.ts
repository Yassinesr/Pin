import {GUIDES,guide,type Activity,type Ink,type Point,RECONSTRUCT_MAX_POINTS,RECONSTRUCT_MAX_STROKES} from '../../packages/learning-engine/reconstruct.js';
type Button=(label:string,action:string,primary?:boolean,disabled?:boolean)=>string;
const grid='<path class="reconstruct-grid" d="M50 0V100 M0 50H100 M0 0L100 100 M100 0L0 100"/>';
const lines=(ink:Ink)=>ink.map(s=>'<polyline points="'+s.map(p=>p.join(',')).join(' ')+'"/>').join('');
const paths=(g:NonNullable<ReturnType<typeof guide>>,mode:'model'|'ghost'|'animate')=>g.paths.map((p,i)=>'<path class="reconstruct-'+mode+'" style="--stroke-delay:'+i*240+'ms" d="'+p+'"/>').join('');
const sheet=(g:NonNullable<ReturnType<typeof guide>>,ink:Ink,mode:'model'|'ghost'|'animate'|'blank',draw=false)=>'<svg '+(draw?'id="reconstruct-pad" role="img" aria-label="Freehand writing area"':'role="img" aria-label="'+(mode==='blank'?'Your drawing':'Character reference')+'"')+' class="reconstruct-sheet" viewBox="0 0 100 100">'+grid+(mode==='blank'?'':paths(g,mode))+'<g class="reconstruct-ink">'+lines(ink)+'</g>'+(draw?'<polyline id="reconstruct-live" class="reconstruct-live" points=""/>':'')+'</svg>';
export function reconstructMenu(btn:Button){return '<section><h2>Reconstruct a character</h2><p>Optional character practice: trace twice, then write from memory. Drawing is not required for ordinary practice.</p><div class="reconstruct-menu">'+GUIDES.map(g=>btn(g.hanzi+' · '+g.meaning,'reconstruct-start-'+g.id)).join('')+'</div></section>';}
export function reconstructView(a:Activity,btn:Button){
 const g=guide(a.guideId)!;let body='';
 const cue='<p>'+g.pinyin+' · '+g.meaning+'</p>';
 if(a.phase==='observe')body='<h1 tabindex="-1">Notice the character.</h1><div class="hanzi" lang="zh-Hans">'+g.hanzi+'</div>'+cue+sheet(g,[],'animate')+'<p>Watch the draft stroke guide. Use it to notice how the parts fit together.</p>'+btn('Try tracing','reconstruct-next',true);
 if(a.phase==='trace'||a.phase==='recall'){const trace=a.phase==='trace';body='<h1 tabindex="-1">'+(trace?'Trace the character.':'Write from memory.')+'</h1>'+cue+'<p>'+(trace?'Follow the faint guide. This is a guided attempt, not a handwriting judgement.':'The model is hidden. Draw what you remember, then compare.')+'</p>'+sheet(g,a.ink,trace?'ghost':'blank',true)+'<div class="reconstruct-tools">'+btn('Undo stroke','reconstruct-undo',false,!a.ink.length)+btn('Clear drawing','reconstruct-clear',false,!a.ink.length)+'</div>'+btn(trace?'Finish trace':'Compare drawing','reconstruct-next',true,!a.ink.length);}
 if(a.phase==='choice')body='<h1 tabindex="-1">Ready to try from memory?</h1>'+cue+'<p>You have tried two guided traces. Try drawing without the guide, or trace once more if useful.</p>'+btn('Write from memory','reconstruct-next',true)+btn('Trace once more','reconstruct-extra');
 if(a.phase==='compare')body='<h1 tabindex="-1">Compare the shapes.</h1><div class="reconstruct-pair"><div>'+sheet(g,a.recall??[],'blank')+'<p>Your drawing</p></div><div>'+sheet(g,[],'model')+'<p>Reference · '+g.hanzi+'</p></div></div><p>Notice the parts and their positions. How does your drawing compare? This is your own reflection, not automatic grading.</p>'+btn('Looks similar','reconstruct-reflect-similar',true)+btn('I’d like more practice','reconstruct-reflect-practice_more')+btn('Not sure','reconstruct-reflect-not_sure');
 if(a.phase==='context')body='<h1 tabindex="-1">Meet it in context.</h1><div class="hanzi" lang="zh-Hans">'+g.context+'</div><p>'+g.translation+'</p><p>'+g.hanzi+' · '+g.pinyin+' · '+g.meaning+'</p><p class="quiet">This is a meaning association, not a recognition assessment.</p>'+btn('Continue','reconstruct-complete',true);
 return '<div class="training reconstruct"><header class="taskbar"><span>Character practice · optional</span>'+btn('Pause','reconstruct-pause')+'</header>'+body+btn('Finish now','reconstruct-end')+'<p class="quiet">Draft guide. You can use a mouse, finger or stylus, or skip drawing and continue normal practice.</p></div>';
}
export function bindInk(root:HTMLElement,isBusy:()=>boolean,commit:(stroke:readonly Point[])=>void){
 const pad=root.querySelector<SVGSVGElement>('#reconstruct-pad'),line=root.querySelector<SVGPolylineElement>('#reconstruct-live');if(!pad||!line)return;
 let pointer:number|null=null,points:Point[]=[];
 const point=(e:PointerEvent):Point=>{const b=pad.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(100,(e.clientX-b.left)*100/b.width))*10)/10,Math.round(Math.max(0,Math.min(100,(e.clientY-b.top)*100/b.height))*10)/10]};
 const draw=()=>line.setAttribute('points',points.map(p=>p.join(',')).join(' '));
 pad.addEventListener('pointerdown',e=>{if(isBusy()||pointer!==null||e.button!==0||pad.querySelectorAll('.reconstruct-ink polyline').length>=RECONSTRUCT_MAX_STROKES)return;e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);points=[point(e)];draw();});
 pad.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;const p=point(e),last=points.at(-1)!;if(points.length<RECONSTRUCT_MAX_POINTS&&Math.hypot(last[0]-p[0],last[1]-p[1])>=.35){points.push(p);draw()}});
 pad.addEventListener('pointerup',e=>{if(pointer!==e.pointerId)return;const p=point(e);if(points.length<RECONSTRUCT_MAX_POINTS)points.push(p);const saved=points;pointer=null;points=[];commit(saved);});
 const cancel=(e:PointerEvent)=>{if(pointer!==e.pointerId)return;pointer=null;points=[];draw()};
 pad.addEventListener('pointercancel',cancel);pad.addEventListener('lostpointercapture',cancel);
}
