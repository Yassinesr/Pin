import {encounterView,collection,followUpDrills} from './encounter.js';
import {editTopics,selectedTopics} from './topics.js';
import {sceneActions,previewScene} from './scene-actions.js';
import {active as activeScene,returnToScene,recommendScene,rotateScene,journal,replyDue,replyQueue} from '../../packages/learning-engine/encounters.js';
import {shuffled} from '../../packages/learning-engine/shuffle.js';
import {browseScenes,sceneDeck,sceneCount,sceneTopicCount} from './moment.js';
import {audioModes,mixControls} from './mix-controls.js';
import {icon,wordmark} from './symbols.js';
import {gapFeedback} from './gap-feedback.js';
import {orderFeedback} from './order-feedback.js';
import {memoryCard,transfer} from './transfer.js';
import {memories,queue,pressure,schedule} from '../../packages/learning-engine/transfer.js';
import {recentWords,openWordReview} from './word-review.js';
import {landscape,recallView} from './everyday.js';
import {rehearsalQueue,rateRecall,type Rehearsal} from '../../packages/learning-engine/rehearsal.js';
import {pinyin} from 'pinyin-pro';
import {dialogue} from './dialogue.js';
import {conversationLevel,stages as oralStages} from '../../packages/learning-engine/dialogue.js';
import {backend,cloudCoach,amplifyOrigin,progressFor,type LearnerAccount} from './amplify.js';
import {accountView,type AccountMode} from './account-view.js';
import {acceptCloudCopy,syncProgress} from '../../packages/local-storage/cloud-sync.js';
import {dueHanziFollowUp,needsOnboarding,type FollowUpCharacter,type OnboardingFocus,type OnboardingProgress,type StartingLevel} from '../../packages/learning-engine/onboarding.js';
import {contrast,messageRevisit,firstExercise,hanziFollowUpView,onboardingView,pronunciation} from './onboarding.js';
import {objectiveText} from '../../packages/learning-engine/adaptive-policy.js';
import {journeyReasonText} from '../../packages/learning-engine/adaptive-journeys.js';
import {contrastFor,projectLearner} from '../../packages/learning-engine/learner-intelligence.js';
import {eligibleObservations} from '../../packages/learning-engine/session.js';
import {journeyById,journeyPhase,journeyPrompt,journeyResult} from '../../packages/learning-engine/journeys.js';
import {experienceRelease,expandedPracticalRelease} from '../../packages/learning-engine/contextual-release.js';
import {starterItem} from '../../packages/learning-engine/starter-adaptive.js';
import {adaptiveCompleteRelease} from '../../packages/learning-engine/adaptive-complete-release.js';
import {corpusJourneyPrompt} from '../../packages/learning-engine/corpus-informed-release.js';
import {identityRelease,sampleChallenge,feedbackText,displayHint,validateRelease,cueLevels} from '../../packages/learning-engine/content.js';
import {initial,start,draft,reveal,showAnswer,nextCue,confirm,next,finish,closeReview,startCheck,completeCheck,checkEligible,item,abandonProbe,playbackComplete,acknowledgeIntroduction,introductionPending,draftTiles,type Focus,type Snapshot,type Event} from '../../packages/learning-engine/session.js';
import {prefs,weekly,monday,localDate,practiceDates,changePreferences,deferCheck,checkInvitationAllowed,validPlanCue} from '../../packages/learning-engine/preferences.js';
import {independence,independenceText} from '../../packages/learning-engine/study-support.js';
import {exportBackup,importBackup,validateSnapshot,hasProgress} from '../../packages/local-storage/backup.js';
import {describePlan,languageEvidence,vocabularyDisplay,taskLabel,checkSummary,contextEvidence} from '../../packages/learning-engine/identity.js';
import {LocalStore} from '../../packages/local-storage/index.js';
import {loadCorpusDraft} from '../../packages/local-storage/corpus-draft.js';
import {guide,RECONSTRUCT_MAX_HISTORY,reconstruction,offerGuide,startReconstruction,addStroke,editInk,advanceReconstruction,extraTrace,compareReconstruction,endReconstruction,showStrokeHint,demonstrateStroke,delayedReviews,type Reflection} from '../../packages/learning-engine/reconstruct.js';
import {reconstructMenu,reconstructView,bindInk} from './reconstruct.js';
let reconstructOpen=false;
let recall:{cards:Rehearsal[];index:number;shown:boolean}|undefined;
function dueCards(){
 return rehearsalQueue(s,r).filter(c=>c.due<=Date.now()).slice(0,3);
}
const searchKey=(x:string)=>x.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,'');
const readings=new Map<string,string>();
function wordKey(word:string,meaning:string){
 if(!readings.has(word))readings.set(word,pinyin(word,{toneType:'none'}));
 return searchKey(word+' '+meaning+' '+readings.get(word));
}

let followUpOpen:FollowUpCharacter|"message"|undefined,followUpAnswer:number|null=null;
let onboardingHeard=false,onboardingWritten=false;

const root=document.querySelector<HTMLElement>('#app')!, live=document.querySelector<HTMLElement>('#live')!;
const devProfile=document.querySelector('meta[name=pin-dev]')!==null?new URLSearchParams(location.search).get('profile'):null;
// The corrected draft is the default. Explicit legacy dev profiles exist only for regression checks.
const expanded=devProfile==='legacy-expanded',legacyIdentity=devProfile==='identity',corpus=!expanded&&!legacyIdentity&&devProfile!=='legacy-v2',v2=corpus||expanded||devProfile==='legacy-v2';
import {courseRelease,bands,corpus as ranks} from '../../packages/learning-engine/course.js';
import {contexts,credit,freehand} from './context.js';
import {practiceBand} from '../../packages/learning-engine/contexts.js';
import {levelNames,baseLevel,levelFor,practiceLevel} from '../../packages/learning-engine/placement.js';
import {lessons} from '../../packages/learning-engine/levels.js';
import {placement,librarySearch} from './placement.js';
const r=corpus?courseRelease(adaptiveCompleteRelease):expanded?expandedPracticalRelease:v2?experienceRelease:identityRelease;validateRelease(r,true);let store:LocalStore,s:Snapshot,busy=false,paused=true,page='today',weekMessage:number|null=null;let recommendation:Snapshot|null=null, checkOffer:Snapshot|null=null, sampleOpen=false,sampleHint=0,sampleChoice:number|null=null,sampleConfirmed=false;let pendingChoice:number|'not_sure'|null=null;let player:HTMLAudioElement|null=null;const approvedAudio=r.items.filter(q=>q.modality==='audio'&&q.audioStatus==='approved'&&q.recordingId&&q.audioPath);
const availableAudio=approvedAudio.map(q=>q.recordingId!);
const standalone=document.getElementById('listening-data');
import {startMix} from '../../packages/learning-engine/session.js';
type Clip={key:string;clips:Record<string,string>};
declare const PIN_VOICES:Record<string,string>;
const dialogAudio:Record<string,string>=typeof PIN_VOICES!=='undefined'?PIN_VOICES:JSON.parse(document.querySelector('#dialogue-data')?.textContent??'{}');
for(const [i,[word]] of ranks.course.slice(3000).entries()){
 const el=document.getElementById('snd-'+(15000+i));
 if(el&&!dialogAudio[word])Object.defineProperty(dialogAudio,word,{get:()=> 'data:audio/mpeg;base64,'+el.textContent});
}

