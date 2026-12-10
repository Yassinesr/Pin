// Governing criterion: Does this make something the learner previously couldn't understand or use become genuinely accessible?
// Contrast hypotheses are not lexical, character, or grammar mastery evidence.
import type {Item,Release} from './content.js';
import type {Event} from './session.js';
export type Barrier='drink-choice'|'speaker'|'negation'|'social-response'|'time'|'action'|'question'|'reason';
interface Contrast {index:number;kind:Barrier;note:string;support:readonly string[]}
interface ContrastSpec {version:string;options:readonly string[];choices:readonly Contrast[]}
const CONTRASTS:Readonly<Record<string,ContrastSpec>>={
  "v2-request--beverage-water": {
    "version": "1",
    "options": [
      "I'd like to drink water.",
      "I'd like to drink tea.",
      "You'd like to drink water.",
      "I don't want to drink water."
    ],
    "choices": [
      {
        "index": 1,
        "kind": "drink-choice",
        "note": "水 means water here, not tea.",
        "support": [
          "v2-drink-water"
        ]
      },
      {
        "index": 2,
        "kind": "speaker",
        "note": "我 refers to the speaker; 你 refers to the listener.",
        "support": [
          "v2-i-drink-water",
          "v2-you-drink-water"
        ]
      },
      {
        "index": 3,
        "kind": "negation",
        "note": "想 expresses wanting; 不想 expresses not wanting.",
        "support": []
      }
    ]
  },
  "v2-greeting": {
    "version": "1",
    "options": [
      "Hello!",
      "Thank you!",
      "Sorry!",
      "Goodbye!"
    ],
    "choices": [
      {
        "index": 1,
        "kind": "social-response",
        "note": "你好 greets someone; 谢谢 thanks them.",
        "support": [
          "v2-thanks"
        ]
      },
      {
        "index": 2,
        "kind": "social-response",
        "note": "你好 is a greeting, not an apology.",
        "support": [
          "v2-agreement"
        ]
      },
      {
        "index": 3,
        "kind": "social-response",
        "note": "你好 opens an encounter, rather than ending it.",
        "support": [
          "v2-agreement"
        ]
      }
    ]
  },
  "v2-preference--beverage-water": {
    "version": "1",
    "options": [
      "I like drinking water.",
      "I don't like drinking water.",
      "I like drinking tea.",
      "You like drinking water."
    ],
    "choices": [
      {
        "index": 1,
        "kind": "negation",
        "note": "喜欢 is liking; 不喜欢 is not liking.",
        "support": [
          "v2-negative-preference--beverage-water"
        ]
      },
      {
        "index": 2,
        "kind": "drink-choice",
        "note": "水 is water; 茶 is tea.",
        "support": [
          "v2-request--beverage-tea"
        ]
      },
      {
        "index": 3,
        "kind": "speaker",
        "note": "我 refers to the person speaking, not the person listening.",
        "support": []
      }
    ]
  },
  "v2-decline--beverage-water": {
    "version": "1",
    "options": [
      "I don't want to drink water today.",
      "I want to drink water today.",
      "I don't want to drink tea today.",
      "I don't want to drink water tomorrow."
    ],
    "choices": [
      {
        "index": 1,
        "kind": "negation",
        "note": "不想 changes wanting into not wanting.",
        "support": [
          "v2-negative-preference--beverage-water"
        ]
      },
      {
        "index": 2,
        "kind": "drink-choice",
        "note": "水 is water; 茶 is tea.",
        "support": []
      },
      {
        "index": 3,
        "kind": "time",
        "note": "今天 is today; 明天 is tomorrow.",
        "support": []
      }
    ]
  },
  "v2-drink-water": {
    "version": "1",
    "options": [
      "Drink water.",
      "Drink tea.",
      "Eat rice.",
      "Go home."
    ],
    "choices": [
      {
        "index": 1,
        "kind": "drink-choice",
        "note": "水 means water, not tea.",
        "support": []
      },
      {
        "index": 2,
        "kind": "action",
        "note": "喝 is drinking, whereas 吃 is eating.",
        "support": []
      },
      {
        "index": 3,
        "kind": "action",
        "note": "喝水 is drinking water, not going home.",
        "support": []
      }
    ]
  },
  "v2-i-drink-water": {
    "version": "1",
    "options": [
      "I drink water.",
      "I drink tea.",
      "You drink water.",
      "I eat rice."
    ],
    "choices": [
      {
        "index": 1,
        "kind": "drink-choice",
        "note": "水 is water, not tea.",
        "support": []
      },
      {
        "index": 2,
        "kind": "speaker",
        "note": "我 is I; 你 is you.",
        "support": [
          "v2-you-drink-water"
        ]
      },
      {
        "index": 3,
        "kind": "action",
        "note": "喝水 is drinking water, not eating rice.",
        "support": []
      }
    ]
  },
  "v2-you-drink-water": {
    "version": "1",
    "options": [
      "Do you drink water?",
      "Do I drink water?",
      "Do you drink tea?",
      "You don't drink water."
    ],
    "choices": [
      {
        "index": 1,
        "kind": "speaker",
        "note": "你 addresses the listener.",
        "support": [
          "v2-i-drink-water"
        ]
      },
      {
        "index": 2,
        "kind": "drink-choice",
        "note": "水 means water here.",
        "support": [
          "v2-drink-water"
        ]
      },
      {
        "index": 3,
        "kind": "question",
        "note": "吗 turns this into a question.",
        "support": []
      }
    ]
  },
  "v2-negative-preference--beverage-water": {
    "version": "1",
    "options": [
      "I don't like drinking water.",
      "I like drinking water.",
      "I don't like drinking tea.",
      "You don't like drinking water."
    ],
    "choices": [
      {
        "index": 1,
        "kind": "negation",
        "note": "不 before 喜欢 changes the meaning to not liking.",
        "support": []
      },
      {
        "index": 2,
        "kind": "drink-choice",
        "note": "水 means water.",
        "support": [
          "v2-request--beverage-tea"
        ]
      },
      {
        "index": 3,
        "kind": "speaker",
        "note": "我 refers to the person speaking.",
        "support": []
      }
    ]
  },
  "v2-reason": {
    "version": "1",
    "options": [
      "I want to drink water because I'm really thirsty.",
      "I want to drink tea because I'm really thirsty.",
      "I want to drink water because I'm really busy.",
      "I don't want to drink water because I'm really thirsty."
    ],
    "choices": [
      {
        "index": 1,
        "kind": "drink-choice",
        "note": "The drink mentioned is water, 水.",
        "support": []
      },
      {
        "index": 2,
        "kind": "reason",
        "note": "渴 means thirsty; 因为 introduces the reason.",
        "support": []
      },
      {
        "index": 3,
        "kind": "negation",
        "note": "想 is wanting, without 不 here.",
        "support": [
          "v2-negative-preference--beverage-water"
        ]
      }
    ]
  },
  "life-water-home-open": {
    "version": "1",
    "options": [
      "Would you like some water?",
      "Would you like tea?",
      "Are you hungry?",
      "Do you like coffee?"
    ],
    "choices": [
      {
        "index": 1,
        "kind": "drink-choice",
        "note": "水 means water, whereas 茶 means tea.",
        "support": []
      },
      {
        "index": 2,
        "kind": "action",
        "note": "喝水 means drink water, not eat food.",
        "support": []
      },
      {
        "index": 3,
        "kind": "drink-choice",
        "note": "The offer mentions 水, water, not coffee.",
        "support": []
      }
    ]
  },
  "life-water-cafe-open": {
    "version": "1",
    "options": [
      "Water",
      "Tea",
      "Coffee",
      "Rice"
    ],
    "choices": [
      {
        "index": 1,
        "kind": "drink-choice",
        "note": "水 means water; 茶 means tea.",
        "support": []
      },
      {
        "index": 2,
        "kind": "drink-choice",
        "note": "The question mentions 水, not 咖啡.",
        "support": []
      },
      {
        "index": 3,
        "kind": "drink-choice",
        "note": "水 is water, not rice.",
        "support": []
      }
    ]
  },
  "life-choice-cafe-open": {
    "version": "1",
    "options": [
      "Tea",
      "Coffee",
      "Water",
      "No drink"
    ],
    "choices": [
      {
        "index": 1,
        "kind": "drink-choice",
        "note": "茶 is tea; 咖啡 is coffee.",
        "support": []
      },
      {
        "index": 2,
        "kind": "drink-choice",
        "note": "茶 is tea, not 水.",
        "support": []
      },
      {
        "index": 3,
        "kind": "question",
        "note": "吗 marks a question about whether you want tea.",
        "support": []
      }
    ]
  },
  "life-choice-home-open": {
    "version": "1",
    "options": [
      "Coffee",
      "Tea",
      "Water",
      "Nothing"
    ],
    "choices": [
      {
        "index": 1,
        "kind": "drink-choice",
        "note": "咖啡 is coffee; 茶 is tea.",
        "support": []
      },
      {
        "index": 2,
        "kind": "drink-choice",
        "note": "咖啡 is coffee, not 水.",
        "support": []
      },
      {
        "index": 3,
        "kind": "question",
        "note": "吗 marks a question about whether you want coffee.",
        "support": []
      }
    ]
  },
  "life-reason-friend-open": {
    "version": "1",
    "options": [
      "They don't want coffee today.",
      "They want coffee today.",
      "They don't want tea today.",
      "They want coffee tomorrow."
    ],
    "choices": [
      {
        "index": 1,
        "kind": "negation",
        "note": "不想 means do not want.",
        "support": []
      },
      {
        "index": 2,
        "kind": "drink-choice",
        "note": "咖啡 refers to coffee, not tea.",
        "support": []
      },
      {
        "index": 3,
        "kind": "time",
        "note": "今天 means today, not tomorrow.",
        "support": []
      }
    ]
  },
  "life-reason-cafe-open": {
    "version": "1",
    "options": [
      "They don't want tea today.",
      "They want tea today.",
      "They don't want coffee today.",
      "They want tea tomorrow."
    ],
    "choices": [
      {
        "index": 1,
        "kind": "negation",
        "note": "不想 means do not want.",
        "support": []
      },
      {
        "index": 2,
        "kind": "drink-choice",
        "note": "茶 means tea, not coffee.",
        "support": []
      },
      {
        "index": 3,
        "kind": "time",
        "note": "今天 means today, not tomorrow.",
        "support": []
      }
    ]
  },
  "life-social-door-open": {
    "version": "1",
    "options": [
      "Hello!",
      "Thank you!",
      "Sorry!",
      "Goodbye!"
    ],
    "choices": [
      {
        "index": 1,
        "kind": "social-response",
        "note": "你好 greets someone; 谢谢 thanks them.",
        "support": []
      },
      {
        "index": 2,
        "kind": "social-response",
        "note": "你好 is a greeting, not an apology.",
        "support": []
      },
      {
        "index": 3,
        "kind": "social-response",
        "note": "你好 starts an encounter rather than ending it.",
        "support": []
      }
    ]
  },
  "life-social-shop-open": {
    "version": "1",
    "options": [
      "Hello!",
      "Sorry!",
      "Goodbye!",
      "Thank you!"
    ],
    "choices": [
      {
        "index": 1,
        "kind": "social-response",
        "note": "你好 is a greeting, not an apology.",
        "support": []
      },
      {
        "index": 2,
        "kind": "social-response",
        "note": "你好 opens an encounter rather than ending it.",
        "support": []
      },
      {
        "index": 3,
        "kind": "social-response",
        "note": "你好 greets someone; 谢谢 thanks them.",
        "support": []
      }
    ]
  }
};
export interface LearnerResponse {itemId:string;itemVersion?:string;outcome:string;hintLevel:number;response?:unknown;occurredAt:string}
export function contrastFor(q:Item|undefined,e:LearnerResponse|undefined):Contrast|undefined {
 if(!q||!e||e.itemId!==q.id||e.itemVersion!==q.version||e.outcome!=='incorrect'||e.hintLevel!==0||typeof e.response!=='number'||e.response===q.answer)return undefined;
 const spec=CONTRASTS[q.id];if(!spec||spec.version!==q.version||spec.options.length!==q.options.length||spec.options.some((x,i)=>x!==q.options[i]))return undefined;
 return spec.choices.find(x=>x.index===e.response);
}
export function prioritizedSupport(items:readonly Item[],route:readonly string[],events:readonly LearnerResponse[]):string|undefined {
 const used=new Set(events.map(e=>e.itemId)),remaining=route.filter(id=>!used.has(id));
 const last=events.at(-1),q=items.find(q=>q.id===last?.itemId),signal=contrastFor(q,last);
 return remaining.find(id=>signal?.support.includes(id))??remaining[0];
}
export type SkillDimension='written-word'|'spoken-word'|'written-grammar-contrast'|'spoken-grammar-contrast'|'guided-construction'|'written-context'|'spoken-context'|'character-recognition'|'character-reconstruction';
export interface SkillRow {dimension:SkillDimension;id:string;correct:number;incorrect:number;uncertain:number;assisted:number;families:string[];dates:string[];last:string;state:'observed'|'fragile'|'supported'|'uncertain'}
/** A single identity for direct skill evidence and planning. A context response does not
 * identify every constituent sense or character as known. */
