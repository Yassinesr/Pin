// Generated from reviewed editorial candidate; draft only.
import type {Item,Intro} from './content.js';
export const corpusRevisions:readonly {id:string;priorVersion:string;item:Item}[] = [
  {
    "id": "b-book",
    "priorVersion": "3",
    "item": {
      "id": "b-book",
      "version": "4",
      "family": "b-book",
      "bank": "practice",
      "targetId": "book",
      "kind": "construction",
      "modality": "written",
      "prompt": "What does this sentence mean?",
      "stimulus": "Build: She did not read a book today.",
      "options": [],
      "answer": 0,
      "explanation": "Both word orders are correct: the time can come before or after the subject.",
      "hints": [
        "她 = she; 今天 = today; 看书 = read a book.",
        "Use 没 before 看书 here; time can precede or follow the subject.",
        "她今天没看书 / 今天她没看书"
      ],
      "constructionId": "nonoccurrence",
      "tiles": [
        "书",
        "她",
        "今天",
        "不",
        "看",
        "没"
      ],
      "acceptedOrders": [
        [
          "她",
          "今天",
          "没",
          "看",
          "书"
        ],
        [
          "今天",
          "她",
          "没",
          "看",
          "书"
        ]
      ]
    }
  },
  {
    "id": "b-listen",
    "priorVersion": "3",
    "item": {
      "id": "b-listen",
      "version": "4",
      "family": "b-listen",
      "bank": "practice",
      "targetId": "listen",
      "kind": "construction",
      "modality": "written",
      "prompt": "What does this sentence mean?",
      "stimulus": "Build: He did not listen to music yesterday.",
      "options": [],
      "answer": 0,
      "explanation": "Both word orders are correct: the time can come before or after the subject.",
      "hints": [
        "他 = he; 昨天 = yesterday; 听音乐 = listen to music.",
        "Use 没 before 听; the time can precede or follow the subject.",
        "他昨天没听音乐 / 昨天他没听音乐"
      ],
      "constructionId": "nonoccurrence",
      "tiles": [
        "音乐",
        "他",
        "昨天",
        "不",
        "听",
        "没"
      ],
      "acceptedOrders": [
        [
          "他",
          "昨天",
          "没",
          "听",
          "音乐"
        ],
        [
          "昨天",
          "他",
          "没",
          "听",
          "音乐"
        ]
      ]
    }
  },
  {
    "id": "t-listen",
    "priorVersion": "3",
    "item": {
      "id": "t-listen",
      "version": "4",
      "family": "t-listen",
      "bank": "practice",
      "targetId": "listen",
      "kind": "sentence",
      "modality": "written",
      "prompt": "What does this sentence mean?",
      "stimulus": "我早上没听音乐。",
      "options": [
        "I did not listen to music this morning.",
        "I listened to music this morning.",
        "I did not listen to music last night.",
        "I did not read a book this morning."
      ],
      "answer": 0,
      "explanation": "早上 can mean this morning when the time is understood; 没听 describes not listening.",
      "hints": [
        "早上 = morning (this morning in context); 听音乐 = listen to music.",
        "没 + 听 describes an action that did not occur here.",
        "I did not listen to music this morning."
      ],
      "constructionId": "nonoccurrence"
    }
  },
  {
    "id": "v2-drink-water",
    "priorVersion": "1",
    "item": {
      "id": "v2-drink-water",
      "version": "2",
      "family": "v2-drink-water",
      "bank": "practice",
      "kind": "sentence",
      "targetId": "v2:drink",
      "modality": "written",
      "prompt": "Someone hands you a glass and tells you to drink. What do they say?",
      "stimulus": "喝水。",
      "options": [
        "Drink water.",
        "Drink tea.",
        "Eat rice.",
        "Go home."
      ],
      "answer": 0,
      "explanation": "Drink water. The wording can be a directive; 喝点水吧 softens it into a suggestion.",
      "hints": [
        "喝 = drink; 水 = water",
        "An omitted subject can make a short instruction.",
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
    }
  },
  {
    "id": "v2-i-drink-water",
    "priorVersion": "1",
    "item": {
      "id": "v2-i-drink-water",
      "version": "2",
      "family": "v2-i-drink-water",
      "bank": "practice",
      "kind": "sentence",
      "targetId": "v2:water",
      "modality": "written",
      "prompt": "A friend describes what they usually drink. What does this mean?",
      "stimulus": "我喝水。",
      "options": [
        "I drink water.",
        "I drink tea.",
        "You drink water.",
        "I eat rice."
      ],
      "answer": 0,
      "explanation": "I drink water. In an ordering context, the same words can express a choice.",
      "hints": [
        "我 = I; 喝 = drink; 水 = water",
        "The context here is a habitual action.",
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
    }
  },
  {
    "id": "v2-you-drink-water",
    "priorVersion": "1",
    "item": {
      "id": "v2-you-drink-water",
      "version": "2",
      "family": "v2-you-drink-water",
      "bank": "practice",
      "kind": "sentence",
      "targetId": "v2:ma",
      "modality": "written",
      "prompt": "A friend asks about your usual drinking habits. What does this mean?",
      "stimulus": "你喝水吗？",
      "options": [
        "Do you drink water?",
        "Do I drink water?",
        "Do you drink tea?",
        "You don't drink water."
      ],
      "answer": 0,
      "explanation": "Do you drink water? In another context this can be an offer.",
      "hints": [
        "你 = you; 喝 = drink; 水 = water; 吗 = yes/no question particle",
        "吗 marks a yes/no question; the scene is about habits.",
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
    }
  },
  {
    "id": "v2-offer--beverage-water",
    "priorVersion": "1",
    "item": {
      "id": "v2-offer--beverage-water",
      "version": "2",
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
        "Can I have some water?",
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
    }
  },
  {
    "id": "v2-permission-drink--beverage-water",
    "priorVersion": "1",
    "item": {
      "id": "v2-permission-drink--beverage-water",
      "version": "2",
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
        "Can you drink water?",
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
    }
  },
  {
    "id": "v2-reason",
    "priorVersion": "1",
    "item": {
      "id": "v2-reason",
      "version": "2",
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
      "explanation": "They want water because they are really thirsty.",
      "hints": [
        "我 = I; 想 = want to; 喝 = drink; 水 = water; 因为 = because; 真 = really; 渴 = thirsty",
        "想 + verb expresses desire. 因为 introduces a reason. 真 emphasizes the state; 很 is a neutral alternative.",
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
    }
  },
  {
    "id": "v2-journey-reason-close",
    "priorVersion": "1",
    "item": {
      "id": "v2-journey-reason-close",
      "version": "2",
      "family": "v2-reason",
      "bank": "practice",
      "kind": "sentence",
      "targetId": "v2:because",
      "modality": "written",
      "prompt": "Your friend explains why they're declining water while you're making drinks. What should you offer?",
      "stimulus": "我今天不想喝水，因为我想喝茶。",
      "options": [
        "Tea",
        "Water",
        "Coffee",
        "No drink"
      ],
      "answer": 0,
      "explanation": "They decline water because they want tea. Offer tea.",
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
  },
  {
    "id": "life-reason-friend-help",
    "priorVersion": "1",
    "item": {
      "id": "life-reason-friend-help",
      "version": "2",
      "family": "life-reason-friend-help",
      "bank": "practice",
      "kind": "sentence",
      "targetId": "v2:i",
      "modality": "written",
      "prompt": "Your friend explains why they want water. What is the reason?",
      "stimulus": "我想喝水，因为我真渴。",
      "options": [
        "They're thirsty.",
        "They're tired.",
        "They dislike water.",
        "They want coffee."
      ],
      "answer": 0,
      "explanation": "They want water because they're really thirsty.",
      "hints": [
        "因为 introduces a reason; 渴 means thirsty.",
        "The clause after 因为 gives the reason. 真 emphasizes how thirsty they are.",
        "They want water because they're really thirsty."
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
          "reason"
        ],
        "group": "life-reason-friend-help",
        "scene": "You're preparing drinks for a friend",
        "intent": "explain-a-choice",
        "entryOrder": 19
      }
    }
  },
  {
    "id": "life-reason-friend-close",
    "priorVersion": "1",
    "item": {
      "id": "life-reason-friend-close",
      "version": "2",
      "family": "life-reason-friend-close",
      "bank": "practice",
      "kind": "sentence",
      "targetId": "v2:i",
      "modality": "written",
      "prompt": "Your friend explains why they don't want coffee. Which drink fits the message?",
      "stimulus": "我今天不想喝咖啡，因为我想喝水。",
      "options": [
        "Water",
        "Coffee",
        "Tea",
        "Nothing"
      ],
      "answer": 0,
      "explanation": "Offer water. 因为 introduces why they decline coffee: they want water.",
      "hints": [
        "不想喝咖啡 means don't want coffee; 水 means water.",
        "The clause after 因为 explains why they decline coffee.",
        "Offer water. They want water instead of coffee."
      ],
      "context": {
        "required": [
          "v2:i",
          "v2:today",
          "v2:not",
          "v2:want",
          "v2:drink",
          "v2:coffee",
          "v2:because",
          "v2:water"
        ],
        "characters": [
          "我",
          "今",
          "天",
          "不",
          "想",
          "喝",
          "咖",
          "啡",
          "因",
          "为",
          "水"
        ],
        "grammar": [
          "desire",
          "negation",
          "time",
          "reason"
        ],
        "group": "life-reason-friend-close",
        "scene": "You're preparing drinks for a friend",
        "intent": "explain-a-choice",
        "entryOrder": 20
      }
    }
  },
  {
    "id": "life-reason-cafe-close",
    "priorVersion": "1",
    "item": {
      "id": "life-reason-cafe-close",
      "version": "2",
      "family": "life-reason-cafe-close",
      "bank": "practice",
      "kind": "sentence",
      "targetId": "v2:i",
      "modality": "written",
      "prompt": "Your friend explains why they don't want tea. Which drink should you order?",
      "stimulus": "我今天不想喝茶，因为我想喝咖啡。",
      "options": [
        "Coffee",
        "Tea",
        "Water",
        "Nothing"
      ],
      "answer": 0,
      "explanation": "Order coffee. 因为 introduces why they decline tea: they want coffee.",
      "hints": [
        "茶 is tea; 咖啡 is coffee.",
        "Read the refusal before 因为 and the preference after it.",
        "Order coffee. They want coffee instead of tea."
      ],
      "context": {
        "required": [
          "v2:i",
          "v2:today",
          "v2:not",
          "v2:want",
          "v2:drink",
          "v2:tea",
          "v2:because",
          "v2:coffee"
        ],
        "characters": [
          "我",
          "今",
          "天",
          "不",
          "想",
          "喝",
          "茶",
          "因",
          "为",
          "咖",
          "啡"
        ],
        "grammar": [
          "desire",
          "negation",
          "time",
          "reason"
        ],
        "group": "life-reason-cafe-close",
        "scene": "You're meeting a friend at a café",
        "intent": "explain-a-choice",
        "entryOrder": 23
      }
    }
  }
];
export const corpusIntroductions:Readonly<Record<string,Intro>> = {
  "v2:drink": {
    "hanzi": "喝",
    "pinyin": "hē",
    "meaning": "drink",
    "example": "喝茶。",
    "translation": "Drink tea.",
    "usageNote": "喝茶 can be a directive or invitation in context; 请喝茶 and 喝茶吧 are polite alternatives."
  },
  "v2:ma": {
    "hanzi": "吗",
    "pinyin": "ma",
    "meaning": "yes/no question particle",
    "example": "你好吗？",
    "translation": "How are you?",
    "usageNote": "你好吗 asks about well-being. 你喝茶吗 can be an offer. 吗 makes yes/no questions."
  },
  "v2:because": {
    "hanzi": "因为",
    "pinyin": "yīnwèi",
    "meaning": "because",
    "example": "因为下雨。",
    "translation": "Because it's raining.",
    "usageNote": "因为下雨 can answer a why question. 了 is not required for this reason fragment."
  }
};
