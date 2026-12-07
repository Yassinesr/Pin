// Pīn governing criterion: Does this make something the learner previously couldn't understand or use become genuinely accessible?
// A journey is a bounded real-life intent, not a level, streak, or mastery claim.
import type {Item,Release} from './content.js';
import {prioritizedSupport,type LearnerResponse} from './learner-intelligence.js';
export interface Journey {id:string;title:string;scene:string;purpose:string;opening:string;support:readonly string[];stretch:readonly string[];closing:string;priority:number;readiness:readonly string[];}
export interface JourneyObservation {itemId:string;outcome:string;hintLevel:number;occurredAt:string;}
export function allJourneys(r:Release):readonly ExperienceJourney[]{return r.journeys?[...EXPERIENCE_JOURNEYS,...r.journeys]:EXPERIENCE_JOURNEYS;}
export const JOURNEYS:readonly Journey[]=[
 {id:'get-a-drink',title:'Getting a drink',scene:'At a café or someone’s home',purpose:'Understand a request for water and choose a fitting reply.',opening:'v2-request--beverage-water',support:['v2-drink-water','v2-i-drink-water','v2-you-drink-water'],stretch:['v2-you-drink-water'],closing:'v2-journey-water-close',priority:0,readiness:[]},
 {id:'friendly-encounter',title:'A friendly encounter',scene:'Meeting someone and offering help',purpose:'Understand a greeting, acknowledge someone and recognize a polite acceptance.',opening:'v2-greeting',support:['v2-thanks','v2-agreement'],stretch:['v2-thanks'],closing:'v2-journey-social-close',priority:1,readiness:[]},
 {id:'choose-a-drink',title:'Choose what you actually want',scene:'Ordering a different drink',purpose:'Express a preference and choose a different drink when offered one.',opening:'v2-preference--beverage-water',support:['v2-negative-preference--beverage-water','v2-request--beverage-tea','v2-request--beverage-coffee'],stretch:['v2-request--beverage-coffee'],closing:'v2-journey-preference-close',priority:2,readiness:['v2-journey-water-close','v2-request--beverage-water']},
 {id:'explain-a-choice',title:'Explain a change of plan',scene:'Making drinks with a friend',purpose:'Understand a refusal and its reason so you can respond appropriately.',opening:'v2-decline--beverage-water',support:['v2-negative-preference--beverage-water','v2-reason'],stretch:['v2-reason'],closing:'v2-journey-reason-close',priority:3,readiness:['v2-journey-preference-close','v2-decline--beverage-water','v2-reason']}
];
export interface ExperienceJourney extends Journey {goal:string}
export const EXPERIENCE_JOURNEYS:readonly ExperienceJourney[]=[
  {
    "id": "life-water-home",
    "goal": "get-a-drink",
    "title": "A drink at a friend's home",
    "scene": "A friend offers you water",
    "purpose": "Understand the offer and ask for water.",
    "opening": "life-water-home-open",
    "support": [
      "life-water-home-help"
    ],
    "stretch": [],
    "closing": "life-water-home-close",
    "priority": 0,
    "readiness": []
  },
  {
    "id": "life-water-cafe",
    "goal": "get-a-drink",
    "title": "Ask for water at a café",
    "scene": "A server offers you a drink",
    "purpose": "Recognize the offer and request water.",
    "opening": "life-water-cafe-open",
    "support": [
      "life-water-cafe-help"
    ],
    "stretch": [],
    "closing": "life-water-cafe-close",
    "priority": 1,
    "readiness": []
  },
  {
    "id": "life-social-door",
    "goal": "friendly-encounter",
    "title": "A small act of kindness",
    "scene": "You hold a door open",
    "purpose": "Recognize a greeting and a polite acceptance.",
    "opening": "life-social-door-open",
    "support": [
      "life-social-door-help"
    ],
    "stretch": [],
    "closing": "life-social-door-close",
    "priority": 2,
    "readiness": []
  },
  {
    "id": "life-social-shop",
    "goal": "friendly-encounter",
    "title": "A friendly shop visit",
    "scene": "A shopkeeper helps you",
    "purpose": "Recognize a greeting and thank someone.",
    "opening": "life-social-shop-open",
    "support": [
      "life-social-shop-help"
    ],
    "stretch": [],
    "closing": "life-social-shop-close",
    "priority": 3,
    "readiness": []
  },
  {
    "id": "life-choice-cafe",
    "goal": "choose-a-drink",
    "title": "Choose a different drink",
    "scene": "A café offers you tea",
    "purpose": "Understand an offer and request coffee instead.",
    "opening": "life-choice-cafe-open",
    "support": [
      "life-choice-cafe-help"
    ],
    "stretch": [],
    "closing": "life-choice-cafe-close",
    "priority": 4,
    "readiness": []
  },
  {
    "id": "life-choice-home",
    "goal": "choose-a-drink",
    "title": "Choose what to drink with a friend",
    "scene": "A friend offers coffee",
    "purpose": "Request tea instead of coffee.",
    "opening": "life-choice-home-open",
    "support": [
      "life-choice-home-help"
    ],
    "stretch": [],
    "closing": "life-choice-home-close",
    "priority": 5,
    "readiness": []
  },
  {
    "id": "life-reason-friend",
    "goal": "explain-a-choice",
    "title": "Understand a change of plan",
    "scene": "You're preparing drinks for a friend",
    "purpose": "Work out what to bring when someone changes their mind.",
    "opening": "life-reason-friend-open",
    "support": [
      "life-reason-friend-help"
    ],
    "stretch": [],
    "closing": "life-reason-friend-close",
    "priority": 6,
    "readiness": []
  },
  {
    "id": "life-reason-cafe",
    "goal": "explain-a-choice",
    "title": "A message before meeting",
    "scene": "You're meeting a friend at a café",
    "purpose": "Understand a preference and its explanation.",
    "opening": "life-reason-cafe-open",
    "support": [
      "life-reason-cafe-help"
    ],
    "stretch": [],
    "closing": "life-reason-cafe-close",
    "priority": 7,
    "readiness": []
  }
];
export function journeyById(id:string|undefined,r?:Release):Journey|ExperienceJourney|undefined{
  if(r?.journeys){
    const found=r.journeys.find(j=>j.id===id);
    if(found)return found;
  }
  return [...JOURNEYS,...EXPERIENCE_JOURNEYS].find(j=>j.id===id);
}
export const unaided=(e:JourneyObservation|undefined)=>e?.outcome==='correct'&&e.hintLevel===0;
export const members=(j:Journey)=>[j.opening,...new Set([...j.support,...j.stretch]),j.closing];


