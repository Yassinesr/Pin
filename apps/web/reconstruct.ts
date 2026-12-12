import {corpus} from '../../packages/learning-engine/course.js';
import {pathPoints,cueText,appendInk} from '../../packages/learning-engine/stroke-guide.js';
import {COURSE_GUIDES,GUIDES,guide,stepped as isStepped,canonicalRecall,type Activity,type Ink,type Point,RECONSTRUCT_MAX_POINTS,RECONSTRUCT_MAX_STROKES} from '../../packages/learning-engine/reconstruct.js';
type Button=(label:string,action:string,primary?:boolean,disabled?:boolean)=>string;
const grid='<path class="reconstruct-grid" d="M50 0V100 M0 50H100 M0 0L100 100 M100 0L0 100"/>';
const lines=(ink:Ink)=>ink.map(s=>'<polyline points="'+s.map(p=>p.join(',')).join(' ')+'"/>').join('');
const outlines=(g:NonNullable<ReturnType<typeof guide>>,kind:(i:number)=>string)=>'<g transform="scale(0.09765625) translate(0 900) scale(1 -1)">'+g.outlines!.map((p,i)=>'<path class="reconstruct-outline '+kind(i)+'" style="--stroke-delay:'+i*290+'ms" d="'+p+'"/>').join('')+'</g>';
const paths=(g:NonNullable<ReturnType<typeof guide>>,mode:'model'|'ghost'|'animate')=>g.outlines?outlines(g,()=> 'reconstruct-outline-'+mode):g.paths.map((p,i)=>'<path class="reconstruct-'+mode+'" style="--stroke-delay:'+i*240+'ms" d="'+p+'"/>').join('');
const guided=(g:NonNullable<ReturnType<typeof guide>>,index:number,cue:boolean)=>{
 const path=g.paths[index],points=pathPoints(path),start=points[0],next=points[1],angle=Math.atan2(next[1]-start[1],next[0]-start[0])*180/Math.PI;
 return (g.outlines?outlines(g,i=>i<index?'reconstruct-filled':i===index?'reconstruct-current-shape':'reconstruct-placeholder'):g.paths.map((p,i)=>i===index?'':'<path class="'+(i<index?'reconstruct-filled':'reconstruct-placeholder-line')+'" d="'+p+'"/>').join(''))+'<path class="reconstruct-current reconstruct-trace-path '+(cue?'reconstruct-hint':'')+'" d="'+path+'" pathLength="100"/><circle class="reconstruct-dot" cx="'+start[0]+'" cy="'+start[1]+'" r="2.7"/><path class="reconstruct-arrow" d="M0 -2.4L5 0L0 2.4" transform="translate('+start.join(' ')+') rotate('+angle+') translate(4 0)"/>';
};
// Only already-recalled strokes enter the SVG. No hidden unrecalled outlines or paths.
const memoryFill=(g:NonNullable<ReturnType<typeof guide>>,count:number)=>g.outlines?
 '<g transform="scale(0.09765625) translate(0 900) scale(1 -1)">'+g.outlines.slice(0,count).map(p=>'<path class="reconstruct-outline reconstruct-filled" d="'+p+'"/>').join('')+'</g>':
 g.paths.slice(0,count).map(p=>'<path class="reconstruct-filled" d="'+p+'"/>').join('');