export function skillIdentity(q:Item):{dimension:SkillDimension;id:string}{
 const written=q.modality==='written';
 if(q.kind==='recognition')return {dimension:written?'written-word':'spoken-word',id:q.targetId};
 if(q.kind==='grammar'&&q.constructionId)return {dimension:written?'written-grammar-contrast':'spoken-grammar-contrast',id:q.constructionId};
 if(q.kind==='construction'&&q.constructionId)return {dimension:'guided-construction',id:q.constructionId};
 return {dimension:written?'written-context':'spoken-context',id:q.context?JSON.stringify([q.context.group,q.context.intent]):q.id};
}
export const skillKey=(s:{dimension:SkillDimension;id:string})=>JSON.stringify([s.dimension,s.id]);
export function projectLearner(r:Release,eligible:readonly Event[]){
 const rows=new Map<string,SkillRow>(),signals=new Map<Barrier,{kind:Barrier;observations:number;last:string;note:string;support:readonly string[]}>();
 const seen=new Set<string>();
 let retiredObservations=0;
 for(const e of eligible){
  if(seen.has(e.id)||!e.firstAttempt||!['correct','incorrect','not_sure'].includes(e.outcome))continue;seen.add(e.id);
  const q=r.items.find(x=>x.id===e.itemId&&x.version===e.itemVersion&&x.family===e.familyId&&x.modality===e.modality&&x.targetId===e.targetId);if(!q){retiredObservations++;continue;}
  const {dimension,id}=skillIdentity(q);
  const key=skillKey({dimension,id}),p:SkillRow=rows.get(key)??{dimension,id,correct:0,incorrect:0,uncertain:0,assisted:0,families:[],dates:[],last:e.occurredAt,state:'uncertain'};
  if(e.hintLevel>0){p.assisted++;if(!p.correct&&!p.incorrect&&!p.uncertain)p.state='supported';}
  else {if(e.outcome==='correct'){p.correct++;p.state='observed';if(!p.families.includes(q.family))p.families.push(q.family);const day=e.occurredAt.slice(0,10);if(!p.dates.includes(day))p.dates.push(day);}
  else if(e.outcome==='incorrect'){p.incorrect++;p.state='fragile';}
  else {p.uncertain++;p.state='uncertain';}}
  p.last=e.occurredAt;rows.set(key,p);
  const c=contrastFor(q,e);if(c){const before=signals.get(c.kind);signals.set(c.kind,{kind:c.kind,observations:(before?.observations??0)+1,last:e.occurredAt,note:c.note,support:c.support});}
 }
 // Historical signals remain hypotheses; later correct context answers do not prove component resolution.
 return {skills:[...rows.values()],contrastHypotheses:[...signals.values()],unobservedDimensions:(['written-word','spoken-word','written-grammar-contrast','spoken-grammar-contrast','guided-construction','written-context','spoken-context','character-recognition','character-reconstruction'] as const).filter(d=>![...rows.values()].some(r=>r.dimension===d)),retiredObservations};
}