export function chooseJourney(items:readonly Item[],observations:readonly JourneyObservation[],at:string):Journey|undefined{
 const available=new Set(items.filter(q=>q.context&&q.bank==='practice'&&q.modality==='written').map(q=>q.id));
 const latest=new Map(observations.map(e=>[e.itemId,e]));
 const last=observations.at(-1);
 const candidates=JOURNEYS.filter(j=>members(j).every(id=>available.has(id))).map(j=>{
  const end=latest.get(j.closing),ready=!j.readiness.length||j.readiness.some(id=>unaided(latest.get(id)));
  const elapsed=end?Date.parse(at)-Date.parse(end.occurredAt):Infinity;
  // A hard goal remains discoverable through relevant observed evidence, not an assigned proficiency label.
  const eligible=ready||unaided(latest.get(j.opening));
  const repeat=last?.itemId===j.closing;
  const due=!!end&&elapsed>=86400000;
  const rank=!end?0:due?(!unaided(end)?1:2):3;
  return {j,eligible,rank,repeat:!!repeat,elapsed};
 }).filter(x=>x.eligible&&x.rank<3);
 candidates.sort((a,b)=>a.rank-b.rank||Number(a.repeat)-Number(b.repeat)||b.j.priority*Number(b.j.readiness.length>0)-a.j.priority*Number(a.j.readiness.length>0)||a.j.priority-b.j.priority);
 return candidates[0]?.j;
}
export function nextJourney(j:Journey,events:readonly JourneyObservation[]):string|undefined{
 if(!events.length)return j.opening;
 if(events.some(e=>e.itemId===j.closing))return undefined;
 const opening=events.find(e=>e.itemId===j.opening);
 if(!opening)return undefined;
 const route=unaided(opening)?j.stretch:j.support;
 const used=new Set(events.map(e=>e.itemId));
 // Two unresolved attempts are enough: finish with the same practical situation, with Reveal available.
 const difficulty=events.filter(e=>e.outcome!=='correct').length;
 if(difficulty>=2)return j.closing;
 return route.find(id=>!used.has(id))??j.closing;
}
export function journeyPhase(j:Journey,id:string){return id===j.opening?'encounter':id===j.closing?'apply':'connect';}
export function journeyResult(j:Journey,events:readonly JourneyObservation[]){
 const opening=events.find(e=>e.itemId===j.opening),closing=events.find(e=>e.itemId===j.closing);
 return {opening,closing,status:!closing?'unfinished':unaided(closing)?'independent-practice':closing.outcome==='correct'?'supported-practice':'needs-revisit'};
}

const prompts:Readonly<Record<string,string>>={
 'v2-request--beverage-water':'A guest at a café says this. What do they want?',
 'v2-drink-water':'Someone hands you a glass and says this. What are they asking you to do?',
 'v2-i-drink-water':'A friend tells you what they drink. What are they saying?',
 'v2-you-drink-water':'A friend asks about drinking water. What exactly are they asking?',
 'v2-greeting':'Someone greets you as you arrive. What did they say?',
 'v2-thanks':'You hold the door open. They say this. What do they mean?',
 'v2-agreement':'You offer to help and hear this. Did they accept?',
 'v2-preference--beverage-water':'A friend describes their preference. What do they like?',
 'v2-negative-preference--beverage-water':'Your friend corrects a misunderstanding about their preference. What do they mean?',
 'v2-request--beverage-tea':'Another customer orders a drink. What would they like?',
 'v2-request--beverage-coffee':'You hear another order at the café. What is being requested?',
 'v2-decline--beverage-water':'A friend replies when you offer water. What are they telling you?',
 'v2-reason':'Your friend explains their choice. What is the reason?'
};
export function journeyPrompt(q:Item){return prompts[q.id]??q.prompt;}

/** Pinned v2 path; legacy journey plans continue using nextJourney. */
export function nextIntelligentJourney(j:Journey,events:readonly LearnerResponse[],items:readonly Item[]):string|undefined{
 const normal=nextJourney(j,events);if(!normal||normal===j.opening||normal===j.closing)return normal;
 const opening=events.find(e=>e.itemId===j.opening);const route=unaided(opening)?j.stretch:j.support;
 return prioritizedSupport(items,route,events)??j.closing;
}