const recordings=new Map<string,string>();
if(standalone){
 const page:string=JSON.parse(standalone.textContent!);
 const cards=page.match(/const cards=(\[.*?\]),preview=true;/)?.[1];
 if(cards)for(const card of JSON.parse(cards) as Clip[])
  for(const [voice,url] of Object.entries(card.clips))recordings.set(card.key+'-'+voice,url);
}
import {delayedRecall} from '../../packages/learning-engine/rehearsal.js';
import {openSpeaking} from './speaking.js';
import {scenes as speakingScenes,speakingPlan,type Mode,type Sound} from '../../packages/learning-engine/speaking.js';
import {scenes as learningScenes} from './scene-library.js';
for(const q of r.items)if(q.band!==undefined&&q.recordingId&&dialogAudio[q.stimulus])recordings.set(q.recordingId,dialogAudio[q.stimulus]);
const sound=()=>prefs(s).sound??'listen';
const planVoice=()=>speakingPlan(prefs(s).speaking??[],levelNames[practiceBand(s,'speaking',baseLevel(s))]);
function practiceVoice(plan:Mode[],sessionOnly=false){
 stop();
 const log=prefs(s).speaking??[],spokenLevel=practiceBand(s,'speaking',baseLevel(s)),level=levelNames[spokenLevel];
 const seen=eligibleObservations(s,r).reverse().filter(e=>!sessionOnly||e.sessionId===s.run?.id);
 const choices=seen.map(e=>r.items.find(q=>q.id===e.itemId)).filter(q=>q?.bank==='practice'&&q.modality==='written'&&['sentence','recognition'].includes(q.kind??'')&&/\p{Script=Han}/u.test(q.stimulus));
 const readings=choices.filter(q=>(q!.band??0)===spokenLevel).map(q=>({id:q!.id,text:q!.stimulus,meaning:q!.options[q!.answer]}));
 if(!readings.length&&spokenLevel>0)for(const [i,l] of lessons.entries())if(l.band===spokenLevel)readings.push({id:'s1-stage-'+i,text:l.text,meaning:l.en});
 if(!readings.length)readings.push({id:'water',text:'水',meaning:'water'},{id:'drink',text:'我想喝茶。',meaning:'I want to drink tea.'});
 openSpeaking({plan,readings,log,level,pinyin:showPinyin(),clip:text=>{
  if(dialogAudio[text])return dialogAudio[text];
  const matches=r.items.filter(q=>q.stimulus===text&&q.recordingId&&recordings.has(q.recordingId));
  const match=matches[log.length%matches.length];
  return match?recordings.get(match.recordingId!):onboardingRecording(text);
 },save:async mark=>{
  await change(()=>changePreferences(s,{speaking:[...(prefs(s).speaking??[]),mark].slice(-500)}));
  return prefs(s).speaking?.at(-1)?.at===mark.at;
 }});
}
function capabilityView(){
 const history=eligibleObservations(s,r).filter(e=>e.mode==='practice');
 const groups=['recognition','sentence','construction','grammar','listening'];
 const names=['Word recognition','Sentence meaning','Sentence building','Grammar','Listening'];
 const marks=prefs(s).speaking??[];
 const traces=reconstruction(s).history;
 const delayed=delayedRecall(history,r);
 const row=(name:string,n:number,total:number)=>'<div><span>'+name+'</span><b>'+(total?n+' / '+total:'—')+'</b><progress max="'+(total||1)+'" value="'+n+'" aria-label="'+name+'"></progress></div>';
 const counts=prefs(s).contexts??[];
 const talks=(prefs(s).talk??[]).filter(t=>t.at>(prefs(s).placement?.at??''));
 const delayedTalk=talks.filter((m,i)=>m.spoken===m.turns&&talks.slice(0,i).some(t=>t.id===m.id&&Date.parse(m.at)-Date.parse(t.at)>=604800000));
 const skills=['sentence','listening','construction','grammar','writing','speaking'];
 const levels=skills.map(k=>practiceLevel(s,r,history,k));
 const talk=conversationLevel(talks,baseLevel(s));
 const estimate=(estimated:boolean)=>estimated?'<small>Starting estimate</small>':'';
 const gap=!levels[0].estimated&&[levels[2],levels[5]].some(x=>!x.estimated&&levels[0].band>x.band);
 return '<section class="capabilities"><h2>Practice levels</h2><p>Conversation · '+oralStages[talk.level]+' '+estimate(talk.estimated)+'</p>'+row('Unaided after 7 days · self-rated',delayedTalk.filter(t=>t.easy&&!t.help).length,delayedTalk.length)+''+skills.map((k,i)=>'<div><span>'+['Reading','Listening','Sentence building','Grammar','Writing','Speaking'][i]+'</span><b>'+bands[levels[i].band]+estimate(levels[i].estimated)+'</b></div>').join('')+'<small>Writing and speaking include self-checks.</small>'+(gap?'<p>You recognise more than you can produce. Try building sentences or replying aloud.</p>':'')+row('Context turns without help',counts.filter(x=>x.correct&&!x.help).length,counts.length)+'</section><section class="capabilities"><h2>How practice is going</h2><small>First word review after a gap of at least 24 hours</small>'+
 row('Remembered without help',delayed.correct,delayed.reviewed)+'<small>Correct without hints · last 20 per skill</small>'+
 groups.map((key,i)=>{
  const recent=history.filter(e=>{const q=r.items.find(q=>q.id===e.itemId);return (q?.modality==='audio'?'listening':q?.kind)===key}).slice(-20);
  return row(names[i],recent.filter(e=>e.outcome==='correct'&&!e.hintLevel&&!e.replayCount).length,recent.length);
 }).join('')+'<small>Character practice · completed attempts</small>'+row('Writing',traces.slice(-20).filter(t=>t.status==='completed').length,Math.min(20,traces.length))+
 '<small>Speaking · self-rated comfortable without revealing the prompt</small>'+['read','reply','scene'].map((m,i)=>{
  const a=marks.filter(x=>x.mode===m).slice(-20);
  return row(['Read aloud','Spontaneous replies','Conversations'][i],a.filter(x=>x.easy&&!x.support).length,a.length);
 }).join('')+'<small>Rehearsal recordings and self-ratings stay separate from scored answers.</small></section>';
}
function dailyMix(base=s){
 return startMix(base,r,uid(),uid(),now(),prefs(base).sound==='quiet'?[]:[...availableAudio,...recordings.keys()]);
}
function wordPlan(){
 const items=memories(s,r,eligibleObservations(s,r));
 const jobs=queue(items,Date.now(),sound(),word=>!!dialogAudio[word]);
 return {items,jobs};
}
function focusLine(){
 const keys=['listening','construction','grammar','sentence'].filter(k=>k!=='listening'||sound()!=='quiet');
 const labels:Record<string,string>={listening:'Catch more by ear',construction:'Build sentences from memory',grammar:'Practice the patterns you missed',sentence:'Read for meaning'};
 const focus=keys.sort((a,b)=>pressure(s,b)-pressure(s,a))[0];
 return pressure(s,focus)>0?labels[focus]:s.history.length?'Bring familiar words into new situations.':['Learn a few words, then try them in a sentence.','Practice short exchanges you might hear today.','Follow an everyday conversation and build your reply.','Work through longer sentences and finer differences in meaning.'][baseLevel(s)];
}
function milestones(items:ReturnType<typeof wordPlan>['items']) {
 const n=items.filter(m=>schedule(m,'recall').delayed).length;
 const target=[1,5,10,25,50,100,250,500,1000,2500,5000].find(x=>x>n)??n;
 return '<section class="memory-card"><div class="eyebrow">From memory · after a day</div><h2>'+n+' / '+target+(target===1?' word':' words')+'</h2><progress aria-label="Delayed recall milestone" value="'+n+'" max="'+target+'"></progress><p>Each word counts once when you write it from memory after at least a day.</p>'+(items.length?btn('See my words','memory-map'):'')+'</section>';
}
function mixView(){
 const run=dailyMix().run!,mix=run.mix!;
 const labels=['New words','Word review','Sentence meaning','Sentence builder','Grammar','Listening','Tracing'];
 const counts=[mix.freshCount,-mix.freshCount,0,0,0,0,Object.keys(mix.traces).length];
 for(const p of run.plan){
  const q=item(r,p);
  counts[q.modality==='audio'?5:q.kind==='recognition'?1:q.kind==='sentence'?2:q.kind==='construction'?3:4]++;
 }
 if(sound()==='speak'){
  const plan=planVoice();
  labels.push('Read aloud','Spoken replies','Conversations');
  for(const mode of ['read','reply','scene'])counts.push(plan.filter(m=>m===mode).length);
 }
 const total=counts.reduce((a,b)=>a+b,0);
 const voiceCount=counts.slice(7).reduce((a,b)=>a+b,0);
 const rail='<div class="mix-rail" aria-hidden="true">'+counts.map((c,i)=>c?'<i style="flex:'+c+';--delay:'+i*45+'ms"></i>':'').join('')+'</div>';
 return rail+'<details class="mix-preview"><summary>'+total+' activities · '+counts[0]+(counts[0]===1?' new word':' new words')+(voiceCount?' · '+voiceCount+' spoken':'')+'</summary><p>'+esc(focusLine())+'</p><div class="mix-grid">'+labels.map((label,i)=>counts[i]?'<span>'+label+' <b>'+counts[i]+'</b></span>':'').join('')+'</div>'+
 '<small>New words today · '+mix.today+' / '+mix.daily+(mix.freshCount?'':' · Review only')+'</small></details>'+
 (!counts[5]&&sound()!=='quiet'?'<small>Listening unlocks with reviewed recordings.</small>':'');
}
const pairedListening=corpus&&availableAudio.some(id=>id.startsWith('pin-')&&id.endsWith('-A')&&availableAudio.includes(id.slice(0,-1)+'B'));
import {registerVoices} from './mandarin-voice.js';
const onboardingRecording=(text:string)=>dialogAudio[text]??approvedAudio.find(q=>q.bank==='practice'&&q.stimulus===text)?.audioPath;
const esc=(s:string)=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const uid=()=>crypto.randomUUID(),now=()=>new Date().toISOString();
const btn=(label:string,action:string,primary=false,disabled=false)=>`<button class="${primary?'primary':'secondary'}" data-action="${action}" ${disabled?'disabled':''}>${label}${primary?icon('next'):''}</button>`;
const counts=(events:readonly Event[])=>{const n=(f:(e:Event)=>boolean)=>events.filter(f).length;const cells:[number,string][]=[[n(e=>e.outcome==='correct'&&!e.hintLevel),'Without a hint'],[n(e=>e.outcome==='correct'&&!!e.hintLevel),'With a hint'],[n(e=>e.outcome==='not_sure'),'Not sure'],[n(e=>e.outcome==='incorrect'),'Not this time']];const skipped=n(e=>e.outcome==='skipped'||e.outcome==='technical_failure');if(skipped)cells.push([skipped,'Audio skipped']);return `<dl class="stats">${cells.map(([v,l])=>`<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`;};
/** This week, Monday first: practised days filled, today outlined. */
function weekCard(days:number){const start=monday(new Date()),end=new Date(start);end.setDate(end.getDate()+7);const done=practiceDates(s,start,end),today=localDate(new Date()),p=prefs(s);const cells=['M','T','W','T','F','S','S'].map((l,i)=>{const d=new Date(start);d.setDate(d.getDate()+i);const key=localDate(d),on=done.has(key),now=key===today;return `<li aria-label="${key}${on?', practised':''}" ${now?'aria-current="date"':''} class="${on?'done':''}${now?' today':''}"><i aria-hidden="true"></i><span>${l}</span></li>`;}).join('');const count=p.weeklyPlan!==null?`${days} of ${p.weeklyPlan} days`:`${days} ${days===1?'day':'days'}`;return `<section class="week-card" aria-label="This week: ${count} practised"><div class="week-head"><h2>This week</h2><span>${count}</span></div><ol class="week-days">${cells}</ol>${p.planCue?`<p class="quiet">When: ${esc(p.planCue)}</p>`:''}</section>`;}
function propose(focus?:Focus,check=false,base=s):Snapshot|null{if(reconstruction(base).active)return null;try{const id=uid(),seed=uid(),at=now();
 if(!check&&!focus&&corpus&&baseLevel(base)>0)return dailyMix(base);
 if(!check&&focus==='listening'&&corpus&&recordings.size)return startMix(base,r,id,seed,at,[...recordings.keys()],'listening');
 return check?startCheck(base,r,id,seed,at,availableAudio):start(base,r,id,seed,at,availableAudio,focus,{availableMinutes:prefs(base).studyMinutes??null});}catch{return null;}}
const checkReady=()=>checkEligible(s,now())&&!!propose(undefined,true);
function assessmentResults(run:NonNullable<Snapshot['run']>){const summary=checkSummary(run,r);if(!summary)return '';const m=summary.matched;return `<section aria-label="Observations from this check">${summary.groups.map(g=>`<article class="check-observation"><h2>${esc(g.label)}</h2><p><strong>${g.correct} of ${g.total} correct responses</strong> · ${g.uncertain} not sure · ${g.incorrect} incorrect choices</p></article>`).join('')}${m.total?`<details><summary>Matched words · ${m.total} pairs</summary><p>Recognized both: ${m.both} · In writing only: ${m.writtenOnly} · By ear only: ${m.audioOnly} · Neither: ${m.neither} · Included uncertainty: ${m.uncertain}</p></details>`:'<p class="quiet">This activity did not include matched written and spoken words.</p>'}</section><p>These are observations from this check, not a judgment of your overall Chinese. They can help choose later practice.</p><section class="answer-review" aria-labelledby="check-answers"><h2 id="check-answers">Your answers, with the right ones</h2><p class="quiet">Now that the check is complete, here is the answer to each prompt. Seeing them now helps more than guessing again later.</p>${reviewEvents(run.events)}</section>`;}

function cues(hints:readonly string[],n:number,practical=false,levels?:readonly number[]){
 // An adaptive slot can start at a level whose word gloss is withheld.
 if(n&&levels?.length&&n<levels[0])n=levels[0];
 return hints.slice(0,n).map((h,i)=>levels&&!levels.includes(i+1)?'':`<div class="cue"><b>${(practical?['Notice','Make the connection','A useful example']:['Words','Structure','Meaning'])[i]}</b><p>${esc(displayHint(h,i))}</p></div>`).join('');}
function practicePacing(run:NonNullable<Snapshot['run']>){const b=run.adaptiveBudget;return !b||run.stage==='check'||run.stage==='first_look'?'':`${run.adaptiveObjective&&!run.journeyId?`<p>${esc(objectiveText[run.adaptiveObjective.kind])}</p>`:''}<p class="quiet">${b.availableMinutes===null?'Adaptive pacing':`${b.availableMinutes}-minute practice budget (estimate)`} · up to ${b.itemLimit} responses. The activity may finish sooner; you can stop or pause at any time.</p>`;}
function preview(run:NonNullable<Snapshot['run']>){const journey=journeyById(run.journeyId,r);if(journey)return `<p>${esc(journey.purpose)}</p>${run.journeyReason?`<p class="quiet">${esc(journeyReasonText[run.journeyReason])}</p>`:''}<p class="quiet">Encounter the situation, work through what you need, then try a fitting response or interpretation in another moment.</p>`;return `<ul class="parts">${describePlan(run,r).map(x=>`<li>${esc(x.label)} <span>${x.count}</span></li>`).join('')}</ul>${run.stage==='first_look'?'<p class="quiet">Practice is chosen after these responses.</p>':''}`;}
function showWords(value:string,more=false){updateLibrary?.(value,more)}
let updateLibrary:((query:string,more?:boolean)=>void)|undefined;
function evidenceView(){const {constructions}=languageEvidence(s,r),rows=vocabularyDisplay(s,r);const seen=rows.filter(x=>x.entries.some(t=>t.observations.length)).length;
 const repeated=rows.filter(x=>x.entries.some(t=>independence(t.observations).status==='independent')).length;
 const group=(events:readonly Event[],label:string)=>{const modeNames={first_look:'First look',practice:'Practice',check:'Independent check',placement:'Placement'};const lines=(['first_look','practice','check','placement'] as const).map(mode=>{const own=events.filter(e=>e.mode===mode),valid=own.filter(e=>!e.hintLevel),assisted=own.filter(e=>e.hintLevel);if(!own.length)return '';const last=own.at(-1)!;return `<span>${modeNames[mode]}: ${valid.length?`${valid.filter(e=>e.outcome==='correct').length} of ${valid.length} correct · ${valid.filter(e=>e.outcome==='not_sure').length} not sure`:'No unaided responses'}${assisted.length?` · ${assisted.filter(e=>e.outcome==='correct').length} of ${assisted.length} correct with help`:''} · ${esc(last.occurredAt.slice(0,10))}</span>`;}).join('');return `<div class="evidence-line"><b>${label}</b>${lines||'<span>No observations yet.</span>'}</div>`;};
 const ordered=rows.slice().sort((a,b)=>Number(b.entries.some(t=>t.observations.length))-Number(a.entries.some(t=>t.observations.length)));
 const renderWord=(x:typeof rows[number])=>`<details class="word-entry"><summary><span lang="zh-Hans">${esc(x.hanzi)}</span><span>${esc(x.meaning)}</span></summary>${x.entries.map(entry=>`<p class="independence ${independence(entry.observations).status}">${esc(independenceText[independence(entry.observations).status])}</p>${x.entries.length>1?`<h3>${r.targets.find(t=>t.id===entry.id)?.isolated?'Word recognition':'Context vocabulary'}</h3>`:''}${entry.introduced?'<p class="quiet">Introduced during practice.</p>':''}${r.introductions?.[entry.id]?.usageNote?`<p class="usage-note">${esc(r.introductions[entry.id].usageNote!)}</p>`:''}${group(entry.observations.filter(e=>e.modality==='written'),'In writing')}${group(entry.observations.filter(e=>e.modality==='audio'),'By ear')}`).join('')}</details>`;
 // Keep the full index searchable while rendering only the visible batch.
 let found=ordered,limit=8;
 updateLibrary=(query,more=false)=>{
   const term=searchKey(query);
   if(more)limit+=20;
   else{
    limit=term?20:8;
    found=term?ordered.filter(x=>wordKey(x.hanzi,x.meaning).includes(term)):ordered;
   }
   const list=root.querySelector<HTMLElement>('#word-evidence')!;
   const next=root.querySelector<HTMLButtonElement>('[data-action=more-words]')!;
   const shown=more?list.childElementCount:0;
   if(!more)list.replaceChildren();
   list.insertAdjacentHTML('beforeend',found.slice(shown,limit).map(renderWord).join(''));
   next.hidden=found.length<=limit;
   root.querySelector('#match-count')!.textContent=found.length?
     (term?found.length.toLocaleString()+(found.length===1?' match':' matches')+' · ':'')+
     'Showing '+Math.min(found.length,limit)+' of '+found.length.toLocaleString():
     'No matches. Try a shorter word or pinyin without tones.';
   if(more)(list.children[shown]?.querySelector('summary') as HTMLElement|undefined)?.focus();
 };
 return `<section class="insight"><div><b>${seen}</b>Words attempted</div><div><b>${repeated}</b>Correct on 2+ days</div></section>
  <small>Repeat success counts first attempts without hints. Open a word to compare reading and listening.</small>
  <label class="search">Find a word <input id="word-search" placeholder="Chinese, pinyin or English" type="search"></label>
  <small id="match-count" role="status"></small>
  <section id="word-evidence"></section>
  <button class="secondary" data-action="more-words">Show more words</button>
  <section><h2>Constructions in context</h2>${constructions.map(x=>`<details><summary>${x.id==='nonoccurrence'?'An action did not occur':x.id==='progressive'?'An action in progress':esc(x.id)}</summary>${[...new Set(x.observations.map(e=>e.task))].map(task=>group(x.observations.filter(e=>e.task===task),task)).join('')||'<p>No observations yet.</p>'}</details>`).join('')}</section>`;}

const outcomeLabel=(e:Event)=>e.outcome==='correct'?(e.hintLevel?'✓ Correct with help':'✓ Correct'):e.outcome==='not_sure'?"Here's the answer":e.outcome==='incorrect'?'× Not this time':e.outcome==='skipped'?'Audio skipped':'Audio unavailable';
const color=(e:Event)=>e.outcome==='correct'?'good':e.outcome==='incorrect'?'bad':'neutral';
const reviewEvents=(events:readonly Event[])=>events.map(e=>{const q=r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion)!;return `<article class="${color(e)}"><b lang="${q.kind==='grammar'||q.kind==='construction'||!(/\p{Script=Han}/u.test(q.stimulus))?'en':'zh-Hans'}">${esc(q.stimulus)}</b><p>${outcomeLabel(e)}${e.outcome==='skipped'||e.outcome==='technical_failure'?'':` · ${esc(feedbackText(q))}`}</p>${e.transfer?'<small>New context</small>':''}</article>`;}).join('');
function navigation(){return `<nav aria-label="Main navigation">${[['today','Today'],['explore','Explore'],['proof','My Chinese'],['settings','Settings']].map(([id,name])=>`<button class="${page===id?'active':''}" data-action="go-${id}" ${page===id?'aria-current="page"':''} >${icon(id)}<span>${name}</span></button>`).join('')}</nav>`;}
function planControl(){return `<fieldset class="weekly-plan"><legend>How many days a week do you want to practice?</legend><select id="weekly-choice" aria-label="Days per week"><option value="none" ${prefs(s).asked&&prefs(s).weeklyPlan===null?'selected':''}>No plan</option>${[3,4,5,6,7].map(n=>`<option value="${n}" ${(prefs(s).weeklyPlan??(prefs(s).asked?null:5))===n?'selected':''}>${n} days</option>`).join('')}</select><label class="plan-cue">When will you practise? <span class="quiet">Optional, e.g. “after breakfast”</span><input id="plan-cue" maxlength="60" autocomplete="off" value="${esc(prefs(s).planCue??'')}"></label>${btn('Save plan','weekly-save')}${btn(page==='settings'?'Remove weekly target':'Not now','weekly-skip')}</fieldset>`;}
const showPinyin=()=>prefs(s).pinyin!==false;
const annotated=(text:string,reading?:string)=>pronunciation(text,prefs(s).pinyin===true,reading);
// Refresh the invitation when a learner returns to an open Today tab.
const dueReplies=()=>replyQueue(s).filter(x=>replyDue(x)<=Date.now()).length;
function refreshInvitation(){
 const today=root.querySelector<HTMLElement>('.today .daily-hero');
 if(!today||!s||busy||s.run||activeScene(s)||document.querySelector('.word-round,dialog.reply-review[open]'))return;
 const note=root.querySelector('.today [data-unlock]');
 const count=Number(today.getAttribute('data-recall'));
 if((note&&Number(note.getAttribute('data-unlock'))<=Date.now())||count!==dueCards().length||Number(today.dataset.replies??0)!==dueReplies())render();
}
window.addEventListener('focus',refreshInvitation);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshInvitation();});

function shortcut(symbol:string,label:string,action:string,detail=''){
 return '<button data-action="'+action+'"><i class="symbol">'+icon(symbol)+'</i><span>'+label+(detail?'<small>'+esc(detail)+'</small>':'')+'</span>'+icon('chevron')+'</button>';
}
let sceneChoice=0;
const encounters=sceneActions({root,live,release:r,state:()=>s,commit:change,clip:onboardingRecording,
 navigate:(to,pause)=>{page=to;paused=pause},render:()=>render(true)});
function chooseScene(index:number,focus:string){
 const scene=learningScenes[(index+sceneCount)%sceneCount];
 page='today';
 void change(()=>changePreferences(s,{sceneId:scene.id}),true,focus);
}
const pageHeading=(title:string,detail:string)=>`<div class="page-heading"><h1 tabindex="-1">${title}</h1><p>${detail}</p></div>`;
function personalView(){
 const {items,jobs}=wordPlan();
 const recent=[...items].sort((a,b)=>b.last-a.last).slice(0,4);
 const sentences=eligibleObservations(s,r).filter(e=>e.mode==='practice'&&e.modality==='written'&&e.firstAttempt&&e.outcome==='correct'&&!e.hintLevel).reverse();
 const byId=new Map(r.items.filter(q=>q.kind==='sentence'&&/\p{Script=Han}/u.test(q.stimulus)).map(q=>[q.id,q]));
 const match=sentences.find(e=>byId.get(e.itemId)?.version===e.itemVersion);
 const entry=match&&byId.get(match.itemId);
 const sample=collection(s);
 const last=entry?`<section class="recap">
  <div class="eyebrow">${icon('proof')} You understood this in practice without a hint</div>
  <h2 lang="zh-Hans">${esc(entry.stimulus)}</h2>${annotated(entry.stimulus)}
  <p>${esc(feedbackText(entry))}</p>
  ${!s.run?btn('Try another sentence','contexts'):''}</section>`:'';
 const empty=!entry&&!recent.length&&!sample;
 return `${pageHeading('My Chinese',empty?'Your words and phrases will appear here.':'Come back to the Mandarin you’ve practiced.')}
   ${sample}
   ${last}
   ${empty?`<section class="journal-empty"><div class="pano"></div><h2>Start with one exchange</h2><p>Try a line in an everyday situation. Then come back to the words you recognize and try them from memory.</p>
     ${btn(s.run?'Resume practice':'Go to Today',s.run?'resume':'go-today',true)}</section>`:''}
   ${recent.length?`<section class="word-shelf"><h2>Recent words</h2>
     <div>${recent.map(m=>`<details><summary><span lang="zh-Hans">${esc(m.word)}</span><small>${m.recognized?'Recognized':'Revisit'}</small></summary>
       ${pronunciation(m.word,showPinyin(),m.py||undefined)}<p>${esc(m.meaning)}</p>
       <small>${schedule(m,'recall').delayed?'Written from memory after a day':m.recognized?'Last recognized without a hint':'Try this word again in practice'}</small></details>`).join('')}</div>
     ${!s.run&&jobs.length?btn('Try from memory','memory-start',true):''}
    </section>`:''}
   <details class="disclosure"><summary>${icon('stairs')} Practice by skill</summary>${weekCard(weekly(s,new Date()).days)}${items.length?milestones(items):''}${capabilityView()}</details>`;
}
function settingsSwitch(key:string,label:string,action:string,on:boolean){
 return `<button type="button" class="switch-row" role="switch" aria-checked="${on}" data-action="${action}">
   ${icon(key)}<span>${label}</span><i aria-hidden="true"></i></button>`;
}
function todayView(invite:boolean){
 const run=s.run,progress=prefs(s).onboarding;
 const due=!run&&progress?.revisitAfter&&!progress.revisited&&Date.parse(progress.revisitAfter)<=Date.now();
 const cards=run?[]:dueCards();
 const title='Pick up where you left off',description='Your place is saved.';
 const date=new Date().toLocaleDateString('en',{weekday:'long',month:'short',day:'numeric'});
 const heading=`<div class="today-header"><div><p class="day-line">${esc(date)}</p><div class="large-title">Today</div></div>
    <button class="profile-link" data-action="go-proof" aria-label="View My Chinese">${icon('profile')}</button></div>`;
 const encounter=activeScene(s);
 if(encounter){
  const source=learningScenes.find(x=>x.id===encounter.scene)!;
  return heading+'<section class="daily-hero"><div class="cover setting-'+source.art+'"><div class="place">'+icon('pin')+source.place+'</div><h1 tabindex="-1">'+source.title+'</h1><p>Your place is saved · '+(encounter.phase==='practice'?'Practice':encounter.phase==='ending'?'Finish your exchange':encounter.phase==='example'&&encounter.continuation?'Question '+encounter.continuation.round+' of 3':'Conversation')+'</p>'+btn('Resume','scene:resume',true)+'</div></section>'+
   (run?.stage==='practice'?btn('Finish now','finish'):!run?btn('Leave this exchange','scene:leave'):'');
 }
 if(run)return `${heading}<section class="daily-hero resume-card" data-recall="0">
  <div class="pano"></div><div class="inset">
  <h1 tabindex="-1">${esc(title)}</h1><p>${run.mix?'Daily mix · '+audioModes[sound()].title:esc(description)}</p>
  ${run.stage==='review'?'':meter(run)}${btn(run.stage==='review'?'Review your practice':'Resume','resume',true)}
  ${run.stage==='practice'?btn('Finish now','finish'):''}
  ${['first_look','check'].includes(run.stage)?btn('End unfinished activity','abandon'):''}
  </div></section>${weekCard(weekly(s,new Date()).days)}`;
 const scene=recommendScene(s,r,now()),previous=rotateScene(s);
 sceneChoice=learningScenes.indexOf(scene);
 const questions=dueReplies();
 const past=journal(s).visits.some(x=>x.scene===scene.id);
 const follow=dueHanziFollowUp(s,now());
 return heading+'<section class="daily-hero" data-replies="'+questions+'" data-recall="'+cards.length+'">'+sceneDeck(sceneChoice,sound(),past)+'</section>'+
  '<section class="practice-mode"><div class="section-head"><h2>How to practice</h2><small>About 2–5 min</small></div>'+mixControls(sound())+'</section>'+
  (previous?'<div class="side-choices"><p class="today-note">Try a different situation. Your review dates stay the same.</p>'+
   shortcut('repeat','Repeat '+previous.title,'scene:repeat:'+previous.id,'Instead of today’s suggestion')+'</div>':'')+
  '<p class="today-note">'+(past?'Try the reply from memory.':'Try one reply or stay for two more questions.')+(cards.length?' Due reviews are included.':'')+'</p>'+
  (questions?'<div class="side-choices">'+shortcut('repeat','Review my replies','scene:review',questions+' due')+'</div>':'')+
  (due||follow||cards.length||invite?'<details class="disclosure"><summary>'+icon('repeat')+'More to revisit</summary><div class="side-choices">'+
   (due?shortcut('messages','A new message','message-open'):'')+(cards.length?shortcut('repeat','Quick recall','recall-start'):'')+
   (follow?shortcut('write','Revisit a character','hanzi-open'):'')+(invite?shortcut('stairs','Independent check','check'):'')+'</div></details>':'')+
  (!account&&!s.history.length?'<small>Saved on this device. Back up your progress in Settings.</small>':'');
}

function meter(run:NonNullable<Snapshot['run']>){
 const count=run.plan.length;
 const completed=Math.min(count,run.cursor+Number(run.feedback));
 return `<div class="progress" role="progressbar" aria-label="Items completed" aria-valuemin="0" aria-valuemax="${count}" aria-valuenow="${completed}">
   ${run.plan.map((_,i)=>`<i class="${i<run.cursor?'past':i===run.cursor?'current':''}"></i>`).join('')}</div>`;
}

function reviewPlan(){
 return `<details class="plan plan-row">
   <summary><span><b>Plan your week</b><small>Optional · how many days, and when</small></span></summary>
   <fieldset class="weekly-plan">
     <legend>How many days a week do you want to practise?</legend>
     <p>Optional. Skipping changes nothing. Pīn suggests 5.</p>
     <div class="day-choices">
       ${[5,3,7].map(n=>`<label><input type="radio" name="review-days" value="${n}"><span>${n}</span></label>`).join('')}
       ${btn('Skip','weekly-skip')}
     </div>
     <label class="plan-cue">When will you practise? (optional)
       <input id="plan-cue" maxlength="60" autocomplete="off" placeholder="When? e.g. after breakfast">
     </label>
   </fieldset>
 </details>`;
}

function finishReview(){
 const days=root.querySelector<HTMLInputElement>('input[name=review-days]:checked');
 const cue=root.querySelector<HTMLInputElement>('.plan #plan-cue')?.value.trim().replace(/\s+/g,' ');
 const closed=closeReview(s);
 if(!days&&!cue)return closed;
 return changePreferences(closed,{
   asked:true,weeklyPlan:days?Number(days.value):prefs(s).weeklyPlan,
   planCue:cue&&validPlanCue(cue)?cue:null
 });
}

function practiceReview(run:NonNullable<Snapshot['run']>){
 const events=run.events.filter(e=>e.mode==='practice');
 const eligible=eligibleObservations(s,r).filter(e=>e.sessionId===run.id&&e.mode==='practice');
 const examples=[...eligible].reverse().filter(e=>e.modality==='written').map(e=>({
   event:e,question:r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion)
 })).filter(({question:q})=>q?.kind==='sentence'&&/\p{Script=Han}/u.test(q.stimulus));
 const example=examples.find(({event:e})=>e.outcome==='correct'&&!e.hintLevel);
 // A reveal is private rehearsal. It never creates an observation or updates a card.
 const revisit=examples.find(({event:e,question:q})=>
   q?.stimulus!==example?.question?.stimulus&&(e.outcome!=='correct'||e.hintLevel>0)
 )?.question;
 const recent=[...eligible].reverse().filter(e=>r.vocabulary?.[e.targetId]||r.introductions?.[e.targetId]);
 const latest=recent.find(e=>e.outcome==='correct'&&!e.hintLevel)??recent[0];
 const target=latest?.targetId;
 const word=target?(r.introductions?.[target]??r.vocabulary?.[target]):undefined;
 const scenes=new Set(eligible.filter(e=>e.targetId===target).map(e=>
   r.items.find(q=>q.id===e.itemId&&q.version===e.itemVersion)?.context?.scene
 ).filter(Boolean));
 const journey=journeyById(run.journeyId,r);
 const outcomes:Record<string,string>={
   unfinished:'The final situation is still open.',
   'independent-practice':'You answered the final situation on your own.',
   'supported-practice':'You answered the final situation with help.',
   'needs-revisit':'Try this situation again later.'
 };
 const writing=eligible.map(e=>guide(e.targetId)).find(g=>g&&r.targets.some(t=>t.id===g.id));
 const plan=eligible.length&&!prefs(s).asked;
 return `<header class="taskbar">${wordmark}${btn('Done','close-review')}</header>
   <h1 tabindex="-1">${run.early||journey&&!journeyResult(journey,events).closing?'Your practice':'Practice complete'}</h1>
   ${example?.question?`<section class="recap reflection">
     <div class="eyebrow">${icon('proof')} You answered without a hint</div>
     <h2 lang="zh-Hans">${esc(example.question.stimulus)}</h2>${annotated(example.question.stimulus)}
     <p>${esc(feedbackText(example.question))}</p>
     <p class="reflect">Who might say this to you? Picture the moment and think of your reply.</p>
   </section>`:word&&!revisit?`<section class="recap reflection">
     <div class="eyebrow">${icon('recognition')} You practiced${scenes.size?' in '+scenes.size+(scenes.size===1?' situation':' situations'):''}</div>
     <h2 lang="zh-Hans" class="recap-word">${esc(word.hanzi)}</h2>${pronunciation(word.hanzi,showPinyin(),target?r.introductions?.[target]?.pinyin:undefined)}
     <p>${esc(word.meaning)}</p>
     <p class="reflect">Think of one thing about your day you could say with <b lang="zh-Hans">${esc(word.hanzi)}</b>.</p>
   </section>`:''}

   ${revisit?`<section class="recap recall"><p>Can you remember what this means?</p>
     <h2 lang="zh-Hans">${esc(revisit.stimulus)}</h2>
     ${showPinyin()?`<details><summary>Show pinyin</summary>${pronunciation(revisit.stimulus,true)}</details>`:''}
     <details><summary>Show meaning</summary><p>${esc(feedbackText(revisit))}</p></details>
   </section>`:''}
   ${eligible.length?`<section class="group"><h2>Make it yours</h2><div class="side-choices">
     ${wordPlan().jobs.length?shortcut('repeat','Try from memory','memory-start','Recall a word you’ve recognized'):''}
     ${recentWords(s,r).length?shortcut('recognition','Practice these words again','word-review'):''}
     ${shortcut('messages','Practice in context','contexts','Find a new use for familiar words')}
     ${sound()==='speak'?shortcut('speak','Conversation studio','dialogue'):''}
     ${shortcut('proof','See My Chinese','review-journal','Finish and open your collection')}
    </div></section>`:''}
   ${plan?reviewPlan():''}
   ${events.length?`<details class="answer-review"><summary>Review your answers</summary>${counts(events)}${journey?`<p>${esc(journey.title)} · ${outcomes[journeyResult(journey,events).status]}</p>`:''}${reviewEvents(events)}</details>`:''}
   ${run.mix&&sound()==='speak'?btn('Practice speaking','talk-mix',true):''}
   ${btn('Back to Today','close',!run.mix||sound()!=='speak')}
   ${writing&&reconstruction(s).history.length<RECONSTRUCT_MAX_HISTORY?btn('Try writing '+esc(writing.hanzi)+' · optional','write-after-review-'+writing.id):''}`;
}

registerVoices(onboardingRecording);

function render(focus=false){
 updateLibrary=undefined;
 if(focus)window.scrollTo(0,0);

 const run=s.run;document.documentElement.dataset.theme=prefs(s).theme;
 document.querySelector('meta[name="theme-color"]')?.setAttribute('content',prefs(s).theme==='dark'?'#191A20':'#F8F7F3');let body='',training=!!run&&!paused;
 if(guestProgress){
  root.innerHTML=`<main class="training account-view"><h1 tabindex="-1">Bring your practice with you</h1><p>Copy practice saved on this device into your account.</p>${btn('Import practice','account-import',true)}${btn('Skip','account-import-skip')}${btn('Sign out','account-sign-out')}<p id="cloud-status" role="status"></p></main>`;
  if(focus)root.querySelector<HTMLElement>('h1')?.focus();
  return;
 }
 if(recall){
  root.innerHTML=recall.index===recall.cards.length?
   `<main class="training review"><div class="eyebrow">Quick recall</div><h1 tabindex="-1">That’s today’s set.</h1>${landscape}
   <p>Messages you wanted to try again return in a day. The others get a longer break.</p>${btn('Back to Today','recall-stop',true)}</main>`:
   recallView(recall.cards[recall.index],recall.index,recall.cards.length,recall.shown,showPinyin());
  if(focus)(root.querySelector<HTMLElement>('#feedback')??root.querySelector<HTMLElement>('h1'))?.focus();
  return;
 }
 if(corpus&&needsOnboarding(s)){
  root.innerHTML=onboardingView(prefs(s).onboarding,showPinyin(),btn,onboardingHeard,onboardingWritten,onboardingRecording);
  if(account)root.firstElementChild?.insertAdjacentHTML('beforeend',btn('Sign out','account-sign-out')+'<p id="cloud-status" role="status"></p>');
  if(focus)root.querySelector<HTMLElement>('h1')?.focus();
  return;
 }
 if(!paused&&activeScene(s)&&activeScene(s)!.phase!=='practice'){
  root.innerHTML=encounterView(s,false,onboardingRecording,r);
  if(focus)root.querySelector('h1')?.focus({preventScroll:true});
  return;
 }
 if(followUpOpen){
  root.innerHTML=followUpOpen==="message"?messageRevisit(followUpAnswer,showPinyin(),btn,prefs(s).onboarding?.level):hanziFollowUpView(followUpOpen,followUpAnswer,showPinyin(),btn);
  if(focus)root.querySelector<HTMLElement>('h1')?.focus();
  return;
 }
 const rec=reconstruction(s).active;if(rec){if(reconstructOpen){root.innerHTML=reconstructView(rec,btn,showPinyin(),corpus);bindInk(root,()=>busy,stroke=>{void change(()=>addStroke(s,stroke),true,'none')});}else root.innerHTML=`<div class="training"><h1 tabindex="-1">Continue character practice.</h1><p>Your drawing and place are saved.</p>${btn('Resume character practice','reconstruct-resume',true)}${btn('Finish character practice','reconstruct-end')}</div>`;if(focus)root.querySelector<HTMLElement>('h1')?.focus();return;}
 if(checkOffer?.run){const n=checkOffer.run.plan.length;root.innerHTML=`<div class="training check-intro"><div class="eyebrow">Independent check</div><h1 tabindex="-1">See what you recognize on your own.</h1><p>${n} ${n===1?'prompt':'prompts'}. No timer. Answers come at the end.</p>${preview(checkOffer.run)}<p>Choose Not sure when you’re uncertain. You can pause and come back to the same place.</p><div class="actions">${btn('Begin check','begin-check',true)}${btn('Not now','decline-check')}</div></div>`;if(focus)root.querySelector<HTMLElement>('h1')?.focus();return;}
 if(sampleOpen){const q=sampleChallenge;root.innerHTML=`<div class="training"><header class="taskbar"><span>Try Pīn · no learning record</span>${btn('Skip example','sample-skip')}</header><h1 tabindex="-1">What does this mean?</h1><div class="hanzi" lang="zh-Hans">${q.stimulus}</div>${cues(q.hints,sampleHint,false,[2])}<fieldset class="options"><legend>Choose one answer</legend>${[...q.options,'Not sure'].map((o,i)=>`<label class="${sampleConfirmed&&i===q.answer?'good':sampleConfirmed&&i===sampleChoice&&i!==4?'bad':sampleConfirmed&&i===sampleChoice&&i===4?'neutral':''}"><input type="radio" name="sample" value="${i}" ${sampleChoice===i?'checked':''} ${sampleConfirmed?'disabled':''}><span>${esc(o)}</span></label>`).join('')}</fieldset>${sampleConfirmed?`<article id="feedback" tabindex="-1" class="${sampleChoice===q.answer?'good':sampleChoice===4?'neutral':'bad'}"><b>${sampleChoice===q.answer?'✓ Correct':sampleChoice===4?"Here's the answer":'Here it is:'}</b><p>${q.hints[2]} ${q.hints[1]}</p></article>${btn('Continue to practice','sample-next',true)}`:btn('Check answer','sample-confirm',true,sampleChoice===null)+(sampleChoice===4&&sampleHint<2?btn('Show a hint','sample-reveal'):'')+(sampleChoice!==4&&sampleHint<2?'<p class="quiet hint-note">Stuck? Choose Not sure to get a hint.</p>':'')}</div>`;if(focus)(root.querySelector<HTMLElement>('#feedback')??root.querySelector<HTMLElement>('h1'))?.focus();return;}

 if(!run||paused){const due=checkReady(),suggestCheck=due&&checkInvitationAllowed(s,new Date()),w=weekly(s,new Date());
 if(page==='settings'){body=`${pageHeading('Settings','Choose how you practice.')}${accountSettings()}
  <section class="switch-list">${settingsSwitch('dark','Dark mode','theme',prefs(s).theme==='dark')}${settingsSwitch('languages','Pinyin','toggle-pinyin',showPinyin())}</section>
  ${shortcut('grid','My topics','edit-topics',prefs(s).topics?.join(' · ')||'All situations')}
  <section><h2>Practice time</h2><p>Set a rough time budget for future practice. Independent checks are not shortened.</p><label>Time available <select id="study-minutes" aria-label="Practice time"><option value="auto" ${(prefs(s).studyMinutes??null)===null?'selected':''}>Adaptive</option>${[3,5,10,15,20,30].map(n=>`<option value="${n}" ${prefs(s).studyMinutes===n?'selected':''}>${n} minutes</option>`).join('')}</select></label>${btn('Save practice time','study-time-save')}</section><section><h2>Weekly practice</h2>${planControl()}</section><section><h2>Local data</h2><p>${account?'Download a copy of your practice.':'Your practice stays on this device. Save a backup before clearing it.'}</p>${btn('Download backup','export')}<label class="file">Restore backup <input type="file" accept="application/json,.json" id="restore" ${hasProgress(s)?'disabled':''}></label><small>Restoring is available only in an empty local profile.</small>${account?'':btn('Clear local data','clear')}</section><p class="quiet">${corpus?'Some examples are still awaiting language review.':expanded?'Expanded draft content preview. Native review is pending; this profile has its own local store.':v2?'Development context-v2 profile. Legacy practice remains in its separate store.':'Development data v3. Earlier data is preserved in its own store, not migrated.'}</p>${btn('Back to Today','go-today')}`;}
 else if(page==='proof'){body=`${corpus?personalView():'<h1 tabindex="-1">My Chinese</h1>'}
   <details class="library disclosure"><summary>Vocabulary library</summary>${evidenceView()}</details>
   <details class="disclosure"><summary>${icon('history')} More practice details</summary>${v2?`<section><h2>Useful distinctions to revisit</h2>${projectLearner(r,eligibleObservations(s,r)).contrastHypotheses.map(x=>`<article><p>${esc(x.note)}</p><small>Seen in a previous answer; a possible source of difficulty, not a diagnosis.</small></article>`).join('')||'<p>No specific contrasts identified yet.</p>'}</section>`:''}${v2?`<section><h2>Everyday contexts</h2><p>Practice observations, not proof of independent transfer.</p>${contextEvidence(s,r).map(x=>`<article><h3>${esc(x.intent.replaceAll('-',' '))}</h3><p>${x.events.filter(e=>e.outcome==='correct'&&!e.hintLevel).length} correct without Reveal · ${x.events.filter(e=>e.outcome==='correct'&&e.hintLevel).length} correct with Reveal · ${x.events.filter(e=>e.outcome==='not_sure').length} not sure</p></article>`).join('')||'<p>No context observations yet.</p>'}</section>`:''}<section><h2>Character practice</h2><p>${reconstruction(s).history.filter(x=>x.status==='completed').length} completed character activities. These are self-reflections, not word recognition or handwriting grades.</p></section><p>${s.completedPracticeDates.length} completed practice sessions</p></details>`;}
 else if(page==='explore'&&corpus){
  const ready=!activeScene(s)&&!run;
  const quiet=sound()==='quiet';
  const group=(symbol:string,title:string,inside:string)=>'<details class="explore-group"><summary>'+icon(symbol)+title+'</summary>'+inside+'</details>';
  const rows=(html:string)=>'<div class="side-choices">'+html+'</div>';
  const {jobs,items}=wordPlan();
  const focus=(key:Focus,title:string)=>propose(key)?shortcut(key,title,'focus-'+key):'';
  body=pageHeading('Explore','What would you like to do?')+
   '<details class="rank-browser"><summary>'+icon('search')+' Look up a word</summary><input id="rank-search" placeholder="Hanzi, pinyin or English" aria-label="Search dictionary"><small>CC-CEDICT contributors · adapted under CC BY-SA 4.0 · <a href="https://cc-cedict.org/wiki/">Source</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">License</a></small><div id="rank-hits"></div></details>'+
   (ready?rows(shortcut('grid','Find a situation','browse-scenes-explore',sceneCount+' scenes across '+sceneTopicCount+' topics')+
    shortcut('messages','Use words in context','contexts')+shortcut('proof','My vocabulary','go-proof'))+
    group('listen','Listen and speak',quiet?'<p>Quiet mode is on. Choose a listening mode on Today for audio.</p>'+btn('Go to Today','go-today'):
    rows(focus('listening','Understand spoken Chinese')+((pairedListening||standalone)?shortcut('listen','Compare two voices','listen-extra'):'')+shortcut('read','Read aloud','talk-read')+shortcut('listening','Listen and reply','talk-reply')+
     shortcut('explore','Guided conversations','talk-scene',speakingScenes.length+' situations')+shortcut('speak','Conversation studio','dialogue'))+
     '<small>Self-rated. Some models use your device’s synthesized voice.</small>')+
    group('book','Remember words and sentences',rows(focus('recognition','Recognize words')+focus('sentence','Read for meaning')+focus('construction','Build a sentence')+focus('grammar','Compare grammar')+(recentWords(s,r).length?shortcut('recognition','Review familiar words','word-review'):''))+memoryCard(items,jobs))+
    group('write','Write characters',reconstruction(s).history.length<2000?reconstructMenu(btn,delayedReviews(s,now()),true):'<p>Practice history is full.</p>')+
    group('repeat','Mix several skills',mixView()+btn('Start daily mix','mix-start'))+
    group('stairs','Check my level',btn('Adjust starting level','placement')+(due?btn('Independent check','check'):'<small>Independent checks need six days, three practice sessions and unused material.</small>')):
    rows(shortcut('proof','My vocabulary','go-proof')+shortcut('repeat','Resume your activity',activeScene(s)?'scene:resume':'resume')));
 }
 else if(page==='explore'){const choices:[Focus,string][]=[['recognition',v2?'Practice starter words':'Word recognition'],['sentence','Sentence meaning'],['grammar','Grammar contrast'],['construction','Sentence building'],['listening','Listening']];body=`${pageHeading('Explore','What would you like to practice?')}${corpus?'<details class="rank-browser"><summary>'+icon('search')+' Search '+ranks.lex.length.toLocaleString()+' dictionary entries</summary><input id="rank-search" placeholder="Hanzi, pinyin or English" aria-label="Search the corpus"><small>CC-CEDICT contributors · adapted under CC BY-SA 4.0 · <a href="https://cc-cedict.org/wiki/">Source</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/">License</a></small><div id="rank-hits"></div></details>':''}${corpus&&!run?'<section class="voice-card"><h2>Speak Mandarin</h2>'+'<div class="side-choices">'+shortcut('read','Read aloud','talk-read')+shortcut('listening','Listen and respond','talk-reply')+shortcut('speak','Conversation studio','dialogue','250 situations')+shortcut('explore','Guided conversations','talk-scene',speakingScenes.length+' situations')+'</div>'+'<small>Example voices use recordings where available or your device’s Mandarin voice. Self-rated.</small></section>':''}${(pairedListening||standalone)&&!run?'<section class="pattern"><h2>One message, two voices</h2><p>Listen first, switch speakers or slow it down. Practice without a score.</p><button class="secondary" data-action="listen-extra">Start listening →</button></section>':''}<section class="focus-list"><h2>Build a skill</h2><div class="side-choices">${v2?shortcut('proof','Vocabulary library','go-proof','Your words and observations'):''}
   ${corpus&&!run?shortcut('messages','Practice in context','contexts'):''}${choices.filter(([key])=>key!=='listening'||!standalone).map(([key,label])=>{const ready=!run&&!!propose(key);
 if(key==='recognition'&&!run&&!ready&&recentWords(s,r).length)return shortcut('recognition','Review familiar words','word-review','Your next scheduled review will appear on Today.');
 return ready?shortcut(key,label,'focus-'+key):`<div class="unavailable"><b>${label}</b><p class="quiet">${run?'Resume the current activity first.':key==='listening'?'Reviewed recordings are not available yet.':'No eligible material available right now.'}</p></div>`;}).join('')}</div></section>${!run&&reconstruction(s).history.length<2000?reconstructMenu(btn,delayedReviews(s,now()),corpus):''}<section><h2>Independent checks</h2>${run?'<p>Resume your current activity first.</p>':due?btn('Check in','check',true)+'<p>Optional. Answers come at the end.</p>':checkEligible(s,now())?'<p>No unused eligible check material is available right now. You can keep practicing.</p>':'<p>Available after at least six days and three completed practice sessions, with unused material.</p>'}</section>`;}

 else if(corpus){
   recommendation=null;
   body=todayView(suggestCheck&&!run);
 } else {recommendation=run?null:suggestCheck?propose(undefined,true):propose();const planned=run??recommendation?.run;const journey=journeyById(planned?.journeyId,r);const followUp=corpus&&!run?dueHanziFollowUp(s,now()):undefined;body=`<div class="eyebrow">Today</div><h1 tabindex="-1">${journey?esc(journey.title):run?'Continue your session.':planned?.stage==='check'?'See what you recognize.':planned?'Ready to practice?':v2?'You’re caught up for now.':'You’ve practiced everything available for now.'}</h1><p>${run?'Your place is saved.':journey?esc(journey.scene):planned?.stage==='check'?'An optional check-in using independent material.':!s.sampleSeen?'Try a short example before practice.':'Your practice stays on this device.'}</p>${!planned?`<p class="quiet">More practice may be ready later. Explore another activity or review what you have encountered.</p>${btn('Explore practice','go-explore',true)}${btn('Review your Chinese','go-proof')}`:''}${planned?btn(run?'Resume':planned.stage==='check'?'Check in':journey?'Begin':'Start practice',run?'resume':planned.stage==='check'?'check':'start',true):''}${!run&&planned?.stage==='check'?btn('Not now','decline-check'):''}${run&&['first_look','check'].includes(run.stage)?btn('End unfinished activity','abandon'):''}${run&&run.stage==='practice'?btn('Finish now','finish'):''}${planned?`<section><h2>${journey?'What this helps you do':'What’s inside'}</h2>${!journey&&!s.sampleSeen&&!run&&planned.stage!=='check'?'<ul class="parts"><li>Sample challenge <span>1 unrecorded response</span></li></ul>':''}${preview(planned)}${practicePacing(planned)}${v2&&planned.stage==='practice'&&!journey&&planned.focus!=='recognition'?'<p class="quiet">The next activity is chosen after your response.</p>':''}<p class="quiet">Stop or resume whenever you need.</p></section>`:''}<div class="statline"><span>${w.days} ${w.days===1?'day':'days'} this week</span>${prefs(s).weeklyPlan!==null?`<span>Plan: ${prefs(s).weeklyPlan} days</span>`:''}${prefs(s).planCue?`<span>When: ${esc(prefs(s).planCue!)}</span>`:''}</div>${!run&&prefs(s).onboarding?.revisitAfter&&!prefs(s).onboarding?.revisited&&Date.parse(prefs(s).onboarding!.revisitAfter!)<=Date.now()?'<section><h2>A new message</h2>'+btn('Try another situation','message-open')+'</section>':''}${followUp?'<section><h2>Recognize a character in a new sentence</h2>'+btn('Try a character revisit','hanzi-open')+'</section>':''}${weekMessage!==null?`<p>You practiced on ${weekMessage} days last week.</p>`:''}`;}}
 else if(run.stage==='practice'&&introductionPending(run)){const intro=r.introductions![introductionPending(run)!];body=`<header class="taskbar"><span>${icon('book')} Word study</span>${btn('Pause','pause')}</header><h1 tabindex="-1">Meet this word.</h1><div class="word-face"><div class="hanzi" lang="zh-Hans">${esc(intro.hanzi)}</div>${pronunciation(intro.hanzi,showPinyin(),intro.pinyin)}<h2>${esc(intro.meaning)}</h2></div>${sound()!=='quiet'&&dialogAudio[intro.hanzi]?btn(icon('play')+'Hear the word','word-audio'):''}<article ${!intro.example?'hidden':''}><b lang="zh-Hans">${esc(intro.example)}</b>${annotated(intro.example)}<p>${esc(intro.translation)}</p>${intro.contextId!==undefined?credit(intro.contextId):''}${intro.usageNote?`<p class="usage-note">${esc(intro.usageNote)}</p>`:''}</article><p class="quiet">${intro.example?'Read the example, then try the word from memory.':'Look away and try saying the word before you continue.'}</p>${btn('Continue','intro-next',true)}`;}

 else if(run.stage==='review'&&(run.events.some(e=>e.mode==='check')&&!completeCheck(run)||run.events.some(e=>e.mode==='first_look')&&!run.probeComplete&&!run.events.some(e=>e.mode==='practice'))){const isCheck=run.events.some(e=>e.mode==='check');body=`<div class="eyebrow">${isCheck?'Independent check':'First look'}</div><h1 tabindex="-1">${isCheck?'Check':'First look'} incomplete.</h1><p>We’ve saved your responses. This response set was not completed, so this activity will not be used to choose practice or report results.</p><p>You can return to practice whenever you’re ready.</p>${btn('Back to Today','close',true)}`;}
 else if(run.stage==='review'&&completeCheck(run)){body=`<div class="eyebrow">Check complete</div><h1 tabindex="-1">Here’s what this check showed.</h1><p class="quiet">${esc(new Date(run.events.at(-1)!.occurredAt).toLocaleDateString())}</p>${assessmentResults(run)}${btn('Back to Today','close',true)}`;}
 else if(run.stage==='probe_review'){const events=run.events.filter(e=>e.mode==='first_look');body=`<div class="eyebrow">First look complete</div><h1 tabindex="-1">Let’s choose your practice.</h1><p>These answers help choose words and contexts to work on. Not sure is a useful response.</p><details class="answer-review"><summary>Review the answers</summary>${reviewEvents(events)}</details>${btn('Continue practice','next',true)}`;}
 else if(corpus&&run.stage==='review'){body=practiceReview(run);}
 else if(run.stage==='review'&&run.journeyId){const j=journeyById(run.journeyId,r)!;const result=journeyResult(j,run.events);const final=result.closing&&r.items.find(q=>q.id===result.closing?.itemId);body=`<div class="eyebrow">${esc(j.scene)}</div><h1 tabindex="-1">${esc(j.title)}</h1><p>${esc(j.purpose)}</p><article><h2>${result.status==='unfinished'?'Continue another time':result.status==='independent-practice'?'You found the fitting answer':result.status==='supported-practice'?'You worked it out with help':'Something to revisit'}</h2><p>${result.status==='unfinished'?'You explored the situation but have not tried its final application.':result.status==='independent-practice'?'You answered the final situation correctly without Reveal. This is a practice observation, not a measure of retained learning.':result.status==='supported-practice'?'The final situation made sense with Reveal. We can revisit it later with less help.':'You have seen how the final situation works. We can return to it with support later.'}</p>${final?`<p lang="zh-Hans" class="hanzi">${esc(final.stimulus)}</p><p>${esc(final.explanation)}</p>`:''}</article><details class="answer-review"><summary>Review what you encountered</summary>${reviewEvents(run.events)}</details>${btn('Back to Today','close',true)}`;}
 else if(run.stage==='review'){const events=run.events.filter(e=>e.mode==='practice');const ask=run.stage==='review'&&run.events.some(e=>e.mode==='practice'&&!['skipped','technical_failure'].includes(e.outcome))&&!prefs(s).asked;body=`<div class="eyebrow">${'Practice complete'}</div><h1 tabindex="-1">Here are your answers.</h1>${run.adaptiveStop?'<p class="quiet">You reached your planned practice budget. Continue another time if you wish.</p>':''}${counts(events)}${reviewEvents(events)}${ask?planControl():btn('Back to Today','close',true)}`;}
 else {const q=item(r,run.plan[run.cursor]),e=run.events.at(-1),practice=run.stage==='practice',feedback=run.feedback,picked=run.draft,audio=q.modality==='audio',canRespond=!audio||!!run.heard,building=q.kind==='construction',tiles=Array.isArray(picked)?picked as readonly string[]:[],correction=feedback&&e?.outcome==='incorrect'&&q.kind==='grammar'?gapFeedback(q.stimulus,q.options[q.answer],showPinyin()):'',reviewOrder=building&&feedback&&e?.outcome==='incorrect'&&tiles.length>0,canConfirm=picked!==null&&(!building||picked==='not_sure'||tiles.length>0),j=journeyById(run.journeyId,r),phase=j?journeyPhase(j,q.id):undefined,dynamic=!!r.starterLearning&&practice&&!j&&starterItem(q);body=`<header class="taskbar"><b>Pīn</b>${btn(icon('pause')+'Pause','pause')}<span id="task-counter">${j?esc(j.title):`${practice?(q.context?'Everyday Chinese':run.plan[run.cursor].transfer?'New context':taskLabel(q)):run.stage==='check'?'Check':'First look'} ${run.cursor+1}${dynamic||v2&&practice&&(!run.focus||run.focus==='sentence')?'':` of ${run.plan.length}`}`}</span>${practice||!corpus?btn('Finish now','finish'):''}</header>${meter(run)}${j&&!building?`<div class="scene">${esc(j.scene)}</div>`:''}${!practice?`<p class="quiet">${run.stage==='first_look'?'This helps choose your practice. ':''}Answers come at the end.</p>`:''}<section class="stim"><h1 tabindex="-1" aria-describedby="task-counter">${correction?'Completed sentence':esc(building||q.kind==='grammar'?q.stimulus:j?(corpus?corpusJourneyPrompt(q):journeyPrompt(q)):q.prompt)}</h1>${audio?`<div class="audio">${btn(run.heard?'Play again':'Play audio','play',false,feedback)}<span>${run.heard?'Audio played':'Listen before answering'}</span>${feedback?'':btn(practice?'Skip audio':'Skip audio and end this activity','skip')}</div>${feedback?`<div class="hanzi" lang="zh-Hans">${esc(q.stimulus)}</div>`:''}`:building||q.kind==='grammar'?'':`<div class="hanzi" lang="${/\p{Script=Han}/u.test(q.stimulus)?'zh-Hans':'en'}">${esc(q.stimulus)}</div>`}</section>${run.journeyPolicy==='practical-v2'?cues(q.hints,run.hint,true,cueLevels(q)):''}${reviewOrder?`<div id="feedback" tabindex="-1">${orderFeedback(tiles,q.acceptedOrders!,annotated)}</div>`:building?`<div class="tile-builder"><h2>${run.journeyPolicy==='practical-v2'?'Your reply':'Your sentence'}</h2><div class="tile-row">${tiles.map((t,i)=>`<button data-action="tile-remove-${i}" lang="zh-Hans" ${feedback?'disabled':''}>${esc(t)}</button>`).join('')||'<p>Choose words below.</p>'}</div><h2>${run.journeyPolicy==='practical-v2'?'Put these pieces together':'Available words'}</h2><div class="tile-row">${shuffled(q.tiles!.map((t,i)=>({t,i})),run.seed+q.id).map(({t,i})=>`<button data-action="tile-add-${i}" lang="zh-Hans" ${feedback||tiles.includes(t)?'disabled':''}>${esc(t)}</button>`).join('')}</div><button class="secondary" data-action="tile-unsure" aria-pressed="${picked==='not_sure'}" ${feedback?'disabled':''}>Not sure</button></div>`:`<fieldset class="options"><legend>Choose one answer</legend>${[...run.plan[run.cursor].options.map(i=>q.options[i]),'Not sure'].map((label,i)=>{const v=i===4?'not_sure':i;const correct=feedback&&i!==4&&run.plan[run.cursor].options[i]===q.answer;const incorrect=feedback&&e?.outcome==='incorrect'&&picked===v;return `<label class="${correct?'good':incorrect?'bad':feedback&&picked===v?'neutral':''}"><input type="radio" name="answer" value="${v}" ${picked===v?'checked':''} ${feedback||!canRespond?'disabled':''}> <span ${i!==4&&/\p{Script=Han}/u.test(label)?'lang="zh-Hans" class="chinese-option"':''}>${esc(label)}</span>${correct?'<small>✓ Correct</small>':incorrect?'<small>Your answer</small>':''}</label>`;}).join('')}</fieldset>`}${run.journeyPolicy==='practical-v2'?'':cues(q.hints,run.hint,false,cueLevels(q))}${reviewOrder?`<div class="order-note"><p>${esc(q.explanation)}${j&&contrastFor(q,e!)?' '+esc(contrastFor(q,e!)!.note):''}</p></div>`:feedback&&e?`<article id="feedback" tabindex="-1" class="${correction?'gap-review':color(e)}">${correction||`<strong>${outcomeLabel(e)}</strong>${annotated(q.stimulus)}`}<p>${esc(feedbackText(q))}${j&&contrastFor(q,e)?` <span>${esc(contrastFor(q,e)!.note)}</span>`:''}</p></article>${practice&&sound()!=='quiet'&&dialogAudio[q.id.startsWith('s1-stage-')?lessons[Number(q.id.split('-')[2])]?.text:q.stimulus]?btn(icon('play')+'Hear the example','hear-model'):''}${practice&&offerGuide(s,r,corpus?2:1)?`<p class="quiet">Want to make this character more familiar?</p>${btn('Reconstruct this character','reconstruct-start-'+offerGuide(s,r,corpus?2:1)!.id)}`:''}`:''}<div class="actions">${btn(feedback?'Continue':run.journeyPolicy==='practical-v2'?(building?'Use this reply':'Confirm'):practice?'Check answer':'Confirm answer',feedback?'next':'confirm',true,!feedback&&(!canConfirm||!canRespond))}${practice&&!feedback&&canRespond&&picked==='not_sure'?`${nextCue(q,run.hint)!==null?btn(icon('lightbulb')+'Show a hint','reveal'):''}${btn(icon('eye')+'Show the answer','show-answer')}`:''}</div>${practice&&!feedback&&canRespond&&picked!=='not_sure'&&nextCue(q,run.hint)!==null?'<p class="quiet hint-note">Stuck? Choose Not sure to get a hint.</p>':''}`;}
 if(training&&run?.mix&&run.stage==='practice'&&item(r,run.plan[run.cursor]).audioStatus==='draft')body='<small>Listening rehearsal · unscored</small>'+body;
 root.innerHTML=training?`<main class="training ${run?.stage??''}">${body}</main>`:`<div class="shell"><header class="brand">${wordmark}</header><main class="main ${page}">${body}</main>${navigation()}</div>`;

 if(!training&&page==='proof')showWords('');
 if(training&&run?.sceneId&&run.stage==='practice'&&run.mix){
  const source=learningScenes.find(x=>x.id===run.sceneId)!;
  const q=item(r,run.plan[run.cursor]),trace=run.mix.traces[run.cursor];
  if(q.kind==='construction'){
   const counter=root.querySelector('#task-counter');
   if(counter)counter.textContent='Question '+(run.cursor+1)+' of '+run.plan.length;
  }
  const role=q.kind==='construction'?'Rebuild the question':run.sceneTargetIds?.includes(q.targetId)?'From your conversation':'Due for review';
  root.querySelector('.taskbar')?.insertAdjacentHTML('afterend','<div class="scene-thread"><i class="thumbnail setting-'+source.art+'"></i><span>'+source.title+'<small>'+role+'</small></span></div>');
  const visit=activeScene(s);
  if(visit&&run.cursor===0&&run.feedback){
   const drills=followUpDrills(visit,showPinyin(),onboardingRecording);
   if(drills){
    const feedback=root.querySelector('#feedback')??root.querySelector('.stim');
    feedback?.insertAdjacentHTML('afterend',drills);
    root.querySelector('.scene-thread span')?.insertAdjacentHTML('beforeend','<button type="button" class="drill-link" data-action="jump-to-replies">Try your replies ↓</button>');
   }
  }
  if(q.kind==='construction'&&!run.feedback&&sound()!=='quiet'){
   const hearing=activeScene(s)?.listeningPractice;
   root.querySelector('.stim')?.insertAdjacentHTML('beforeend',
    (hearing?'<p>Listen for the words you needed help with. Rebuild what you hear.</p>':'')+
    '<div class="phrase-tools">'+btn(icon('listen')+'Hear question','scene:listen:'+source.id)+btn('0.75×','scene:slow:'+source.id)+'</div><small role="status" data-audio-status></small>');
   if(hearing&&focus&&!run.draft)encounters.play(source.id);
  }
  if(trace&&run.feedback)root.querySelector('.actions')?.insertAdjacentHTML('beforeend',btn(icon('write')+'Practice writing '+source.write,'reconstruct-start-'+trace));
 }
 if(focus&&training&&run?.stage==='practice'&&!run.feedback)root.firstElementChild?.classList.add('arriving');
 const stimulus=root.querySelector('.stim');
 if(stimulus&&run?.stage==='practice'){
  const kind=item(r,run.plan[run.cursor]).kind;
  if(kind)stimulus.classList.add('task-'+kind);
 }
 if(stimulus){
   const question=stimulus.querySelector('h1')!;
   const options=root.querySelector('.options');
   const feedback=root.querySelector('#feedback');
   if(options&&stimulus.querySelector('.hanzi,.audio')){
     if(feedback)question.classList.add('visually-hidden');
     else options.before(question);
   }
   if(feedback)root.querySelectorAll('.cue').forEach(cue=>cue.remove());
   if(options&&feedback)options.before(feedback);
   const confirmButton=root.querySelector<HTMLButtonElement>('[data-action=confirm]');
   if(confirmButton&&options&&run?.stage==='practice'){
     confirmButton.textContent=confirmButton.disabled?'Choose an answer':'Confirm';
   }
 }
 if(focus){
   const target=root.querySelector<HTMLElement>('#feedback')??root.querySelector<HTMLElement>('h1');
   target?.focus({preventScroll:true});
   if(target&&target.getBoundingClientRect().top>window.innerHeight*.65)target.scrollIntoView({block:'center'});
 }
}
async function change(fn:()=>Snapshot,redraw=true,focusAction?:string){if(busy)return;const completing=s.run?.mix&&s.run.stage==='practice'&&s.run.feedback&&s.run.cursor===s.run.plan.length-1;busy=true;root.setAttribute('aria-busy','true');try{s=await store.commit(s.revision,validateSnapshot(returnToScene(fn()),r));queueCloud();if(redraw){render(!focusAction);
 if(completing&&activeScene(s)?.phase==='return')encounters.play(activeScene(s)!.scene);
 if(completing&&!s.run?.sceneId&&s.run?.stage==='review'&&!s.run.early&&sound()==='speak'&&!document.querySelector('dialog[open]'))practiceVoice(planVoice(),true);
 if(focusAction&&focusAction!=='none'){(root.querySelector<HTMLElement>(`[data-action="${focusAction}"]:not(:disabled)`)??root.querySelector<HTMLElement>('[data-action^=tile-add-]:not(:disabled)')??root.querySelector<HTMLElement>('[data-action=reconstruct-next]')??root.querySelector<HTMLElement>('[data-action=confirm]'))?.focus();}if(focusAction==='none'&&reconstruction(s).active){live.textContent=[root.querySelector('#reconstruct-step')?.textContent,root.querySelector('#reconstruct-cue')?.textContent].filter(Boolean).join('. ')||root.querySelector('h1')?.textContent||'Drawing saved';}else live.textContent=root.querySelector('#feedback')?.textContent??([root.querySelector('#task-counter')?.textContent,root.querySelector('h1')?.textContent].filter(Boolean).join('. ')||'Saved');}else{const b=root.querySelector<HTMLButtonElement>('[data-action=confirm]');if(b)b.disabled=false;}}catch(e){fail(e);}finally{busy=false;root.removeAttribute('aria-busy');}}
async function saveSetting(action:string,patch:Parameters<typeof changePreferences>[1],message:string){
 const revision=s.revision;
 await change(()=>changePreferences(s,patch),true,action);
 if(s.revision<=revision||page!=='settings')return;
 const toast=document.createElement('div');
 toast.className='saved-setting';
 toast.setAttribute('role','status');
 toast.textContent=message;
 root.append(toast);
 window.setTimeout(()=>toast.remove(),2600);
}
async function persistChoice(){if(busy)return;busy=true;root.setAttribute('aria-busy','true');const b=root.querySelector<HTMLButtonElement>('[data-action=confirm]');if(b)b.disabled=true;try{while(pendingChoice!==null){const v=pendingChoice;pendingChoice=null;s=await store.commit(s.revision,draft(s,v));queueCloud();}if(b){
   b.disabled=false;
   if(s.run?.stage==='practice')b.textContent='Confirm';
 }}catch(e){fail(e);}finally{busy=false;root.removeAttribute('aria-busy');}}
/** Help appears only once Not sure is chosen (attempt before help), so redraw when the choice crosses that line, keeping keyboard focus on the same answer. */
function refocusChoice(name:string,value:string){render();root.querySelector<HTMLInputElement>(`input[name=${name}][value="${value}"]`)?.focus();}
function fail(e:unknown){live.textContent='Unable to save. Reopen to continue.';root.insertAdjacentHTML('afterbegin','<p role="alert">Unable to save. Reopen to continue. Existing data is preserved.</p>');console.error(e);root.querySelectorAll<HTMLButtonElement|HTMLInputElement>('button,input').forEach(e=>e.disabled=true);root.querySelector('#reconstruct-pad')?.setAttribute('aria-disabled','true');}
function stop(){encounters.stop();if(player){player.pause();player=null;}}
function play(){const run=s.run,q=run&&item(r,run.plan[run.cursor]);if(!run||!q?.audioPath||!q.recordingId||player)return;const a=new Audio(recordings.get(q.recordingId)??q.audioPath);player=a;a.onended=()=>{if(player!==a)return;player=null;void change(()=>playbackComplete(s,r,q.recordingId!));};a.onerror=()=>{if(player===a){player=null;live.textContent='Audio unavailable. Skip or try again.';}};void a.play().catch(()=>{if(player===a){player=null;live.textContent='Audio unavailable. Skip or try again.';}});}
async function onToday(){page='today';paused=true;const w=weekly(s,new Date());weekMessage=w.previous;if((!account||s.history.length||s.run)&&prefs(s).summaryWeek!==w.week)await change(()=>changePreferences(s,{summaryWeek:w.week}));else render(true);}
async function restore(file:File){if(busy||hasProgress(s))return;const original=s;try{const restored=await importBackup(await file.text(),r);if(s!==original||busy||hasProgress(s)){live.textContent='Your profile changed. Restore canceled.';return}if(!window.confirm('Restore this backup and replace your current settings?'))return;await change(()=>{if(s!==original||hasProgress(s))throw Error('Local profile is no longer empty');return {...restored,revision:s.revision};});paused=true;page='today';render(true);}catch{live.textContent='Backup could not be restored.';root.insertAdjacentHTML('afterbegin','<p role="alert">Backup could not be restored. Existing data is preserved.</p>');}}
root.addEventListener('change',ev=>{const el=ev.target as HTMLInputElement;if(el.name==='environment'){
 root.querySelector('#mix-detail')!.textContent=audioModes[el.value as Sound].detail;
 }else if(el.name.startsWith('onboard-')){
 const action=followUpOpen?'hanzi-answer':el.name;
 const button=root.querySelector<HTMLButtonElement>('[data-action="'+action+'"]');
 if(button)button.disabled=false;
 }else if(el.name==='answer'){const was=s.run?.draft==='not_sure';pendingChoice=el.value==='not_sure'?'not_sure':Number(el.value);void persistChoice().then(()=>{if(was!==(s.run?.draft==='not_sure'))refocusChoice('answer',el.value);});}else if(el.name==='sample'){const was=sampleChoice===4;sampleChoice=Number(el.value);if(was!==(sampleChoice===4))refocusChoice('sample',el.value);else{const b=root.querySelector<HTMLButtonElement>('[data-action=sample-confirm]');if(b)b.disabled=false;}}else if(el.id==='restore'&&el.files?.[0]){const file=el.files[0];el.value='';void restore(file)}});
root.addEventListener('input',ev=>{const el=ev.target as HTMLInputElement;if(el.id==='rank-search'){root.querySelector('#rank-hits')!.innerHTML=librarySearch(el.value.trim());return}
 if(el.id==='trace-search'){
 const fold=(v:string)=>v.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 root.querySelectorAll<HTMLButtonElement>('.trace-list button').forEach(b=>b.hidden=!fold(b.textContent??'').includes(fold(el.value.trim())));
 return;
 }if(el.id==='word-search'){
 showWords(el.value);
}});
root.addEventListener('pointerdown',()=>document.documentElement.dataset.input='pointer',true);document.addEventListener('keydown',()=>document.documentElement.dataset.input='keyboard',true);
root.addEventListener('click',ev=>{const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');if(!b||b.disabled||busy)return;const act=b.dataset.action!;if(act.startsWith('freehand-'))return freehand(act.slice(9));
 if(act==='edit-topics'){
  editTopics(prefs(s).topics??[],topics=>void saveSetting(act,{topics},'Topics saved'));
  return;
 }
 if(act==='more-words'){showWords(root.querySelector<HTMLInputElement>('#word-search')!.value,true);return}
 if(act==='jump-to-replies'){
  const summary=root.querySelector<HTMLElement>('.scene-drills summary');
  summary?.focus({preventScroll:true});
  root.querySelector('.scene-drills')?.scrollIntoView({block:'start'});
  return;
 }
 if(act.startsWith('scene:')){stop();void encounters.act(act.slice(6));return}
 if((act==='browse-scenes'||act==='browse-scenes-explore')&&!s.run&&!activeScene(s)){
  browseScenes(sceneChoice,index=>chooseScene(index,'scene-preview'));return;
 }
 if((act==='scene-prev'||act==='scene-next')&&!s.run&&!activeScene(s)){
  chooseScene(sceneChoice+(act==='scene-prev'?-1:1),act);return;
 }
 if(act==='scene-preview'&&!s.run&&!activeScene(s)){
  history.pushState({pinPage:'today'},'');stop();void encounters.begin(learningScenes[sceneChoice].id);return;
 }
 if(act==='review-journal'&&s.run?.stage==='review'){
  page='proof';paused=true;void change(finishReview);return;
 }
 if(act==='memory-start'||act==='memory-map'){
  stop();const {items,jobs}=wordPlan();
  transfer(items,jobs,act==='memory-map',showPinyin(),w=>sound()==='quiet'?undefined:dialogAudio[w],async mark=>{
   const rev=s.revision;
   await change(()=>changePreferences(s,{retrieval:[...(prefs(s).retrieval??[]),mark].slice(-2000)}));
   return s.revision>rev;
  });return;
 }
 if(act==='dialogue'){
  stop();dialogue((prefs(s).talk??[]).filter(t=>t.at>(prefs(s).placement?.at??'')),baseLevel(s),showPinyin(),async mark=>{
   await change(()=>changePreferences(s,{talk:[...(prefs(s).talk??[]),mark].slice(-400)}));
   return prefs(s).talk?.at(-1)?.at===mark.at;
  },account?cloudCoach:undefined);return;
 }
 if(act==='contexts'){
  stop();
  const history=eligibleObservations(s,r),known=new Set<string>();
  for(const e of history)if(e.outcome==='correct'&&!e.hintLevel&&r.introductions?.[e.targetId])known.add(r.introductions[e.targetId].hanzi);
  contexts({level:k=>levelFor(s,r,history,k),known,focus:[...known].at(-1)??'',log:()=>prefs(s).contexts??[],pinyin:showPinyin(),quiet:sound()==='quiet',
   save:async mark=>{const revision=s.revision;await change(()=>changePreferences(s,{contexts:[...(prefs(s).contexts??[]),mark].slice(-1000)}),false);return s.revision>revision}
  });return;
 }
 if(act==='hear-model'&&s.run?.feedback){
 const q=item(r,s.run.plan[s.run.cursor]);const line=q.band!==undefined&&q.id.startsWith('s1-stage-')?lessons[Number(q.id.split('-')[2])]?.text:q.stimulus;
 if(dialogAudio[line]){stop();player=new Audio(dialogAudio[line]);void player.play().catch(()=>{live.textContent='Audio unavailable.'})}return;
 }
 if(act==='word-audio'&&s.run){
 const target=introductionPending(s.run);const text=target&&r.introductions?.[target]?.hanzi;
 if(text&&dialogAudio[text]){stop();player=new Audio(dialogAudio[text]);void player.play().catch(()=>{live.textContent='Audio unavailable.'})}return;
 }
 if(act==='placement'&&!s.run){
  const preference=root.querySelector<HTMLSelectElement>('[name=reading-support]')?.value;
  placement(r,baseLevel(s),sound()==='quiet'?{}:dialogAudio,result=>{
   page='today';paused=true;
   void change(()=>({...changePreferences(s,{pinyin:preference?(preference==='on'||preference==='auto'&&result.base<2):prefs(s).pinyin,placement:result,onboarding:{step:'done',guided:true,level:levelNames[result.base],focus:'reading'}}),sampleSeen:true}));
  });return;
 }
 if(act.startsWith('sound-')&&!s.run){void change(()=>changePreferences(s,{sound:act.slice(6) as Sound}),true,act);return;}
 if(act.startsWith('talk-')){practiceVoice(act==='talk-mix'?planVoice():[act.slice(5) as Mode],act==='talk-mix');return;}
 if(act==='mix-start'){paused=false;void change(dailyMix);return;}if(act.startsWith('account-')){void accountAction(act);return;}if(handleOnboarding(act))return;
 if(act.startsWith('write-after-review-')&&s.run?.stage==='review'){
  const id=act.slice('write-after-review-'.length);
  reconstructOpen=true;
  void change(()=>startReconstruction(finishReview(),r,uid(),id,now()));
  return;
 }
 if(act.startsWith('reconstruct-')){const a=reconstruction(s).active;if(act.startsWith('reconstruct-start-')||act.startsWith('reconstruct-review-')){reconstructOpen=true;const delayed=act.startsWith('reconstruct-review-');void change(()=>startReconstruction(s,r,uid(),act.slice(delayed?'reconstruct-review-'.length:'reconstruct-start-'.length),now(),delayed?'delayed':'encoding'));}else if(a){if(act==='reconstruct-resume'){reconstructOpen=true;render(true);}else if(act==='reconstruct-pause'){reconstructOpen=false;render(true);}else if(act==='reconstruct-end'||act==='reconstruct-complete'){reconstructOpen=false;paused=!a.parentRunId;page=a.parentRunId?'today':'explore';void change(()=>{const done=endReconstruction(s,now(),act==='reconstruct-complete');return done.run?.mix?next(done,r,now()):done;});}else if(act==='reconstruct-next')void change(()=>advanceReconstruction(s));else if(act==='reconstruct-extra')void change(()=>extraTrace(s));else if(act==='reconstruct-hint')void change(()=>showStrokeHint(s),true,'reconstruct-hint');else if(act==='reconstruct-demonstrate')void change(()=>demonstrateStroke(s),true,'reconstruct-demonstrate');else if(act==='reconstruct-undo'||act==='reconstruct-clear')void change(()=>editInk(s,act==='reconstruct-clear'),true,act);else if(act.startsWith('reconstruct-reflect-'))void change(()=>compareReconstruction(s,act.slice('reconstruct-reflect-'.length) as Reflection));}return;}if(act.startsWith('go-')){stop();if(act.slice(3)!==page)history.pushState({pinPage:act.slice(3)},'');if(act==='go-today'){void onToday();return;}page=act.slice(3);paused=true;render(true);return;}if(act.startsWith('focus-')){const candidate=propose(act.slice(6) as Focus);if(candidate){paused=false;void change(()=>({...candidate,sampleSeen:true}));}return;}if(act.startsWith('tile-')){stop();const run=s.run!;const q=item(r,run.plan[run.cursor]);const tiles=Array.isArray(run.draft)?[...run.draft] as string[]:[];if(act==='tile-unsure'){void change(()=>draft(s,'not_sure'),true,'tile-unsure');return;}const index=Number(act.split('-').at(-1));if(act.startsWith('tile-add'))tiles.push(q.tiles![index]);else tiles.splice(index,1);void change(()=>draftTiles(s,r,tiles),true,act);return;}switch(act){case 'start':if(!s.sampleSeen&&!recommendation?.run?.journeyId){sampleOpen=true;render(true);}else if(recommendation){paused=false;void change(()=>recommendation!.run?.journeyId?{...recommendation!,sampleSeen:true}:recommendation!);}break;case 'sample-confirm':if(sampleChoice!==null){sampleConfirmed=true;render(true);live.textContent=root.querySelector('#feedback')?.textContent??'';}break;case 'sample-reveal':sampleHint=2;sampleChoice=null;render(true);live.textContent=sampleChallenge.hints[1];break;case 'sample-next':case 'sample-skip':{const candidate=recommendation??propose();sampleOpen=false;page='today';if(candidate){paused=false;void change(()=>({...candidate,sampleSeen:true}));}else void change(()=>({...s,sampleSeen:true}));break;}case 'decline-check':checkOffer=null;page='today';paused=true;void change(()=>deferCheck(s,new Date()));break;case 'begin-check':{const candidate=checkOffer;checkOffer=null;if(candidate){paused=false;void change(()=>candidate);}break;}case 'intro-next':stop();void change(()=>acknowledgeIntroduction(s,r));break;case 'check':{const candidate=page==='today'&&!corpus?recommendation:propose(undefined,true);if(candidate){checkOffer=candidate;render(true);}break;}
case 'resume':paused=false;render(true);break;case 'confirm':stop();void change(()=>confirm(s,r,uid(),now()));break;case 'reveal':void change(()=>reveal(s,r),true,'reveal').then(()=>{const run=s.run;if(run?.hint)live.textContent=displayHint(item(r,run.plan[run.cursor]).hints[run.hint-1]??'',run.hint-1);});break;case 'show-answer':stop();void change(()=>showAnswer(s,r,uid(),now()));break;case 'next':{
 stop();
 const run=s.run!,trace=run.mix?.traces[run.cursor];
 if(trace&&!run.sceneId&&!reconstruction(s).history.some(a=>a.parentEventId===run.events.at(-1)?.id)){
  reconstructOpen=true;void change(()=>startReconstruction(s,r,uid(),trace,now()));
 }else void change(()=>next(s,r,now()));
 break;}case 'pause':stop();void onToday();break;case 'finish':stop();if(s.run?.stage==='first_look'||s.run?.stage==='check'){void onToday();}else{paused=false;void change(()=>finish(s,now()));}break;case 'abandon':if(window.confirm('End this unfinished activity? Submitted responses stay saved without results.'))void change(()=>deferCheck(abandonProbe(s),new Date()));break;case 'close-review':case 'close':{const incomplete=!!s.run?.events.some(e=>e.mode!=='practice')&&!s.run?.probeComplete&&!s.run?.checkComplete;paused=true;page='today';void change(()=>incomplete?deferCheck(closeReview(s),new Date()):finishReview());break;}case 'study-time-save':{const value=root.querySelector<HTMLSelectElement>('#study-minutes')?.value;void saveSetting(act,{studyMinutes:!value||value==='auto'?null:Number(value)},'Practice time saved');break;}case 'toggle-pinyin':void saveSetting(act,{pinyin:!showPinyin()},showPinyin()?'Pinyin hidden':'Pinyin enabled');break;case 'theme':void saveSetting(act,{theme:prefs(s).theme==='dark'?'light':'dark'},'Appearance saved');break;case 'weekly-save':case 'weekly-skip':{const v=root.querySelector<HTMLSelectElement>('#weekly-choice')?.value;const p=act==='weekly-skip'||v==='none'?null:Number(v);const raw=(root.querySelector<HTMLInputElement>('#plan-cue')?.value??'').replace(/\s+/g,' ').trim().slice(0,60);const cue=act==='weekly-skip'||!raw||!validPlanCue(raw)?(act==='weekly-skip'?prefs(s).planCue??null:null):raw;if(page==='settings')void saveSetting(act,{asked:true,weeklyPlan:p,planCue:cue},p?'Weekly plan saved':'Weekly target removed');else void change(()=>changePreferences(s,{asked:true,weeklyPlan:p,planCue:cue}));break;}case 'play':play();break;case 'skip':stop();void change(()=>confirm(s,r,uid(),now(),'skipped'));break;case 'export':void exportBackup(s,r).then(text=>{const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='pin-local-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}).catch(()=>{live.textContent='Backup unavailable.';});break;case 'clear':if(window.confirm('Clear this local profile? This cannot be undone without a backup.')){sceneChoice=0;void change(()=>({...initial(r),revision:s.revision}));}break;}});
function handleOnboarding(action:string):boolean {
 const progress=prefs(s).onboarding;
 const selected=(name:string)=>root.querySelector<HTMLInputElement>('input[name="'+name+'"]:checked')?.value;
 const save=(update:OnboardingProgress,pinyin=prefs(s).pinyin)=>void change(()=>changePreferences(s,{onboarding:update,pinyin}));
 switch(action){
  case 'word-review':openWordReview(s,r,showPinyin());break;
  case 'listen-extra':{
   if(!standalone){
    if(pairedListening)location.assign('../../build/apps/web/listening.html');
    break;
   }
   const dialog=document.createElement('dialog');
   dialog.className='listening-sheet';
   const close=document.createElement('button');
   close.className='secondary';
   close.textContent='← Back to Pīn';
   close.onclick=()=>dialog.close();
   const frame=document.createElement('iframe');
   frame.title='Listening practice';
   frame.setAttribute('sandbox','allow-scripts');
   frame.srcdoc=JSON.parse(standalone.textContent!);
   dialog.append(close,frame);
   dialog.onclose=()=>dialog.remove();
   document.body.append(dialog);
   dialog.showModal();
   break;
  }
  case 'recall-start':{
   const cards=dueCards();
   if(!s.run&&cards.length){recall={cards,index:0,shown:false};render(true)}
   break;
  }
  case 'recall-show':if(recall){recall.shown=true;render(true)}break;
  case 'recall-stop':recall=undefined;void onToday();break;
  case 'recall-yes':case 'recall-again':{
   const current=recall;
   if(!current?.shown)break;
   const card=current.cards[current.index];
   if(Date.now()<card.due){recall=undefined;void onToday();break;}
   const marks=rateRecall(s,card,action==='recall-yes',Date.now());
   void change(()=>changePreferences(s,{rehearsals:marks}),false).then(()=>{
    if(recall===current&&prefs(s).rehearsals?.some(m=>m.event===card.event.id&&m.at===marks.at(-1)?.at)){
     current.index++;current.shown=false;render(true);
    }
   });
   break;
  }
  case 'onboard-start':save({step:'focus'});break;
  case 'onboard-skip':void change(()=>({...s,sampleSeen:true}));break;
  case 'onboard-focus':{
   const choice=selected(action);
   if(!choice)break;
   if(!progress||progress.guided){
    const level=choice==='beginner'?'new':choice==='reading'?'everyday':choice;
    if(level!=='short'&&level!=='complex'&&level!=='new'&&level!=='everyday')break;
    const support=root.querySelector<HTMLSelectElement>('[name=reading-support]')?.value;
    const pinyin=support==='on'||(support!=='off'&&(level==='new'||level==='short'));
    const goals=Array.from(root.querySelectorAll<HTMLInputElement>('[name=goal]:checked'),input=>input.value as 'life'|'reply'|'write'|'listen');
    const environment=root.querySelector<HTMLInputElement>('[name=environment]:checked')?.value as Sound|undefined;
    void change(()=>({...changePreferences(s,{goals,topics:selectedTopics(root),pinyin,sound:environment??(goals.includes('reply')?'speak':'listen'),onboarding:{guided:true,focus:level==='new'?'beginner':'reading',level,step:'done'}}),sampleSeen:true}));
   }else save({focus:choice as OnboardingFocus,step:'level'});
   break;
  }
  case 'guided-transfer':
   if(progress?.guided&&progress.step==='feedback'&&!progress.transfer)
    save({...progress,transfer:true,firstExampleAnswer:progress.answer,answer:undefined,step:'try'});
   break;
  case 'guided-back':
   if(progress?.step==='feedback')save({...progress,step:'try',answer:undefined});
   else if(progress?.transfer)save({...progress,step:'feedback',answer:progress.firstExampleAnswer,transfer:false,firstExampleAnswer:undefined});
   else if(progress?.focus==='beginner'&&progress.step==='try')save({...progress,step:'encounter'});
   else save({guided:true,step:'focus'});
   break;
  case 'guided-pinyin':{
   if(!progress)break;
   const picked=selected('onboard-answer');
   void change(()=>changePreferences(s,{pinyin:!showPinyin()}),true,'guided-pinyin').then(()=>{
    if(picked===undefined)return;
    const input=root.querySelector<HTMLInputElement>(`input[name=onboard-answer][value="${picked}"]`);
    if(input){input.checked=true;input.dispatchEvent(new Event('change',{bubbles:true}));}
   });
   break;
  }
  case 'guided-reveal':if(progress)save({...progress,clueShown:true});break;
  case 'guided-easier':case 'guided-harder':{
   if(!progress)break;
   const levels:StartingLevel[]=['short','everyday','complex'];
   const index=levels.indexOf(progress.level!)+(action==='guided-easier'?-1:1);
   if(levels[index])save({...progress,level:levels[index],clueShown:false});
   break;
  }
  case 'onboard-level':{
   const level=selected(action) as StartingLevel|undefined;
   if(progress&&level)save({...progress,level,step:'pinyin'});
   break;
  }
  case 'onboard-pinyin':{
   const choice=selected(action);
   if(!progress||!choice)break;
   const teach=(progress.focus==='beginner'||progress.level==='new')&&progress.focus!=='listening'&&progress.focus!=='starting-point';
   save({...progress,step:teach?'encounter':'try'},choice==='show');
   break;
  }
  case 'onboard-try':if(progress)save({...progress,step:'try'});break;
  case 'onboard-play':{
   if(!progress?.focus||!progress.level||player)break;
   const recording=firstExercise(progress,onboardingRecording).recording;
   if(!recording)break;
   const audio=new Audio(recording);
   player=audio;
   audio.onended=()=>{if(player===audio){player=null;onboardingHeard=true;render(true);}};
   const unavailable=()=>{if(player===audio){player=null;onboardingWritten=true;render(true);}};
   audio.onerror=unavailable;
   void audio.play().catch(unavailable);
   break;
  }
  case 'onboard-written':stop();onboardingWritten=true;render(true);break;
  case 'onboard-answer':{
   const answer=selected(action);
   if(progress&&answer!==undefined){
    stop();
    if(progress.focus==='starting-point'&&progress.firstAnswer===undefined){
     onboardingHeard=false;onboardingWritten=false;
     save({...progress,firstAnswer:Number(answer)});
    }else save({...progress,step:'feedback',answer:Number(answer)});
   }
   break;
  }
  case 'onboard-back':{
   if(!progress)break;
   stop();onboardingHeard=false;onboardingWritten=false;
   if(progress.step==='focus')void change(()=>changePreferences(s,{onboarding:undefined}));
   else {
    const back={level:'focus',pinyin:'level',encounter:'pinyin',try:'pinyin',feedback:'try',done:'feedback'} as const;
    if(progress.step==='try'&&progress.firstAnswer!==undefined)save({...progress,firstAnswer:undefined});
    else save({...progress,step:back[progress.step],answer:undefined});
   }
   break;
  }
  case 'onboard-done':{
   if(!progress||progress.step!=='feedback'&&!(progress.step==='try'&&progress.focus==='starting-point'))break;
   const pace=Number(selected('pace'));
   const studyMinutes=[3,5,10].includes(pace)?pace:prefs(s).studyMinutes??null;
   const environment=root.querySelector<HTMLInputElement>('[name=environment]:checked')?.value as Sound|undefined;
   const completed={...changePreferences(s,{sound:environment??prefs(s).sound,studyMinutes,onboarding:{...progress,step:'done',revisitAfter:progress.guided?new Date(Date.now()+86400000).toISOString():undefined}}),sampleSeen:true};
   const unsureStart=progress.focus==='starting-point'&&progress.answer!==undefined
     &&progress.firstAnswer!==firstExercise({...progress,firstAnswer:undefined}).correct
     &&progress.answer!==firstExercise(progress).correct;
   const focus=progress.focus==='beginner'||progress.level==='new'||unsureStart?'recognition':progress.focus==='reading'?'sentence':progress.focus==='listening'?'listening':undefined;
   const training=corpus?completed:propose(focus,false,completed)??propose(undefined,false,completed);
   paused=!training?.run;
   page='today';
   void change(()=>training??completed);
   break;
  }
  case 'message-open':followUpOpen='message';followUpAnswer=null;render(true);break;
  case 'hanzi-open':
   followUpOpen=dueHanziFollowUp(s,now());
   followUpAnswer=null;
   render(true);
   break;
  case 'hanzi-answer':{
   const answer=selected('onboard-answer');
   if(!followUpOpen||answer===undefined)break;
   followUpAnswer=Number(answer);
   if(followUpOpen==='message'&&progress){save({...progress,revisited:true,revisitAnswer:followUpAnswer});break;}
   const character=followUpOpen as FollowUpCharacter;
   void change(()=>changePreferences(s,{hanziFollowUps:[...(prefs(s).hanziFollowUps??[]),character]}));
   break;
  }
  case 'hanzi-close':followUpOpen=undefined;followUpAnswer=null;render(true);break;
  default:return false;
 }
 return true;
}
const localDatabaseName=standalone?'pin-everyday-private-v1':corpus?'pin-local-draft-v3':expanded?'pin-local-legacy-expanded-regression-1':v2?'pin-local-legacy-context-regression-1':'pin-local-identity-regression-draft-3';
function storageRecovery(e:unknown){
 root.textContent='';
 const heading=document.createElement('h1');heading.textContent='Unable to open saved practice.';
 const detail=document.createElement('p');detail.textContent=e instanceof Error?e.message:String(e);
 const note=document.createElement('p');note.textContent='Your existing data has not been changed. Close other Pīn tabs and reopen.';
 root.append(heading,detail,note);
 if(corpus){
  const reset=document.createElement('button');reset.className='secondary';reset.textContent='Reset local test progress';
  reset.onclick=()=>{
   if(!window.confirm('Delete the local Pīn draft test profile on this browser and start again?'))return;
   reset.disabled=true;
   try{
    store?.close();
    const req=indexedDB.deleteDatabase(localDatabaseName);
    req.onblocked=()=>{note.textContent='Close all other Pīn tabs to finish resetting this test profile.';};
    req.onerror=()=>{note.textContent='Reset failed: '+(req.error?.message??'Storage unavailable');reset.disabled=false;};
    req.onsuccess=()=>location.reload();
   }catch(error){note.textContent='Reset failed: '+String(error);reset.disabled=false;}
  };
  root.append(reset);
 }
 live.textContent='Unable to open local data.';console.error(e);
}
let account:LearnerAccount|null=null;
let cloudMode:AccountMode='sign-in', cloudMessage='', cloudFailure=false;
let cloudStatus='Waiting to sync', syncTimer:number|undefined;
let syncing=false, profileReady=false;
let guestProgress:Snapshot|null=null;
let resetToken='';
const accountMarker='pin-amplify-account:'+amplifyOrigin;
const deleteMarker=accountMarker+':delete';
const accountScope=(id:string)=>localDatabaseName+'-account-'+encodeURIComponent(amplifyOrigin)+'-'+encodeURIComponent(id);
const accountUrl=(action:string)=>new URL(location.pathname+'?account='+action,location.origin).href;

function accountScreen(){
 root.innerHTML=accountView(cloudMode,esc(cloudMessage),cloudFailure);
 root.querySelector<HTMLElement>('h1')?.focus();
}

function storedAccount():LearnerAccount|null{
 try{
  const value=JSON.parse(localStorage.getItem(accountMarker)??'null');
  return typeof value?.id==='string'&&typeof value?.email==='string'?value:null;
 }catch{return null;}
}

function rememberAccount(value:LearnerAccount|null){
 try{
  if(value)localStorage.setItem(accountMarker,JSON.stringify(value));
  else localStorage.removeItem(accountMarker);
 }catch{/* The online session remains usable when browser storage is restricted. */}
}

function forgetLocalCopy(id:string){
 const request=indexedDB.deleteDatabase(accountScope(id));
 request.onblocked=()=>{cloudMessage='Close other Pīn tabs to finish clearing saved data on this device.';accountScreen();};
}

async function openAccount(user:LearnerAccount){
 sceneChoice=0;
 account=user;
 rememberAccount(user);
 store=await LocalStore.open(accountScope(user.id));
 const prior=await store.load();
 if(prior){
  s=validateSnapshot(prior,r);
 }else{
  // Read cloud progress before creating any local state on a new device.
  await syncProgress(store,progressFor(user.id),candidate=>validateSnapshot(candidate,r),()=>true);
  s=validateSnapshot(await store.load()??initial(r),r);
 }
 profileReady=true;
 paused=true;
 page='today';
 try{
  const current=await store.cloudState();
  if(!current.snapshot&&current.sync.version===0){
   const guest=await LocalStore.open(localDatabaseName);
   try{
    const priorGuest=await guest.load();
    if(priorGuest&&(hasProgress(priorGuest)||priorGuest.sampleSeen)){
     guestProgress=validateSnapshot(priorGuest,r);
    }
   }finally{guest.close();}
  }
 }catch{/* Incompatible guest data stays in its original database. */}
 render(true);
 queueCloud();
}

function queueCloud(delay=600){
 if(!account||!profileReady)return;
 window.clearTimeout(syncTimer);
 syncTimer=window.setTimeout(()=>void syncAccount(),delay);
}

function setCloudStatus(message:string){
 cloudStatus=message;
 const status=root.querySelector('#cloud-status');
 if(status)status.textContent=message;
}

async function syncAccount(allowSettings=false){
 if(!account||!profileReady||syncing)return;
 if(!navigator.onLine){setCloudStatus('Offline. Progress saved on this device.');return;}
 const user=account, local=store;
 let applying=false;
 syncing=true;
 try{
  if(busy){queueCloud();return;}
  const result=await syncProgress(local,progressFor(user.id),candidate=>validateSnapshot(candidate,r),()=>{
   if(busy||account!==user||!paused||page!=='today'&&!allowSettings||document.querySelector('.word-round,dialog.reply-review[open]')||recall||sampleOpen||followUpOpen||reconstructOpen)return false;
   applying=true;
   busy=true;
   return true;
  });
  if(account!==user)return;
  if(applying){
   const latest=await local.load();
   if(latest&&latest.revision!==s.revision){s=validateSnapshot(latest,r);guestProgress=null;render();}
  }
  setCloudStatus(result==='conflict'?'Two devices have different progress. This device’s copy is saved.':
   result==='queued'?'Changes are waiting to sync.':'Progress synced.');
  const resolveButton=root.querySelector<HTMLButtonElement>('[data-action=account-use-cloud]');
  if(resolveButton)resolveButton.hidden=result!=='conflict';
  if(result==='queued'&&paused&&page==='today')queueCloud(1500);
 }catch{if(account===user)setCloudStatus('Progress saved on this device. Cloud sync will retry.');}
 finally{syncing=false;if(applying)busy=false;}
}

function accountSettings(){
 if(!account)return '';
 return `<section><h2>Account</h2><p>${esc(account.email)}</p>
 <p id="cloud-status" role="status">${esc(cloudStatus)}</p>
 ${btn('Sync now','account-sync')}
 <button class="secondary" type="button" data-action="account-use-cloud" ${cloudStatus.startsWith('Two devices')?'':'hidden'}>Use cloud copy</button>
 ${btn('Sign out','account-sign-out')}
 ${btn('Delete account','account-delete')}</section>`;
}

async function accountAction(action:string){
 if(!backend)return;
 if(action==='account-preview'&&!account&&cloudMode==='sign-in'){
  previewScene(root,live,r,onboardingRecording,accountScreen);
  return;
 }
 if(action==='account-switch'||action==='account-forgot'){
  cloudMode=action==='account-forgot'?'forgot':cloudMode==='sign-in'?'sign-up':'sign-in';
  cloudMessage='';cloudFailure=false;accountScreen();return;
 }
 if(action==='account-retry'){location.reload();return;}
 if(action==='account-sync'){await syncAccount(true);return;}
 if(action==='account-import-skip'){guestProgress=null;render(true);return;}
 if(action==='account-import'&&guestProgress){
  const imported=guestProgress;
  guestProgress=null;
  await change(()=>({...imported,revision:s.revision}));
  return;
 }
 if(action==='account-use-cloud'&&account){
  if(!window.confirm('Replace progress on this device with the cloud copy? Download a backup first to keep this device’s version.'))return;
  busy=true;
  try{
   await acceptCloudCopy(store,progressFor(account.id),candidate=>validateSnapshot(candidate,r));
   s=validateSnapshot(await store.load(),r);
   guestProgress=null;
   setCloudStatus('Cloud copy restored.');
   render(true);
  }catch{setCloudStatus('Could not restore the cloud copy. Your local data is still available.');}
  finally{busy=false;}
  return;
 }
 if(!account)return;
 busy=true;
 try{
  if(action==='account-sign-out'){
   const {error}=await backend.auth.signOut();
   if(error)throw error;
   rememberAccount(null);
   location.assign(location.pathname);
  }
  if(action==='account-delete'&&window.confirm('Email a confirmation link to permanently delete your account and cloud progress?')){
   await backend.auth.$fetch('/delete-user',{method:'POST',body:{callbackURL:accountUrl('deleted')}});
   try{localStorage.setItem(deleteMarker,account.id);}catch{/* Cloud deletion is confirmed by email. */}
   setCloudStatus('Check your email to confirm account deletion.');
  }
 }catch{setCloudStatus('The account request failed. Check your connection and try again.');}
 finally{busy=false;}
}

root.addEventListener('submit',async event=>{
 if(!(event.target instanceof HTMLFormElement)||event.target.id!=='account-form'||!backend||busy)return;
 event.preventDefault();
 busy=true;
 const form=event.target;
 const values=new FormData(form);
 const email=String(values.get('email')??''),password=String(values.get('password')??'');
 const submit=form.querySelector('button')!;
 submit.disabled=true;
 cloudFailure=false;
 try{
  if(cloudMode==='sign-up'){
   const {error}=await backend.auth.signUp.email({email,password,callbackURL:accountUrl('verified')});
   if(error)throw error;
   cloudMode='sign-in';
   cloudMessage='Check your email to verify your account, then sign in.';
  }else if(cloudMode==='forgot'){
   const {error}=await backend.auth.requestPasswordReset({email,redirectTo:accountUrl('reset')});
   if(error)throw error;
   cloudMessage='If that email has an account, you’ll receive a password reset link.';
  }else if(cloudMode==='reset'){
   const {error}=await backend.auth.resetPassword({token:resetToken,newPassword:password});
   if(error)throw error;
   resetToken='';
   cloudMode='sign-in';
   cloudMessage='Password updated. Sign in with your new password.';
  }else{
   const {error}=await backend.auth.signIn.email({email,password});
   if(error)throw error;
   const {data,error:sessionError}=await backend.auth.getSession();
   if(sessionError||!data?.session)throw sessionError??Error('Session unavailable');
   try{await openAccount({id:data.session.user.id,email:data.session.user.email??email});return;}
   catch{accountUnavailable();return;}
  }
 }catch(error){
  cloudFailure=true;
  const code=(error as {code?:string}).code;
  cloudMessage=code==='EMAIL_NOT_VERIFIED'?'Check your inbox for a verification link.':
    code==='INVALID_EMAIL_OR_PASSWORD'?'Check your email and password.':
    cloudMode==='reset'?'The reset link could not be used. Request a new one.':
    'Could not complete the request. Check your connection and try again.';
 }
 finally{busy=false;}
 accountScreen();
});

function accountUnavailable(){
 root.innerHTML='<main class="training account-view"><h1 tabindex="-1">Progress is unavailable</h1><p>Reconnect and try again to load your account.</p>'+btn('Try again','account-retry',true)+btn('Sign out','account-sign-out')+'</main>';
 root.querySelector<HTMLElement>('h1')?.focus();
}

async function bootAccount(){
 if(!backend)return;
 const params=new URLSearchParams(location.search);
 const action=params.get('account');
 if(action){
  history.replaceState(null,'',location.pathname);
  if(action==='reset'){
   resetToken=params.get('token')??'';
   if(resetToken)cloudMode='reset';
   else cloudMessage='The reset link is incomplete. Request a new one.';
   accountScreen();
   return;
  }
  if(action==='verified')cloudMessage='Sign in after confirming your email.';
 }
 const cached=storedAccount();
 const {data,error}=await backend.auth.getSession();
 const user=data?.session?.user;
 if(action==='deleted'&&!error&&!user&&cached){
  try{
   if(localStorage.getItem(deleteMarker)===cached.id){
    forgetLocalCopy(cached.id);
    localStorage.removeItem(deleteMarker);
   }
  }catch{/* Cloud progress is removed by the database cascade. */}
  cloudMessage='Your account is signed out.';
 }
 if(user){try{await openAccount({id:user.id,email:user.email??cached?.email??''});}catch{accountUnavailable();}return;}
 if(error?.status===0&&cached){
  try{
   // Only reopen the last verified device copy when the network is unreachable.
   const local=await LocalStore.open(accountScope(cached.id));
   const snapshot=await local.load();
   local.close();
   if(snapshot){await openAccount(cached);return;}
  }catch{accountUnavailable();return;}
 }
 if(!error)rememberAccount(null);
 if(!error&&!cached&&!action&&!cloudMessage){
  try{
   if(!localStorage.getItem('pin.scene.seen')){
    previewScene(root,live,r,onboardingRecording,()=>{try{localStorage.setItem('pin.scene.seen','1')}catch{}accountScreen()});
    return;
   }
  }catch{}
 }
 else if(error)cloudMessage='Could not reach Pīn. Check your connection and try again.';
 accountScreen();
}

async function boot(){
 try{
  if(backend&&corpus){
   await bootAccount();
   window.addEventListener('storage',event=>{
    if((event.key===accountMarker||event.key===null)&&storedAccount()?.id!==account?.id){
     root.textContent='Opening Pīn…';
     location.reload();
    }
   });
   backend.auth.$store.subscribe(state=>{
    if(account&&!busy&&!state.isPending&&!state.error&&state.data?.user.id!==account.id){
     root.textContent='Opening Pīn…';
     location.reload();
    }
   });
   window.addEventListener('online',()=>queueCloud(0));
   window.addEventListener('offline',()=>setCloudStatus('Offline. Progress saved on this device.'));
   window.addEventListener('focus',()=>queueCloud(0));
   window.setInterval(()=>queueCloud(0),30000);
  }else{
   store=await LocalStore.open(localDatabaseName);
   s=corpus?await loadCorpusDraft(store,r):validateSnapshot(await store.load()??initial(r),r);
   await onToday();
  }
  if(!standalone&&'serviceWorker'in navigator&&!document.querySelector('meta[name=pin-dev]'))void navigator.serviceWorker.register('./sw.js').catch(()=>{});
 }catch(e){
  if(backend&&corpus)accountUnavailable();
  else storageRecovery(e);
 }
}
window.addEventListener('popstate',ev=>{
 if(!s||busy||guestProgress||!root.querySelector('.shell,.exchange-flow,.training:not(.account-view)'))return;
 encounters.suspend();stop();paused=true;page=['today','explore','proof','settings'].includes(ev.state?.pinPage)?ev.state.pinPage:'today';
 render(true);
});
void boot();
