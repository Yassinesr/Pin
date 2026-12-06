// Original draft scenarios. Governing criterion: Does this make something the learner previously couldn't understand or use become genuinely accessible?
import type {Item} from './content.js';
export const experienceItems:readonly Item[]=[
  {
    "id": "life-water-home-open",
    "version": "1",
    "family": "life-water-home-open",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:water",
    "modality": "written",
    "prompt": "Your friend holds out a glass. What are they asking?",
    "stimulus": "喝水吗？",
    "options": [
      "Would you like some water?",
      "Would you like tea?",
      "Are you hungry?",
      "Do you like coffee?"
    ],
    "answer": 0,
    "explanation": "Would you like some water?",
    "hints": [
      "水 is water. 喝 means drink.",
      "吗 turns the offer into a question.",
      "Would you like some water?"
    ],
    "context": {
      "required": [
        "v2:water",
        "v2:drink",
        "v2:ma"
      ],
      "characters": [
        "喝",
        "水",
        "吗"
      ],
      "grammar": [
        "yes-no"
      ],
      "group": "life-water-home-open",
      "scene": "A friend offers you water",
      "intent": "get-a-drink",
      "entryOrder": 0
    }
  },
  {
    "id": "life-water-home-help",
    "version": "1",
    "family": "life-water-home-help",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:water",
    "modality": "written",
    "prompt": "Your friend points to the glass. What is in it?",
    "stimulus": "水",
    "options": [
      "Water",
      "Tea",
      "Coffee",
      "Food"
    ],
    "answer": 0,
    "explanation": "Water.",
    "hints": [
      "水 (shuǐ) means water.",
      "You can use this word to name what you want.",
      "Water."
    ],
    "context": {
      "required": [
        "v2:water"
      ],
      "characters": [
        "水"
      ],
      "grammar": [],
      "group": "life-water-home-help",
      "scene": "A friend offers you water",
      "intent": "get-a-drink",
      "entryOrder": 1
    }
  },
  {
    "id": "life-water-home-close",
    "version": "1",
    "family": "life-water-home-close",
    "bank": "practice",
    "kind": "construction",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "Build your reply.",
    "stimulus": "You want some water. Reply to your friend.",
    "options": [],
    "answer": 0,
    "explanation": "我想喝水。 — I'd like some water.",
    "hints": [
      "我想喝 means I'd like to drink. 水 is water.",
      "Choose 水 rather than 茶.",
      "我想喝水。 — I'd like some water."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:want",
        "v2:drink",
        "v2:water",
        "v2:tea"
      ],
      "characters": [
        "水",
        "想",
        "茶",
        "我",
        "喝"
      ],
      "grammar": [
        "desire"
      ],
      "group": "life-water-home-close",
      "scene": "A friend offers you water",
      "intent": "get-a-drink",
      "entryOrder": 2
    },
    "tiles": [
      "水",
      "想",
      "茶",
      "我",
      "喝"
    ],
    "acceptedOrders": [
      [
        "我",
        "想",
        "喝",
        "水"
      ]
    ],
    "constructionId": "desire"
  },
  {
    "id": "life-water-cafe-open",
    "version": "1",
    "family": "life-water-cafe-open",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:you",
    "modality": "written",
    "prompt": "The server asks this. Which drink is offered?",
    "stimulus": "你想喝水吗？",
    "options": [
      "Water",
      "Tea",
      "Coffee",
      "Rice"
    ],
    "answer": 0,
    "explanation": "Would you like water?",
    "hints": [
      "水 is water.",
      "你想喝…吗？ asks whether you want a particular drink.",
      "Would you like water?"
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
      "group": "life-water-cafe-open",
      "scene": "A server offers you a drink",
      "intent": "get-a-drink",
      "entryOrder": 3
    }
  },
  {
    "id": "life-water-cafe-help",
    "version": "1",
    "family": "life-water-cafe-help",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "Another customer orders. What did they request?",
    "stimulus": "我想喝茶。",
    "options": [
      "Tea",
      "Water",
      "Coffee",
      "Food"
    ],
    "answer": 0,
    "explanation": "I'd like tea.",
    "hints": [
      "茶 means tea, not 水.",
      "The last word names the drink.",
      "I'd like tea."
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
      "group": "life-water-cafe-help",
      "scene": "A server offers you a drink",
      "intent": "get-a-drink",
      "entryOrder": 4
    }
  },
  {
    "id": "life-water-cafe-close",
    "version": "1",
    "family": "life-water-cafe-close",
    "bank": "practice",
    "kind": "construction",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "Build your reply.",
    "stimulus": "You want water rather than tea. Reply to the server.",
    "options": [],
    "answer": 0,
    "explanation": "我想喝水。 — I'd like some water.",
    "hints": [
      "我想喝 means I'd like to drink.",
      "水 means water.",
      "我想喝水。 — I'd like some water."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:want",
        "v2:drink",
        "v2:water",
        "v2:tea"
      ],
      "characters": [
        "水",
        "想",
        "茶",
        "我",
        "喝"
      ],
      "grammar": [
        "desire"
      ],
      "group": "life-water-cafe-close",
      "scene": "A server offers you a drink",
      "intent": "get-a-drink",
      "entryOrder": 5
    },
    "tiles": [
      "水",
      "想",
      "茶",
      "我",
      "喝"
    ],
    "acceptedOrders": [
      [
        "我",
        "想",
        "喝",
        "水"
      ]
    ],
    "constructionId": "desire"
  },
  {
    "id": "life-social-door-open",
    "version": "1",
    "family": "life-social-door-open",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:hello",
    "modality": "written",
    "prompt": "Someone arrives as you hold the door. What did they say?",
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
      "你好 (nǐ hǎo) is a greeting.",
      "It opens a friendly encounter.",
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
      "group": "life-social-door-open",
      "scene": "You hold a door open",
      "intent": "friendly-encounter",
      "entryOrder": 6
    }
  },
  {
    "id": "life-social-door-help",
    "version": "1",
    "family": "life-social-door-help",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:thanks",
    "modality": "written",
    "prompt": "They walk through and say this. What are they doing?",
    "stimulus": "谢谢！",
    "options": [
      "Thanking you",
      "Greeting you",
      "Apologizing",
      "Refusing help"
    ],
    "answer": 0,
    "explanation": "Thank you!",
    "hints": [
      "谢谢 (xièxie) means thank you.",
      "They acknowledge your help.",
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
      "group": "life-social-door-help",
      "scene": "You hold a door open",
      "intent": "friendly-encounter",
      "entryOrder": 7
    }
  },
  {
    "id": "life-social-door-close",
    "version": "1",
    "family": "life-social-door-close",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:okay",
    "modality": "written",
    "prompt": "You offer further help. How did they respond?",
    "stimulus": "好，谢谢！",
    "options": [
      "They accepted and thanked you.",
      "They refused.",
      "They apologized.",
      "They asked for water."
    ],
    "answer": 0,
    "explanation": "Okay, thank you!",
    "hints": [
      "好 means okay; 谢谢 means thank you.",
      "Together they accept and thank you.",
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
      "group": "life-social-door-close",
      "scene": "You hold a door open",
      "intent": "friendly-encounter",
      "entryOrder": 8
    }
  },
  {
    "id": "life-social-shop-open",
    "version": "1",
    "family": "life-social-shop-open",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:hello",
    "modality": "written",
    "prompt": "The shopkeeper greets you. What did they say?",
    "stimulus": "你好！",
    "options": [
      "Hello!",
      "Sorry!",
      "Goodbye!",
      "Thank you!"
    ],
    "answer": 0,
    "explanation": "Hello!",
    "hints": [
      "你好 means hello.",
      "It begins an interaction.",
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
      "group": "life-social-shop-open",
      "scene": "A shopkeeper helps you",
      "intent": "friendly-encounter",
      "entryOrder": 9
    }
  },
  {
    "id": "life-social-shop-help",
    "version": "1",
    "family": "life-social-shop-help",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:thanks",
    "modality": "written",
    "prompt": "Another customer receives help and says this. What are they doing?",
    "stimulus": "谢谢！",
    "options": [
      "Thanking the shopkeeper",
      "Apologizing",
      "Greeting the shopkeeper",
      "Refusing help"
    ],
    "answer": 0,
    "explanation": "Thank you!",
    "hints": [
      "谢谢 expresses thanks.",
      "Use it when someone helps you.",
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
      "group": "life-social-shop-help",
      "scene": "A shopkeeper helps you",
      "intent": "friendly-encounter",
      "entryOrder": 10
    }
  },
  {
    "id": "life-social-shop-close",
    "version": "1",
    "family": "life-social-shop-close",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:thanks",
    "modality": "written",
    "prompt": "Choose a natural way to thank them.",
    "stimulus": "The shopkeeper has helped you.",
    "options": [
      "谢谢！",
      "你好！",
      "对不起。",
      "喝水。"
    ],
    "answer": 0,
    "explanation": "谢谢！ — Thank you!",
    "hints": [
      "谢谢 means thank you.",
      "A greeting or apology does not express thanks here.",
      "谢谢！ — Thank you!"
    ],
    "context": {
      "required": [
        "v2:thanks",
        "v2:hello",
        "v2:sorry",
        "v2:drink",
        "v2:water"
      ],
      "characters": [
        "谢",
        "你",
        "好",
        "对",
        "不",
        "起",
        "喝",
        "水"
      ],
      "grammar": [],
      "group": "life-social-shop-close",
      "scene": "A shopkeeper helps you",
      "intent": "friendly-encounter",
      "entryOrder": 11
    }
  },
  {
    "id": "life-choice-cafe-open",
    "version": "1",
    "family": "life-choice-cafe-open",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:you",
    "modality": "written",
    "prompt": "Which drink does the server offer?",
    "stimulus": "你想喝茶吗？",
    "options": [
      "Tea",
      "Coffee",
      "Water",
      "No drink"
    ],
    "answer": 0,
    "explanation": "Would you like tea?",
    "hints": [
      "茶 is tea.",
      "The offer uses 你想喝…吗？",
      "Would you like tea?"
    ],
    "context": {
      "required": [
        "v2:you",
        "v2:want",
        "v2:drink",
        "v2:tea",
        "v2:ma"
      ],
      "characters": [
        "你",
        "想",
        "喝",
        "茶",
        "吗"
      ],
      "grammar": [
        "desire",
        "yes-no"
      ],
      "group": "life-choice-cafe-open",
      "scene": "A café offers you tea",
      "intent": "choose-a-drink",
      "entryOrder": 12
    }
  },
  {
    "id": "life-choice-cafe-help",
    "version": "1",
    "family": "life-choice-cafe-help",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "Another customer orders. What are they requesting?",
    "stimulus": "我想喝咖啡。",
    "options": [
      "Coffee",
      "Tea",
      "Water",
      "Nothing"
    ],
    "answer": 0,
    "explanation": "I'd like coffee.",
    "hints": [
      "咖啡 means coffee.",
      "我想喝 + a drink names what you want.",
      "I'd like coffee."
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
      "group": "life-choice-cafe-help",
      "scene": "A café offers you tea",
      "intent": "choose-a-drink",
      "entryOrder": 13
    }
  },
  {
    "id": "life-choice-cafe-close",
    "version": "1",
    "family": "life-choice-cafe-close",
    "bank": "practice",
    "kind": "construction",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "Build your reply.",
    "stimulus": "You prefer coffee to tea. Make your request.",
    "options": [],
    "answer": 0,
    "explanation": "我想喝咖啡。 — I'd like coffee.",
    "hints": [
      "Use 我想喝 followed by your drink.",
      "咖啡 is coffee.",
      "我想喝咖啡。 — I'd like coffee."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:want",
        "v2:drink",
        "v2:coffee",
        "v2:tea"
      ],
      "characters": [
        "咖",
        "啡",
        "想",
        "茶",
        "我",
        "喝"
      ],
      "grammar": [
        "desire"
      ],
      "group": "life-choice-cafe-close",
      "scene": "A café offers you tea",
      "intent": "choose-a-drink",
      "entryOrder": 14
    },
    "tiles": [
      "咖啡",
      "想",
      "茶",
      "我",
      "喝"
    ],
    "acceptedOrders": [
      [
        "我",
        "想",
        "喝",
        "咖啡"
      ]
    ],
    "constructionId": "desire"
  },
  {
    "id": "life-choice-home-open",
    "version": "1",
    "family": "life-choice-home-open",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:you",
    "modality": "written",
    "prompt": "What is your friend offering?",
    "stimulus": "你想喝咖啡吗？",
    "options": [
      "Coffee",
      "Tea",
      "Water",
      "Nothing"
    ],
    "answer": 0,
    "explanation": "Would you like coffee?",
    "hints": [
      "咖啡 means coffee.",
      "吗 marks the offer as a question.",
      "Would you like coffee?"
    ],
    "context": {
      "required": [
        "v2:you",
        "v2:want",
        "v2:drink",
        "v2:coffee",
        "v2:ma"
      ],
      "characters": [
        "你",
        "想",
        "喝",
        "咖",
        "啡",
        "吗"
      ],
      "grammar": [
        "desire",
        "yes-no"
      ],
      "group": "life-choice-home-open",
      "scene": "A friend offers coffee",
      "intent": "choose-a-drink",
      "entryOrder": 15
    }
  },
  {
    "id": "life-choice-home-help",
    "version": "1",
    "family": "life-choice-home-help",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "What drink does this reply request?",
    "stimulus": "我想喝茶。",
    "options": [
      "Tea",
      "Water",
      "Coffee",
      "No drink"
    ],
    "answer": 0,
    "explanation": "I'd like tea.",
    "hints": [
      "茶 is tea.",
      "我想喝 introduces the drink you want.",
      "I'd like tea."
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
      "group": "life-choice-home-help",
      "scene": "A friend offers coffee",
      "intent": "choose-a-drink",
      "entryOrder": 16
    }
  },
  {
    "id": "life-choice-home-close",
    "version": "1",
    "family": "life-choice-home-close",
    "bank": "practice",
    "kind": "construction",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "Build your reply.",
    "stimulus": "You want tea instead. Make your request.",
    "options": [],
    "answer": 0,
    "explanation": "我想喝茶。 — I'd like tea.",
    "hints": [
      "我想喝 means I'd like to drink.",
      "Choose 茶 for tea.",
      "我想喝茶。 — I'd like tea."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:want",
        "v2:drink",
        "v2:tea",
        "v2:coffee"
      ],
      "characters": [
        "茶",
        "想",
        "咖",
        "啡",
        "我",
        "喝"
      ],
      "grammar": [
        "desire"
      ],
      "group": "life-choice-home-close",
      "scene": "A friend offers coffee",
      "intent": "choose-a-drink",
      "entryOrder": 17
    },
    "tiles": [
      "茶",
      "想",
      "咖啡",
      "我",
      "喝"
    ],
    "acceptedOrders": [
      [
        "我",
        "想",
        "喝",
        "茶"
      ]
    ],
    "constructionId": "desire"
  },
  {
    "id": "life-reason-friend-open",
    "version": "1",
    "family": "life-reason-friend-open",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "Your friend texts you. What should you know?",
    "stimulus": "我今天不想喝咖啡。",
    "options": [
      "They don't want coffee today.",
      "They want coffee today.",
      "They don't want tea today.",
      "They want coffee tomorrow."
    ],
    "answer": 0,
    "explanation": "I don't want coffee today.",
    "hints": [
      "今天 means today; 不想 means don't want.",
      "不 changes the meaning of 想.",
      "I don't want coffee today."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:today",
        "v2:not",
        "v2:want",
        "v2:drink",
        "v2:coffee"
      ],
      "characters": [
        "我",
        "今",
        "天",
        "不",
        "想",
        "喝",
        "咖",
        "啡"
      ],
      "grammar": [
        "desire",
        "negation",
        "time"
      ],
      "group": "life-reason-friend-open",
      "scene": "You're preparing drinks for a friend",
      "intent": "explain-a-choice",
      "entryOrder": 18
    }
  },
  {
    "id": "life-reason-friend-help",
    "version": "1",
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
      "The clause after 因为 explains why.",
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
  },
  {
    "id": "life-reason-friend-close",
    "version": "1",
    "family": "life-reason-friend-close",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "You are about to bring a drink. Which one fits their message?",
    "stimulus": "我今天不想喝咖啡，因为我想喝水。",
    "options": [
      "Water",
      "Coffee",
      "Tea",
      "Nothing"
    ],
    "answer": 0,
    "explanation": "Offer water. They want water instead of coffee.",
    "hints": [
      "不想喝咖啡 means don't want coffee; 水 means water.",
      "The second part explains what they want instead.",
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
  },
  {
    "id": "life-reason-cafe-open",
    "version": "1",
    "family": "life-reason-cafe-open",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "Your friend messages before you order. What did they say?",
    "stimulus": "我今天不想喝茶。",
    "options": [
      "They don't want tea today.",
      "They want tea today.",
      "They don't want coffee today.",
      "They want tea tomorrow."
    ],
    "answer": 0,
    "explanation": "I don't want tea today.",
    "hints": [
      "今天 is today; 茶 is tea.",
      "不想 means don't want.",
      "I don't want tea today."
    ],
    "context": {
      "required": [
        "v2:i",
        "v2:today",
        "v2:not",
        "v2:want",
        "v2:drink",
        "v2:tea"
      ],
      "characters": [
        "我",
        "今",
        "天",
        "不",
        "想",
        "喝",
        "茶"
      ],
      "grammar": [
        "desire",
        "negation",
        "time"
      ],
      "group": "life-reason-cafe-open",
      "scene": "You're meeting a friend at a café",
      "intent": "explain-a-choice",
      "entryOrder": 21
    }
  },
  {
    "id": "life-reason-cafe-help",
    "version": "1",
    "family": "life-reason-cafe-help",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "They send another message. What should you order?",
    "stimulus": "我想喝咖啡。",
    "options": [
      "Coffee",
      "Tea",
      "Water",
      "Nothing"
    ],
    "answer": 0,
    "explanation": "I'd like coffee.",
    "hints": [
      "咖啡 means coffee.",
      "我想喝 tells you their choice.",
      "I'd like coffee."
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
      "group": "life-reason-cafe-help",
      "scene": "You're meeting a friend at a café",
      "intent": "explain-a-choice",
      "entryOrder": 22
    }
  },
  {
    "id": "life-reason-cafe-close",
    "version": "1",
    "family": "life-reason-cafe-close",
    "bank": "practice",
    "kind": "sentence",
    "targetId": "v2:i",
    "modality": "written",
    "prompt": "Which drink should you order?",
    "stimulus": "我今天不想喝茶，因为我想喝咖啡。",
    "options": [
      "Coffee",
      "Tea",
      "Water",
      "Nothing"
    ],
    "answer": 0,
    "explanation": "Order coffee. They want coffee instead of tea.",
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
];