const sheet=(g:NonNullable<ReturnType<typeof guide>>,ink:Ink,mode:'model'|'ghost'|'animate'|'blank'|'step'|'memory',draw=false,cue=false)=>'<svg '+(draw?'id="reconstruct-pad" role="img" aria-label="Freehand writing area"':'role="img" aria-label="'+(mode==='blank'?'Your drawing':mode==='memory'?'Your reconstruction':'Character reference')+'"')+' class="reconstruct-sheet" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">'+grid+(mode==='blank'?'':mode==='memory'?memoryFill(g,ink.length):mode==='step'?guided(g,ink.length,cue):paths(g,mode))+'<g class="reconstruct-ink">'+(mode==='step'||mode==='memory'?'':lines(ink))+'</g>'+(draw?'<polyline id="reconstruct-live" class="reconstruct-live" points=""/>':'')+'</svg>';
export function reconstructMenu(btn:Button,due:readonly {guide:NonNullable<ReturnType<typeof guide>>}[]=[],includeArrive=false){
 const more=includeArrive?'<details><summary>All '+corpus.chars.length+' characters</summary><input id="trace-search" placeholder="Search Chinese or pinyin" aria-label="Find a character"><div class="reconstruct-menu trace-list">'+COURSE_GUIDES.map(g=>btn(g.hanzi+' · '+g.pinyin,'reconstruct-start-'+g.id)).join('')+corpus.missing.map(h=>btn(h+' · Freehand','freehand-'+h)).join('')+'</div></details>':'';
 const choices='<div class="reconstruct-menu">'+GUIDES.filter(g=>includeArrive||g.id!=='arrive').map(g=>btn(g.hanzi+' · '+g.meaning,'reconstruct-start-'+g.id)).join('')+'</div>'+more;
 return '<section><h2>Reconstruct a character</h2><p>Optional character practice. Trace twice, then write from memory.</p>'+(due.length?'<p>Revisit a character from memory without seeing it first.</p>'+btn('Revisit a character','reconstruct-review-'+due[0].guide.id)+'<details><summary>Choose a different character</summary>'+choices+'</details>':choices)+'</section>';
}
export function reconstructView(a:Activity,btn:Button,showPinyin=true,optionalRecall=false){
 const g=guide(a.guideId,a.guideVersion)!;let body='';
 const reading=showPinyin?g.pinyin+' · ':'';
 const cue='<p>'+reading+g.meaning+'</p>';
 if(a.phase==='observe')body='<h1 tabindex="-1">Notice the character.</h1><div class="hanzi" lang="zh-Hans">'+g.hanzi+'</div>'+cue+(optionalRecall?'<p lang="zh-Hans">'+g.context+'</p><p>'+g.translation+'</p>':'')+sheet(g,[],'animate')+'<p>Watch the draft stroke guide. Use it to notice how the parts fit together.</p>'+btn('Try tracing','reconstruct-next',true);
 if(a.phase==='trace'||a.phase==='recall'){
  const trace=a.phase==='trace',stepped=trace&&isStepped(a),memory=!trace&&canonicalRecall(a);
  body='<h1 tabindex="-1">'+(trace?'Trace the character.':'Write from memory.')+'</h1>'+cue+'<p>'+(stepped?'Follow the numbered stroke. The clean character shape fills in as you go.':trace?'Follow the faint guide.':memory?'Draw each stroke from memory. Accepted strokes fill in the clean character shape.':'The model is hidden. Draw what you remember, then compare.')+'</p>'+
  (stepped?'<p class="reconstruct-step" id="reconstruct-step">Trace '+(a.traces+1)+' · Stroke '+(a.ink.length+1)+' of '+g.paths.length+'</p><div class="reconstruct-progress" aria-hidden="true">'+g.paths.map((_,i)=>'<i class="'+(i<a.ink.length?'done':i===a.ink.length?'current':'')+'">'+(i+1)+'</i>').join('')+'</div>':'')+
  sheet(g,a.ink,stepped?'step':trace?'ghost':memory?'memory':'blank',!memory||a.ink.length<g.paths.length,!!a.cue)+
  (memory?'<p id="reconstruct-cue" role="status">'+(a.recallRetry?'Try another stroke, or compare with the character.':'')+'</p>':'')+
  (stepped?'<p id="reconstruct-cue" role="status">'+(a.cue?cueText[a.cue]:'Start at the dot and follow the path.')+'</p><div class="reconstruct-tools">'+btn('Show stroke hint','reconstruct-hint')+btn('Use guide for this stroke','reconstruct-demonstrate')+'</div>':'<div class="reconstruct-tools">'+btn('Undo stroke','reconstruct-undo',false,!a.ink.length)+btn('Clear drawing','reconstruct-clear',false,!a.ink.length)+'</div>'+btn(trace?'Finish trace':memory?'Compare with character':'Compare drawing','reconstruct-next',true,!memory&&!a.ink.length));
 }
 if(a.phase==='trace_complete')body='<h1 tabindex="-1">Here is the character.</h1><div class="reconstruct-printed" lang="zh-Hans">'+g.hanzi+'</div>'+cue+'<p>Notice the same shape in ordinary Chinese text.</p>'+btn(a.traces===1?'Trace again':'Write from memory','reconstruct-next',!optionalRecall)+(optionalRecall?btn('Done tracing','reconstruct-end',true):'')+(a.traces===2?btn('Trace once more','reconstruct-extra'):'');
 if(a.phase==='choice')body='<h1 tabindex="-1">Ready to try from memory?</h1>'+cue+'<p>You have tried two guided traces. Try drawing without the guide, or trace once more if useful.</p>'+btn('Write from memory','reconstruct-next',true)+btn('Trace once more','reconstruct-extra');
 if(a.phase==='compare')body='<h1 tabindex="-1">Compare the shapes.</h1><div class="reconstruct-pair"><div>'+sheet(g,a.recall??[],canonicalRecall(a)?'memory':'blank')+'<p>'+(canonicalRecall(a)?'Your reconstruction':'Your drawing')+'</p></div><div>'+'<div class="reconstruct-printed" lang="zh-Hans">'+g.hanzi+'</div><p>Reference · <span lang="zh-Hans">'+g.hanzi+'</span></p></div></div><p>Notice the parts and their positions. How did recalling the character feel? This is your own reflection, not a handwriting grade.</p>'+btn('Looks similar','reconstruct-reflect-similar',true)+btn('I’d like more practice','reconstruct-reflect-practice_more')+btn('Not sure','reconstruct-reflect-not_sure');
 if(a.phase==='context')body='<h1 tabindex="-1">Meet it in context.</h1><div class="hanzi" lang="zh-Hans">'+g.context+'</div><p>'+g.translation+'</p><p>'+g.hanzi+' · '+reading+g.meaning+'</p><p class="quiet">This is a meaning association, not a recognition assessment.</p>'+btn('Continue','reconstruct-complete',true);
 return '<div class="training reconstruct"><header class="taskbar"><span>Character practice · optional</span>'+btn('Pause','reconstruct-pause')+'</header>'+body+btn('Finish now','reconstruct-end')+'<p class="quiet">Character practice is for recognition, not calligraphy. Use a mouse, finger or stylus, or skip drawing. Draft guide. <a href="./stroke-data/NOTICE.txt" target="_blank" rel="noopener">Stroke data and credits</a> · <a href="./stroke-data/ARPHICPL.TXT" target="_blank" rel="noopener">Data license</a>.</p></div>';
}
export function bindInk(root:HTMLElement,isBusy:()=>boolean,commit:(stroke:readonly Point[])=>void){
 const pad=root.querySelector<SVGSVGElement>('#reconstruct-pad'),line=root.querySelector<SVGPolylineElement>('#reconstruct-live');if(!pad||!line)return;
 let pointer:number|null=null,points:readonly Point[]=[];
 const point=(e:PointerEvent):Point=>{const m=pad.getScreenCTM();if(!m)throw Error('Writing area unavailable');const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());return [Math.round(Math.max(0,Math.min(100,p.x))*10)/10,Math.round(Math.max(0,Math.min(100,p.y))*10)/10]};
 const draw=()=>line.setAttribute('points',points.map(p=>p.join(',')).join(' '));
 pad.addEventListener('pointerdown',e=>{if(isBusy()||pad.getAttribute('aria-disabled')==='true'||pointer!==null||e.button!==0||pad.querySelectorAll('.reconstruct-ink polyline').length>=RECONSTRUCT_MAX_STROKES)return;e.preventDefault();pointer=e.pointerId;pad.setPointerCapture(pointer);points=[point(e)];draw();});
 pad.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;const p=point(e),last=points.at(-1)!;if(Math.hypot(last[0]-p[0],last[1]-p[1])>=.35){points=appendInk(points,p,RECONSTRUCT_MAX_POINTS);draw()}});
 pad.addEventListener('pointerup',e=>{if(pointer!==e.pointerId)return;const p=point(e);points=appendInk(points,p,RECONSTRUCT_MAX_POINTS);const saved=points;pointer=null;points=[];commit(saved);});
 const cancel=(e:PointerEvent)=>{if(pointer!==e.pointerId)return;pointer=null;points=[];draw()};
 pad.addEventListener('pointercancel',cancel);pad.addEventListener('lostpointercapture',cancel);
}
