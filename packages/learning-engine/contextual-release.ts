// Original, unreviewed context-runtime fixture. Choices individually authored.
import {experienceItems} from './experience-content.js';
import {practicalExpansion} from './practical-expansion.generated.js';
import {identityRelease,type Release,type Item} from './content.js';
const contextualItems: readonly Item[] = [
  {
    "id": "v2-greeting",
    "version": "1",
    "family": "v2-greeting",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:hello",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "你好！",
    "options": [
      "Hello!",
      "Thank you!",
      "Sorry!",
      "Goodbye!"
    ],
    "answer": 0,
    "explanation": "Hello!",
    "hints": [
      "你好 = hello",
      "Understand this as a useful expression in its own right.",
      "Hello!"
    ],
    "context": {
      "required": [
        "v2:hello"
      ],
      "characters": [
        "你",
        "好"
      ],
      "grammar": [],
      "group": "social-contact",
      "scene": "meeting",
      "intent": "greet",
      "entryOrder": 0
    }
  },
  {
    "id": "v2-thanks",
    "version": "1",
    "family": "v2-thanks",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:thanks",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "谢谢！",
    "options": [
      "Thank you!",
      "Hello!",
      "Sorry!",
      "Okay!"
    ],
    "answer": 0,
    "explanation": "Thank you!",
    "hints": [
      "谢谢 = thank you",
      "Understand this as a useful expression in its own right.",
      "Thank you!"
    ],
    "context": {
      "required": [
        "v2:thanks"
      ],
      "characters": [
        "谢"
      ],
      "grammar": [],
      "group": "social-contact",
      "scene": "hospitality",
      "intent": "thank",
      "entryOrder": 1
    }
  },
  {
    "id": "v2-agreement",
    "version": "1",
    "family": "v2-agreement",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:okay",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "好。",
    "options": [
      "Okay.",
      "Sorry.",
      "Thank you.",
      "Goodbye."
    ],
    "answer": 0,
    "explanation": "Okay.",
    "hints": [
      "好 = okay",
      "Understand this as a useful expression in its own right.",
      "Okay."
    ],
    "context": {
      "required": [
        "v2:okay"
      ],
      "characters": [
        "好"
      ],
      "grammar": [],
      "group": "social-contact",
      "scene": "social",
      "intent": "agree",
      "entryOrder": 2
    }
  },
  {
    "id": "v2-apology",
    "version": "1",
    "family": "v2-apology",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:sorry",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "对不起。",
    "options": [
      "Sorry.",
      "Hello.",
      "Thank you.",
      "Okay."
    ],
    "answer": 0,
    "explanation": "Sorry.",
    "hints": [
      "对不起 = sorry",
      "Understand this as a useful expression in its own right.",
      "Sorry."
    ],
    "context": {
      "required": [
        "v2:sorry"
      ],
      "characters": [
        "对",
        "不",
        "起"
      ],
      "grammar": [],
      "group": "social-contact",
      "scene": "social",
      "intent": "apologize",
      "entryOrder": 3
    }
  },
  {
    "id": "v2-accept-thanks",
    "version": "1",
    "family": "v2-accept-thanks",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:thanks",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "好，谢谢！",
    "options": [
      "Okay, thank you!",
      "No, thank you!",
      "Okay, goodbye!",
      "Sorry, thank you!"
    ],
    "answer": 0,
    "explanation": "Okay, thank you!",
    "hints": [
      "好 = okay; 谢谢 = thank you",
      "Understand this as a useful expression in its own right.",
      "Okay, thank you!"
    ],
    "context": {
      "required": [
        "v2:okay",
        "v2:thanks"
      ],
      "characters": [
        "好",
        "谢"
      ],
      "grammar": [],
      "group": "social-contact",
      "scene": "hospitality",
      "intent": "accept",
      "entryOrder": 4
    }
  },
  {
    "id": "v2-drink-water",
    "version": "1",
    "family": "v2-drink-water",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:drink",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "喝水。",
    "options": [
      "Drink water.",
      "Drink tea.",
      "Eat rice.",
      "Go home."
    ],
    "answer": 0,
    "explanation": "Drink water.",
    "hints": [
      "喝 = drink; 水 = water",
      "Understand this as a useful expression in its own right.",
      "Drink water."
    ],
    "context": {
      "required": [
        "v2:drink",
        "v2:water"
      ],
      "characters": [
        "喝",
        "水"
      ],
      "grammar": [],
      "group": "basic-drink",
      "scene": "daily-life",
      "intent": "request-action",
      "entryOrder": 5
    }
  },
  {
    "id": "v2-i-drink-water",
    "version": "1",
    "family": "v2-i-drink-water",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:water",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "我喝水。",
    "options": [
      "I drink water.",
      "I drink tea.",
      "You drink water.",
      "I eat rice."
    ],
    "answer": 0,
    "explanation": "I drink water.",
    "hints": [
      "我 = I; 喝 = drink; 水 = water",
      "Understand this as a useful expression in its own right.",
      "I drink water."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:drink",
        "v2:water"
      ],
      "characters": [
        "我",
        "喝",
        "水"
      ],
      "grammar": [],
      "group": "drink-habit",
      "scene": "daily-life",
      "intent": "describe-action",
      "entryOrder": 6
    }
  },
  {
    "id": "v2-you-drink-water",
    "version": "1",
    "family": "v2-you-drink-water",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:ma",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "你喝水吗？",
    "options": [
      "Do you drink water?",
      "Do I drink water?",
      "Do you drink tea?",
      "You don't drink water."
    ],
    "answer": 0,
    "explanation": "Do you drink water?",
    "hints": [
      "你 = you; 喝 = drink; 水 = water; 吗 = yes/no question particle",
      "吗 marks a yes/no question.",
      "Do you drink water?"
    ],
    "context": {
      "required": [
        "v2:you",
        "v2:drink",
        "v2:water",
        "v2:ma"
      ],
      "characters": [
        "你",
        "喝",
        "水",
        "吗"
      ],
      "grammar": [
        "yes-no"
      ],
      "group": "drink-habit-question",
      "scene": "daily-life",
      "intent": "ask-habit",
      "entryOrder": 7
    }
  },
  {
    "id": "v2-request--beverage-water",
    "version": "1",
    "family": "v2-request",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:want",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "我想喝水。",
    "options": [
      "I'd like to drink water.",
      "I'd like to drink tea.",
      "You'd like to drink water.",
      "I don't want to drink water."
    ],
    "answer": 0,
    "explanation": "I'd like to drink water.",
    "hints": [
      "我 = I; 想 = want to; 喝 = drink; 水 = water",
      "想 + verb expresses intention or desire.",
      "I'd like to drink water."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:want",
        "v2:drink",
        "v2:water"
      ],
      "characters": [
        "我",
        "想",
        "喝",
        "水"
      ],
      "grammar": [
        "desire"
      ],
      "group": "drink-desire",
      "scene": "cafe",
      "intent": "express-desire",
      "entryOrder": 8
    }
  },
  {
    "id": "v2-request--beverage-tea",
    "version": "1",
    "family": "v2-request",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:tea",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "我想喝茶。",
    "options": [
      "I'd like to drink tea.",
      "I'd like to drink water.",
      "You'd like to drink tea.",
      "I don't want to drink tea."
    ],
    "answer": 0,
    "explanation": "I'd like to drink tea.",
    "hints": [
      "我 = I; 想 = want to; 喝 = drink; 茶 = tea",
      "想 + verb expresses intention or desire.",
      "I'd like to drink tea."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:want",
        "v2:drink",
        "v2:tea"
      ],
      "characters": [
        "我",
        "想",
        "喝",
        "茶"
      ],
      "grammar": [
        "desire"
      ],
      "group": "drink-desire",
      "scene": "cafe",
      "intent": "express-desire",
      "entryOrder": 9
    }
  },
  {
    "id": "v2-request--beverage-coffee",
    "version": "1",
    "family": "v2-request",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:coffee",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "我想喝咖啡。",
    "options": [
      "I'd like to drink coffee.",
      "I'd like to drink tea.",
      "You'd like to drink coffee.",
      "I don't want to drink coffee."
    ],
    "answer": 0,
    "explanation": "I'd like to drink coffee.",
    "hints": [
      "我 = I; 想 = want to; 喝 = drink; 咖啡 = coffee",
      "想 + verb expresses intention or desire.",
      "I'd like to drink coffee."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:want",
        "v2:drink",
        "v2:coffee"
      ],
      "characters": [
        "我",
        "想",
        "喝",
        "咖",
        "啡"
      ],
      "grammar": [
        "desire"
      ],
      "group": "drink-desire",
      "scene": "cafe",
      "intent": "express-desire",
      "entryOrder": 10
    }
  },
  {
    "id": "v2-offer--beverage-water",
    "version": "1",
    "family": "v2-offer",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:want",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "你想喝水吗？",
    "options": [
      "Would you like to drink water?",
      "Would you like to drink tea?",
      "Would I like to drink water?",
      "You don't want to drink water."
    ],
    "answer": 0,
    "explanation": "Would you like to drink water?",
    "hints": [
      "你 = you; 想 = want to; 喝 = drink; 水 = water; 吗 = yes/no question particle",
      "想 + verb expresses intention or desire. 吗 marks a yes/no question.",
      "Would you like to drink water?"
    ],
    "context": {
      "required": [
        "v2:you",
        "v2:want",
        "v2:drink",
        "v2:water",
        "v2:ma"
      ],
      "characters": [
        "你",
        "想",
        "喝",
        "水",
        "吗"
      ],
      "grammar": [
        "desire",
        "yes-no"
      ],
      "group": "drink-offer",
      "scene": "hospitality",
      "intent": "offer",
      "entryOrder": 11
    }
  },
  {
    "id": "v2-decline--beverage-water",
    "version": "1",
    "family": "v2-decline",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:not",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "我今天不想喝水。",
    "options": [
      "I don't want to drink water today.",
      "I want to drink water today.",
      "I don't want to drink tea today.",
      "I don't want to drink water tomorrow."
    ],
    "answer": 0,
    "explanation": "I don't want to drink water today.",
    "hints": [
      "我 = I; 今天 = today; 不 = not; 想 = want to; 喝 = drink; 水 = water",
      "A time expression precedes the predicate. 不 negates a state or habitual/intended action. 想 + verb expresses intention or desire.",
      "I don't want to drink water today."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:today",
        "v2:not",
        "v2:want",
        "v2:drink",
        "v2:water"
      ],
      "characters": [
        "我",
        "今",
        "天",
        "不",
        "想",
        "喝",
        "水"
      ],
      "grammar": [
        "time",
        "negation",
        "desire"
      ],
      "group": "drink-decline",
      "scene": "meal",
      "intent": "decline",
      "entryOrder": 12
    }
  },
  {
    "id": "v2-preference--beverage-water",
    "version": "1",
    "family": "v2-preference",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:like",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "我喜欢喝水。",
    "options": [
      "I like drinking water.",
      "I don't like drinking water.",
      "I like drinking tea.",
      "You like drinking water."
    ],
    "answer": 0,
    "explanation": "I like drinking water.",
    "hints": [
      "我 = I; 喜欢 = like; 喝 = drink; 水 = water",
      "喜欢 + verb/object expresses preference.",
      "I like drinking water."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:like",
        "v2:drink",
        "v2:water"
      ],
      "characters": [
        "我",
        "喜",
        "欢",
        "喝",
        "水"
      ],
      "grammar": [
        "preference"
      ],
      "group": "drink-preference",
      "scene": "cafe",
      "intent": "express-preference",
      "entryOrder": 13
    }
  },
  {
    "id": "v2-negative-preference--beverage-water",
    "version": "1",
    "family": "v2-negative-preference",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:like",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "我不喜欢喝水。",
    "options": [
      "I don't like drinking water.",
      "I like drinking water.",
      "I don't like drinking tea.",
      "You don't like drinking water."
    ],
    "answer": 0,
    "explanation": "I don't like drinking water.",
    "hints": [
      "我 = I; 不 = not; 喜欢 = like; 喝 = drink; 水 = water",
      "不 negates a state or habitual/intended action. 喜欢 + verb/object expresses preference.",
      "I don't like drinking water."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:not",
        "v2:like",
        "v2:drink",
        "v2:water"
      ],
      "characters": [
        "我",
        "不",
        "喜",
        "欢",
        "喝",
        "水"
      ],
      "grammar": [
        "negation",
        "preference"
      ],
      "group": "drink-preference",
      "scene": "cafe",
      "intent": "decline",
      "entryOrder": 14
    }
  },
  {
    "id": "v2-permission-drink--beverage-water",
    "version": "1",
    "family": "v2-permission-drink",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:can",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "我可以喝水吗？",
    "options": [
      "May I drink water?",
      "May I drink tea?",
      "May you drink water?",
      "I don't want to drink water."
    ],
    "answer": 0,
    "explanation": "May I drink water?",
    "hints": [
      "我 = I; 可以 = may / can; 喝 = drink; 水 = water; 吗 = yes/no question particle",
      "可以 + verb expresses permission. 吗 marks a yes/no question.",
      "May I drink water?"
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:can",
        "v2:drink",
        "v2:water",
        "v2:ma"
      ],
      "characters": [
        "我",
        "可",
        "以",
        "喝",
        "水",
        "吗"
      ],
      "grammar": [
        "permission",
        "yes-no"
      ],
      "group": "drink-permission",
      "scene": "hospitality",
      "intent": "ask-permission",
      "entryOrder": 15
    }
  },
  {
    "id": "v2-reason",
    "version": "1",
    "family": "v2-reason",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:because",
    "modality": "written",
    "prompt": "What does this mean?",
    "stimulus": "我想喝水，因为我真渴。",
    "options": [
      "I want to drink water because I'm really thirsty.",
      "I want to drink tea because I'm really thirsty.",
      "I want to drink water because I'm really busy.",
      "I don't want to drink water because I'm really thirsty."
    ],
    "answer": 0,
    "explanation": "I want to drink water because I'm really thirsty.",
    "hints": [
      "我 = I; 想 = want to; 喝 = drink; 水 = water; 因为 = because; 真 = really; 渴 = thirsty",
      "想 + verb expresses intention or desire. 因为 introduces an explanation. 真 or 一点 modifies degree in the specified construction. An adjectival predicate describes a state.",
      "I want to drink water because I'm really thirsty."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:want",
        "v2:drink",
        "v2:water",
        "v2:because",
        "v2:really",
        "v2:thirsty"
      ],
      "characters": [
        "我",
        "想",
        "喝",
        "水",
        "因",
        "为",
        "真",
        "渴"
      ],
      "grammar": [
        "desire",
        "reason",
        "degree",
        "predicate"
      ],
      "group": "drink-desire",
      "scene": "meal",
      "intent": "explain",
      "entryOrder": 16
    }
  },
  {
    "id": "v2-journey-water-close",
    "version": "1",
    "family": "v2-offer",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:want",
    "modality": "written",
    "prompt": "Your host offers you a drink. You want water. Which reply fits?",
    "stimulus": "你想喝水吗？",
    "options": [
      "我想喝水。",
      "我不想喝水。",
      "我想喝茶。",
      "我想喝咖啡。"
    ],
    "answer": 0,
    "explanation": "我想喝水。 — I'd like some water. This reply answers the host's question.",
    "hints": [
      "想 = want to; 喝 = drink; 水 = water; 茶 = tea; 咖啡 = coffee; 不 = not.",
      "The host is asking whether you want water. Reply with what you want to drink.",
      "我想喝水。 — I'd like some water."
    ],
    "context": {
      "required": [
        "v2:you",
        "v2:want",
        "v2:drink",
        "v2:water",
        "v2:ma",
        "v2:i",
        "v2:not",
        "v2:tea",
        "v2:coffee"
      ],
      "characters": [
        "你",
        "想",
        "喝",
        "水",
        "吗",
        "我",
        "不",
        "茶",
        "咖",
        "啡"
      ],
      "grammar": [
        "desire",
        "yes-no",
        "negation"
      ],
      "group": "drink-reply",
      "scene": "hospitality",
      "intent": "respond-to-offer",
      "entryOrder": 11
    }
  },
  {
    "id": "v2-journey-social-close",
    "version": "1",
    "family": "v2-accept-thanks",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:thanks",
    "modality": "written",
    "prompt": "You offer to help someone. They say this. How did they respond?",
    "stimulus": "好，谢谢！",
    "options": [
      "They accepted and thanked you.",
      "They refused and asked you to leave.",
      "They apologized for being late.",
      "They asked for directions."
    ],
    "answer": 0,
    "explanation": "好，谢谢！ — Okay, thank you! They are accepting and thanking you.",
    "hints": [
      "好 = okay; 谢谢 = thank you.",
      "The two expressions together accept an offer and acknowledge the help.",
      "They accepted and thanked you."
    ],
    "context": {
      "required": [
        "v2:okay",
        "v2:thanks"
      ],
      "characters": [
        "好",
        "谢"
      ],
      "grammar": [],
      "group": "social-contact",
      "scene": "hospitality",
      "intent": "interpret-polite-response",
      "entryOrder": 4
    }
  },
  {
    "id": "v2-journey-preference-close",
    "version": "1",
    "family": "v2-offer",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:want",
    "modality": "written",
    "prompt": "At a café, someone offers tea. You want coffee instead. Which reply asks for coffee?",
    "stimulus": "你想喝茶吗？",
    "options": [
      "我想喝咖啡。",
      "我想喝茶。",
      "我不想喝咖啡。",
      "我想喝水。"
    ],
    "answer": 0,
    "explanation": "我想喝咖啡。 — I'd like coffee. This tells them which drink you want instead.",
    "hints": [
      "茶 = tea; 咖啡 = coffee; 水 = water; 不 = not.",
      "Use 我想喝 followed by the drink you want.",
      "我想喝咖啡。 — I'd like coffee."
    ],
    "context": {
      "required": [
        "v2:you",
        "v2:want",
        "v2:drink",
        "v2:tea",
        "v2:ma",
        "v2:i",
        "v2:coffee",
        "v2:not",
        "v2:water"
      ],
      "characters": [
        "你",
        "想",
        "喝",
        "茶",
        "吗",
        "我",
        "咖",
        "啡",
        "不",
        "水"
      ],
      "grammar": [
        "desire",
        "yes-no",
        "negation"
      ],
      "group": "drink-choice",
      "scene": "cafe",
      "intent": "request-alternative",
      "entryOrder": 11
    }
  },
  {
    "id": "v2-journey-reason-close",
    "version": "1",
    "family": "v2-reason",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:because",
    "modality": "written",
    "prompt": "A friend sends you this message while you're preparing drinks. What should you offer?",
    "stimulus": "我今天不想喝水，因为我想喝茶。",
    "options": [
      "Tea",
      "Water",
      "Coffee",
      "No drink"
    ],
    "answer": 0,
    "explanation": "They don't want water today because they want tea. Offer tea.",
    "hints": [
      "今天 = today; 不想 = don't want; 水 = water; 因为 = because; 茶 = tea.",
      "The part after 因为 explains why they decline water.",
      "They want tea instead of water."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:today",
        "v2:not",
        "v2:want",
        "v2:drink",
        "v2:water",
        "v2:because",
        "v2:tea"
      ],
      "characters": [
        "我",
        "今",
        "天",
        "不",
        "想",
        "喝",
        "水",
        "因",
        "为",
        "茶"
      ],
      "grammar": [
        "time",
        "negation",
        "desire",
        "reason"
      ],
      "group": "explain-drink-choice",
      "scene": "daily-life",
      "intent": "interpret-reason",
      "entryOrder": 16
    }
  }
];

