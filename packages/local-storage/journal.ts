import {sceneById,sceneTopics,scenes} from '../learning-engine/scene-library.js';
import type {Snapshot} from '../learning-engine/session.js';

const time=(s:string)=>typeof s==='string'&&Number.isFinite(Date.parse(s));
const text=(s?:string)=>s===undefined||typeof s==='string'&&s.length<=240&&!/[\u0000-\u001f]/.test(s);
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0;
export function validateJournal(s:Snapshot){
 const topics=s.preferences?.topics;
 if(topics!==undefined&&(!Array.isArray(topics)||new Set(topics).size!==topics.length||
  topics.some(topic=>!sceneTopics.includes(topic))))throw Error('Invalid topics');
 const goals=s.preferences?.goals;
 if(goals!==undefined&&(!Array.isArray(goals)||new Set(goals).size!==goals.length||goals.some(key=>!['listen','reply','write','life'].includes(key))))throw Error('Invalid learning goals');
 const j=s.journal;
 if(j===undefined)return; // Existing schema 1 profiles have no journal.
 if(!j||!Array.isArray(j.visits)||!Array.isArray(j.personal)||j.active!==undefined&&!j.active)throw Error('Invalid journal');
 if(j.replies!==undefined){
  if(!Array.isArray(j.replies)||j.replies.length>3*scenes.length)throw Error('Invalid review queue');
  const keys=new Set<string>();
  for(const ref of j.replies){
   if(!ref||!sceneById(ref.scene)||![2,3].includes(ref.round)||!time(ref.at)||new Date(ref.at).toISOString()!==ref.at.replace(/(T\d\d:\d\d:\d\d)Z$/,'$1.000Z')||
     ref.branch!==undefined&&(ref.round!==3||ref.branch!==true)||
     ref.variation!==undefined&&(ref.round!==3||typeof ref.variation!=='boolean')||
     ref.step!==undefined&&(!count(ref.step)||ref.step>2)||
     Object.keys(ref).some(k=>!['scene','round','at','variation','branch','step'].includes(k)))throw Error('Invalid question review');
   const key=ref.scene+':'+ref.round+(ref.branch?':alternate':'');
   if(keys.has(key))throw Error('Duplicate question review');
   keys.add(key);
  }
 }
 const ids=new Set<string>();
 for(const p of j.personal){
  if(!p||!sceneById(p.scene)||ids.has(p.scene)||!time(p.updated)||!text(p.example)||!text(p.second)||!text(p.third)||!text(p.alternate)||!text(p.note)||
    p.saved!==undefined&&typeof p.saved!=='boolean'||p.challenge!==undefined&&!['later','accepted','attempted','used'].includes(p.challenge))throw Error('Invalid personal example');
  ids.add(p.scene);
 }
 const previous=new Map<string,string>(),runs=new Map(s.history.map(run=>[run.id,run]));
 for(const v of [...j.visits,...(j.active?[j.active]:[])]){
  if(!v||v.completedAt!==undefined&&(v===j.active||!time(v.completedAt))||
    v.replyHelp!==undefined&&(typeof v.replyHelp!=='boolean'||v.replyHelp&&(!v.first||v.phase==='hear'))||
    v.listeningPractice!==undefined&&typeof v.listeningPractice!=='boolean'||!v.id||!text(v.id)||!time(v.at)||!sceneById(v.scene)||!['quiet','speak','listen'].includes(v.mode)||
    !['hear','reply','example','practice','return','reflection','ending'].includes(v.phase)||
    !count(v.attempts)||!count(v.plays)||[v.hint,v.slow,v.pinyin,v.transcript,v.meaning,v.returnHelp,v.unavailable].some(b=>typeof b!=='boolean')||
    v.mode==='quiet'&&(v.plays||!v.transcript||v.slow)||v.response==='spoken'&&v.mode!=='speak'||
    v.previous!==previous.get(v.scene)||v.variationOf!==undefined&&!sceneById(v.variationOf)||
    (v.first!==undefined?!['match','miss','unsure'].includes(v.first)||!v.attempts:v.attempts||v.phase!=='hear')||
    (v.response!==undefined?!['thought','spoken','shown'].includes(v.response):!['hear','reply'].includes(v.phase))||
    (v.rating!==undefined?!['remembered','learning','shown'].includes(v.rating)||v.phase!=='ending':v.phase==='ending'))throw Error('Invalid encounter');
  const c=v.continuation;
  if(c!==undefined&&(!c||!v.response||!['example','practice','return','reflection','ending'].includes(v.phase)||
    c.undecided!==undefined&&(c.undecided!==true||c.round!==2||!c.compared||!!c.branch)||
    c.secondHelp!==undefined&&(c.secondHelp!==true||c.round!==3)||
    c.branch!==undefined&&(c.branch!==true||c.round===2&&!c.compared)||
    ![2,3].includes(c.round)||c.variation!==undefined&&(typeof c.variation!=='boolean'||c.variation&&c.round!==3)||
    typeof c.compared!=='boolean'||typeof c.help!=='boolean'))throw Error('Invalid follow-up');
  const current=v===j.active,run=current?s.run:runs.get(v.id);
  if(current&&runs.has(v.id)||!current&&v.phase!=='ending'||(current&&['hear','reply','example'].includes(v.phase)?
   !!run:!run||run.sceneId!==v.scene||v.id!==run.id||run.early||run.stage!==(v.phase==='practice'?'practice':'review')))throw Error('Orphan encounter');
  previous.set(v.scene,v.id);
 }
}