export const contextualRelease:Release={...identityRelease,lineageId:'local-context-v2',lineageVersion:1,compatibleFrom:1,id:'local-context-v2-draft-1',learningPolicy:'context-v2',targets:[...identityRelease.targets,...[{"id":"v2:hello","isolated":false,"pairEligible":false},{"id":"v2:thanks","isolated":false,"pairEligible":false},{"id":"v2:okay","isolated":false,"pairEligible":false},{"id":"v2:sorry","isolated":false,"pairEligible":false},{"id":"v2:drink","isolated":false,"pairEligible":false},{"id":"v2:water","isolated":false,"pairEligible":false},{"id":"v2:i","isolated":false,"pairEligible":false},{"id":"v2:you","isolated":false,"pairEligible":false},{"id":"v2:ma","isolated":false,"pairEligible":false},{"id":"v2:want","isolated":false,"pairEligible":false},{"id":"v2:tea","isolated":false,"pairEligible":false},{"id":"v2:coffee","isolated":false,"pairEligible":false},{"id":"v2:today","isolated":false,"pairEligible":false},{"id":"v2:not","isolated":false,"pairEligible":false},{"id":"v2:like","isolated":false,"pairEligible":false},{"id":"v2:can","isolated":false,"pairEligible":false},{"id":"v2:because","isolated":false,"pairEligible":false},{"id":"v2:really","isolated":false,"pairEligible":false},{"id":"v2:thirsty","isolated":false,"pairEligible":false}]],introductions:{...identityRelease.introductions,...{"v2:hello":{"hanzi":"你好","pinyin":"nǐ hǎo","meaning":"hello","example":"你好，小林。","translation":"Hello, Xiaolin."},"v2:thanks":{"hanzi":"谢谢","pinyin":"xièxie","meaning":"thank you","example":"谢谢你。","translation":"Thank you."},"v2:okay":{"hanzi":"好","pinyin":"hǎo","meaning":"okay","example":"好，我们走。","translation":"Okay, let's go."},"v2:sorry":{"hanzi":"对不起","pinyin":"duìbuqǐ","meaning":"sorry","example":"对不起，我来晚了。","translation":"Sorry, I'm late."},"v2:drink":{"hanzi":"喝","pinyin":"hē","meaning":"drink","example":"喝茶。","translation":"Drink tea."},"v2:water":{"hanzi":"水","pinyin":"shuǐ","meaning":"water","example":"一杯水。","translation":"A glass of water."},"v2:ma":{"hanzi":"吗","pinyin":"ma","meaning":"yes/no question particle","example":"你好吗？","translation":"How are you?"},"v2:want":{"hanzi":"想","pinyin":"xiǎng","meaning":"want to","example":"我想回家。","translation":"I want to go home."},"v2:tea":{"hanzi":"茶","pinyin":"chá","meaning":"tea","example":"一杯茶。","translation":"A cup of tea."},"v2:coffee":{"hanzi":"咖啡","pinyin":"kāfēi","meaning":"coffee","example":"一杯咖啡。","translation":"A cup of coffee."},"v2:not":{"hanzi":"不","pinyin":"bù","meaning":"not","example":"我不去。","translation":"I'm not going."},"v2:like":{"hanzi":"喜欢","pinyin":"xǐhuan","meaning":"like","example":"我喜欢音乐。","translation":"I like music."},"v2:can":{"hanzi":"可以","pinyin":"kěyǐ","meaning":"may / can","example":"我可以进去吗？","translation":"May I go in?"},"v2:because":{"hanzi":"因为","pinyin":"yīnwèi","meaning":"because","example":"因为下雨。","translation":"Because it's raining."}}},vocabulary:{"v2:hello":{"hanzi":"你好","meaning":"hello"},"v2:thanks":{"hanzi":"谢谢","meaning":"thank you"},"v2:okay":{"hanzi":"好","meaning":"okay"},"v2:sorry":{"hanzi":"对不起","meaning":"sorry"},"v2:drink":{"hanzi":"喝","meaning":"drink"},"v2:water":{"hanzi":"水","meaning":"water"},"v2:i":{"hanzi":"我","meaning":"I"},"v2:you":{"hanzi":"你","meaning":"you"},"v2:ma":{"hanzi":"吗","meaning":"yes/no question particle"},"v2:want":{"hanzi":"想","meaning":"want to"},"v2:tea":{"hanzi":"茶","meaning":"tea"},"v2:coffee":{"hanzi":"咖啡","meaning":"coffee"},"v2:today":{"hanzi":"今天","meaning":"today"},"v2:not":{"hanzi":"不","meaning":"not"},"v2:like":{"hanzi":"喜欢","meaning":"like"},"v2:can":{"hanzi":"可以","meaning":"may / can"},"v2:because":{"hanzi":"因为","meaning":"because"},"v2:really":{"hanzi":"真","meaning":"really"},"v2:thirsty":{"hanzi":"渴","meaning":"thirsty"}},items:[...identityRelease.items,...contextualItems]};

// Additive catalog: every previous item and version remains unchanged.
export const experienceRelease:Release={...contextualRelease,experiencePolicy:'practical-v2',items:[...contextualRelease.items,...experienceItems]};

/** Separate opt-in local development lineage: no migration or release approval. */
export const expandedPracticalRelease:Release={
 ...experienceRelease,id:'local-practical-expansion-draft-1',lineageId:'local-practical-expansion',lineageVersion:1,compatibleFrom:1,status:'draft',
 targets:[...experienceRelease.targets,...practicalExpansion.targets],
 vocabulary:{...experienceRelease.vocabulary,...practicalExpansion.vocabulary},
 items:[...experienceRelease.items,...practicalExpansion.items],
 journeys:practicalExpansion.journeys
};
