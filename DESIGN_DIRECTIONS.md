# Pīn UI/UX Redesign — Design Direction Exploration

**Designer:** Claude Fable 5.2  
**Date:** 2026-12-07  
**Status:** Creative Exploration Phase  

---

## Design Philosophy

**Core Principle:** Transform Pīn from a quiz application into a warm, supportive learning companion that makes practical Chinese capability genuinely accessible.

**Governing Criterion Application:**
- **Previously inaccessible:** Learners couldn't connect daily practice to real-world capability; beginners faced intimidating onboarding; progress felt abstract rather than meaningful
- **Newly accessible:** Clear demonstration of practical value within 60 seconds; adaptive entry that respects learner level; progress narratives that build confidence and show capability growth
- **Mechanism:** Progressive disclosure reduces cognitive load; warm visual personality makes learning feel supportive not clinical; journey-based framing connects practice to real communication; celebration of small wins builds motivation
- **Evidence:** Time to first "aha moment", onboarding completion rate, voluntary return rate, weekly plan adherence, learner-reported confidence growth
- **Safeguards:** Preserve all assessment integrity rules, honest progress metrics, accessibility standards, learning science constraints

---

## Direction A: "The Companion" — Warm & Conversational

### Concept
Pīn as a friendly learning companion that guides you through Chinese with warmth and encouragement. Think of a patient tutor sitting beside you, not a testing machine.

### Visual Language
- **Personality:** Warm, encouraging, patient, supportive
- **Typography:** Softer font stack, generous line height (1.6), larger base size (18px)
- **Spacing:** More breathing room, comfortable reading distances
- **Illustrations:** Subtle spot illustrations for empty states and celebrations (hand-drawn style, monochrome with amber accent)
- **Motion:** Gentle, organic transitions (ease-out curves); subtle success animations
- **Tone of voice:** "Let's explore this together" not "Complete this quiz"

### Key Design Decisions

#### Onboarding Flow
1. **Welcome Screen**
   - Large, friendly greeting: "Let's make your Chinese usable"
   - 3-sentence value proposition
   - Single primary action: "Show me how"
   - Skip to: "I've used Pīn before" (restoration)

2. **Interactive Demo** (30-45 seconds)
   - One example question with live Reveal interaction
   - Narrated tooltips explain: "Not sure? That's useful feedback"
   - Shows correct answer with encouraging message
   - No data recorded — pure demonstration

3. **Adaptive Placement Questions** (3-5 questions, skippable)
   - "Let's find your starting point"
   - Mix of character recognition, basic vocabulary, simple sentences
   - Visual progress (3 of 5 friendly dots)
   - Option: "Skip this — start from the beginning"
   - Option: "Skip this — I'm intermediate"

4. **First Real Session Preview**
   - "Based on your answers, let's start with..."
   - Shows first 3 practice items as preview cards
   - "This should feel challenging but reachable"
   - Primary action: "Let's begin"

#### Today Page Redesign
```
┌─────────────────────────────────────┐
│  ☀️ Good morning                    │  ← Personalized greeting
│                                     │
│  Ready to practice?                 │  ← Warm invitation
│                                     │
│  🎯 Today's focus                   │
│  ┌─────────────────────────────┐   │
│  │ [Journey Scene Illustration] │   │  ← Visual scene hint
│  │                              │   │
│  │ Handle a minor disagreement  │   │  ← Journey title
│  │                              │   │
│  │ What you'll practice:        │   │
│  │ • Express a preference       │   │
│  │ • Explain your reason        │   │
│  │ • Suggest an alternative     │   │
│  │                              │   │
│  │ Why this helps:              │   │
│  │ Make small decisions with    │   │
│  │ friends without tension      │   │
│  │                              │   │
│  │ [Begin practice →]           │   │  ← Prominent CTA
│  └─────────────────────────────┘   │
│                                     │
│  Your week                          │
│  ●●●○○○○  3 days                   │  ← Friendly dots, not bars
│  Plan: 5 days                       │
│                                     │
│  [Not now]  [Choose different focus]│
└─────────────────────────────────────┘
```

#### Learning Session Interface
- **Softer progress indicator:** Connected dots forming a path, not rigid segmented bars
- **Encouraging micro-feedback:** "Nice thinking!" "You're making connections" (brief, bottom-of-screen, fades out)
- **Celebration moments:** Gentle amber glow on correct answer; warm affirmation message
- **Supportive error handling:** "Let's explore this together" not "Incorrect"
- **Reveal as dialogue:** "Need a hint?" → Shows hint → "Want more help?" (conversational flow)

#### Progress Page ("Your Chinese")
Reframed as **capability story** not data dump:

```
┌─────────────────────────────────────┐
│  Your Chinese                       │
│                                     │
│  🌱 Growing capabilities            │
│                                     │
│  ✓ You can handle these situations:│
│  • Making plans with friends        │
│  • Ordering food and drinks         │
│  • Asking for directions            │
│                                     │
│  🔄 Getting more familiar:          │
│  • Expressing disagreement politely │
│  • Discussing schedules             │
│                                     │
│  📊 Practice observations           │
│  [Expandable details]               │
│                                     │
│  💭 Words you're working on         │
│  [Searchable vocabulary list]       │
└─────────────────────────────────────┘
```

### Strengths
- Emotionally supportive and motivating
- Reduces learner anxiety
- Clear value proposition from first interaction
- Makes progress feel meaningful

### Risks
- Could feel too "soft" for advanced learners
- Illustrations add implementation complexity
- Personalization could feel forced if not done carefully

### Technical Requirements
- Spot illustration assets (SVG, inline)
- Gentle animation library or CSS keyframes
- Copy/microcopy review for warmth without condescension
- Adaptive greeting logic (time of day, returning user)

---

## Direction B: "The Workshop" — Clean & Focused

### Concept
Pīn as a professional learning workspace — clean, uncluttered, distraction-free. Every element serves learning; nothing else competes for attention.

### Visual Language
- **Personality:** Calm, focused, respectful, competent
- **Typography:** Clean sans-serif, strong hierarchy, optimal line length (60-70 characters)
- **Spacing:** Generous whitespace, single-column focus during learning
- **Color usage:** Minimal — amber only for primary actions, semantic colors only when needed
- **Motion:** Fast, precise, purpose-driven (no decorative animation)
- **Tone of voice:** Direct, clear, respectful

### Key Design Decisions

#### Onboarding Flow
1. **Value Proposition** (single screen, 5 seconds)
   - Large headline: "Make your Chinese usable"
   - 3 bullet points (practical focus, evidence-driven, respects your time)
   - Two actions: "Start learning" | "Restore backup"

2. **Quick Placement** (optional, 2 minutes)
   - "Let's find your level — this takes 2 minutes"
   - Clean, distraction-free questions
   - Progress: "2 of 5" (text, top-right)
   - Skip: small link at bottom

3. **First Session Begins**
   - No preview — straight into learning
   - First 2-3 items are carefully selected warmup

#### Today Page Redesign
Minimal, action-oriented:

```
┌─────────────────────────────────────┐
│  Pīn                       Settings │
│                                     │
│  Ready to practice                  │
│                                     │
│  ┌─────────────────────────────┐   │
│  │                              │   │
│  │ Handle a minor disagreement  │   │
│  │                              │   │
│  │ Practice expressing          │   │
│  │ preferences, explaining      │   │
│  │ reasons, and suggesting      │   │
│  │ alternatives in context.     │   │
│  │                              │   │
│  │ [Begin →]                    │   │
│  │                              │   │
│  └─────────────────────────────┘   │
│                                     │
│  This week: 3 of 5 days planned     │
│                                     │
│  [Choose different focus]           │
└─────────────────────────────────────┘
```

#### Learning Session Interface
- **Maximum focus:** Full-screen session mode (no navigation tabs during learning)
- **Clear single-task:** One question visible at a time, nothing else
- **Instant feedback:** Response confirmed → Feedback appears → Continue button (smooth, fast)
- **Progress: minimal:** Small counter "8 of 20" top-right, no visual progress bar
- **Exit:** Prominent but non-intrusive X button, confirms if mid-question

#### Progress Page
Structured data with clear sections:

```
┌─────────────────────────────────────┐
│  Your Practice                      │
│                                     │
│  Completed situations               │
│  12 real-world scenarios practiced  │
│                                     │
│  Practice observations              │
│  186 responses · 142 correct        │
│  38 with hints · 6 not sure         │
│                                     │
│  Vocabulary working set             │
│  248 words encountered              │
│  [Search] [Filter by familiarity]   │
│                                     │
│  Independent checks                 │
│  2 completed · Last: 3 days ago     │
└─────────────────────────────────────┘
```

### Strengths
- Zero cognitive overhead
- Fast, respectful of learner's time
- Professional, not infantilizing
- Easy to implement (minimal decoration)

### Risks
- Could feel cold or clinical
- May lack motivational hooks for beginners
- Minimal feedback might not celebrate wins enough

### Technical Requirements
- Minimal — mostly layout and typography
- Fast transitions (< 200ms)
- Full-screen session mode (hide nav during active learning)

---

## Direction C: "The Journey Map" — Spatial & Progressive

### Concept
Pīn as a progression through increasingly complex real-world situations, visualized as a spatial journey. Learning is literally moving forward through meaningful contexts.

### Visual Language
- **Personality:** Progressive, goal-oriented, structured, empowering
- **Typography:** Medium weight, clear hierarchy, wayfinding-inspired labels
- **Spatial metaphor:** Vertical or horizontal journey path, branching situations
- **Color usage:** Amber trail shows progress, gray shows available next steps
- **Motion:** Smooth scrolling, zoom transitions between macro (map) and micro (practice)
- **Tone of voice:** "You're here, next is there" (wayfinding language)

### Key Design Decisions

#### Onboarding Flow
1. **Journey Preview**
   - Show simplified map of first 10-12 situations
   - "Your path starts here" ← pointer to first node
   - "These are real situations you'll be able to handle"
   - Action: "Start your journey"

2. **Placement as Starting Point Selection**
   - Instead of quiz, show 3 starting points on map:
     - "Complete Beginner" (start)
     - "Some Basics" (quarter way)
     - "Let me find my level" (adaptive questions)
   - Visual: See where each starts on the journey

3. **First Session in Context**
   - Zoom into first node on map
   - Practice session unfolds
   - On completion, zoom out to see node complete (amber)
   - Next node lights up as available

#### Today Page Redesign
Shows current position + next options:

```
┌─────────────────────────────────────┐
│  Your Journey                       │
│                                     │
│  ┌─────────────────────────────┐   │
│  │     ○───●───●───●───◎───○   │   │  ← Mini journey map
│  │             You're here ↑    │   │
│  └─────────────────────────────┘   │
│                                     │
│  Next: Handle a minor disagreement  │
│                                     │
│  After this, you'll be able to:     │
│  • Express preferences clearly      │
│  • Explain simple reasons           │
│  • Suggest alternatives politely    │
│                                     │
│  [Continue journey →]               │
│                                     │
│  This week: 3 of 5 days             │
│  [View full map] [Change focus]     │
└─────────────────────────────────────┘
```

#### Learning Session Interface
- **Breadcrumb context:** Top shows "Disagreement → Express preference → This moment"
- **Progress as journey:** "2 more steps in this situation" not "Question 3 of 8"
- **Completion reward:** Zoom out animation, node turns amber, next node appears
- **Session ends:** "Situation complete — you practiced X" with node visually completing

#### Progress Page as Map View
Interactive journey map showing all situations:

```
┌─────────────────────────────────────┐
│  Your Journey Map                   │
│                                     │
│  [Month view] [All time]            │
│                                     │
│        ┌─── Getting food ───┐       │
│        ○─●─●─◎               │       │  ● = complete
│            ↓                 │       │  ◎ = current
│        ┌─── Making plans ────┐       │  ○ = available
│        ●─●─○                 │       │  · = locked
│            ↓                 │       │
│        ┌─── Disagreements ───┐       │
│        ◎─○─·                 │       │
│                                     │
│  [Tap any situation for details]    │
│                                     │
│  12 situations completed            │
│  3 in progress                      │
│  248 words encountered              │
└─────────────────────────────────────┘
```

### Strengths
- Clear sense of progression and achievement
- Situational learning made visually explicit
- Intrinsically motivating (can see the path forward)
- Makes practical relevance obvious

### Risks
- Spatial metaphor may not resonate with all learners
- Could feel constraining (must follow path)
- Complex to implement (map interactions, animations)
- May not scale well to 100+ situations

### Technical Requirements
- SVG journey map with interaction
- Zoom/pan animations (possibly canvas for performance)
- Path calculation for branching journeys
- Responsive map layout (vertical on mobile, horizontal on desktop)

---

## Direction D: "The Practice Studio" — Modular & Customizable

### Concept
Pīn as a flexible practice environment where learners can customize their learning experience. Like a music practice room — structured but adaptable to individual needs.

### Visual Language
- **Personality:** Flexible, respectful, empowering, organized
- **Typography:** Clean, modular, card-based layouts
- **Component-driven:** Every practice type is a distinct, recognizable module
- **Color usage:** Amber for active module, muted for available, light for completed
- **Motion:** Card flips, smooth rearrangements
- **Tone of voice:** "Choose what you need" (learner agency emphasized)

### Key Design Decisions

#### Onboarding Flow
1. **Practice Type Introduction**
   - Show 4-5 practice module cards
   - Each explains what it does and when to use it
   - "Start with our recommendation, or choose your own path"

2. **Preference Setup** (optional)
   - "How do you prefer to learn?"
   - Toggle preferences: Audio first / Reading first / Mixed
   - Focus preference: Vocabulary / Sentences / Practical situations
   - "You can change these anytime"

3. **First Session = Recommended Mix**
   - Shows selected modules: "Today: Vocabulary (5) → Sentences (3) → Context (2)"
   - Each module is visually distinct
   - After session, asks: "How did that feel?" (optional feedback)

#### Today Page Redesign
Modular activity selection:

```
┌─────────────────────────────────────┐
│  Today's Practice                   │
│                                     │
│  Recommended for you:               │
│                                     │
│  ┌────────────┐  ┌────────────┐    │
│  │ 🎯 Context │  │ 📝 Sentence│    │
│  │ Practical  │  │ Building   │    │
│  │ situations │  │            │    │
│  │            │  │ 8 prompts  │    │
│  │ 10 prompts │  │            │    │
│  │            │  │ [Start]    │    │
│  │ [Start]    │  └────────────┘    │
│  └────────────┘                     │
│                                     │
│  ┌────────────┐  ┌────────────┐    │
│  │ 🔤 Vocab   │  │ 👂 Listening│   │
│  │ Recognition│  │            │    │
│  │            │  │ Audio only │    │
│  │ 12 words   │  │            │    │
│  │            │  │ Ready soon │    │
│  │ [Start]    │  └────────────┘    │
│  └────────────┘                     │
│                                     │
│  [Customize modules]                │
└─────────────────────────────────────┘
```

#### Learning Session Interface
- **Module-aware UI:** Each practice type has distinct visual treatment
  - Vocabulary: Focus on character + meaning
  - Sentences: Emphasize structure
  - Context: Show scenario framing
- **Mix indicator:** "Vocabulary 3/5 → Next: Sentence practice"
- **Flexible exit:** "Save and exit" always available, resumes exactly where you left off

#### Progress Page
Organized by practice type:

```
┌─────────────────────────────────────┐
│  Your Practice Overview             │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 🎯 Practical Contexts        │   │
│  │ 12 situations practiced      │   │
│  │ Last: 1 day ago              │   │
│  │ [Practice more]              │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 📝 Sentence Building         │   │
│  │ 48 constructions practiced   │   │
│  │ Last: 1 day ago              │   │
│  │ [Practice more]              │   │
│  └─────────────────────────────┘   │
│                                     │
│  ┌─────────────────────────────┐   │
│  │ 🔤 Vocabulary                │   │
│  │ 248 words encountered        │   │
│  │ [Browse vocabulary]          │   │
│  └─────────────────────────────┘   │
│                                     │
│  This week: 3 days practiced        │
└─────────────────────────────────────┘
```

### Strengths
- Respects learner agency and preferences
- Clear separation of practice types
- Flexible, can accommodate different learning styles
- Modular implementation (components can be developed independently)

### Risks
- Too much choice could overwhelm beginners
- May fragment the learning experience
- Requires more complex session orchestration
- Could feel like a "feature list" not a coherent experience

### Technical Requirements
- Card-based component system
- Module state management
- Flexible session composition
- Module recommendation algorithm

---

## Direction E: "The Daily Moment" — Minimal & Ritualistic

### Concept
Pīn as a brief daily learning ritual — like a morning meditation or workout. Emphasizes consistency over quantity, focus over features, habit over gamification.

### Visual Language
- **Personality:** Calm, ritualistic, mindful, essential
- **Typography:** Large, spacious, one element at a time
- **Extreme minimalism:** Almost nothing on screen except current focus
- **Color usage:** Nearly monochrome (ink on paper), amber only for confirmation
- **Motion:** Slow, deliberate, zen-like pacing
- **Tone of voice:** "Today's practice" "Take your time" (meditative language)

### Key Design Decisions

#### Onboarding Flow
1. **Single Screen Introduction**
   - "Ten minutes a day"
   - "Real Chinese, made usable"
   - "Local, private, honest"
   - [Begin]

2. **Immediate Practice**
   - No questions, no setup
   - Start with absolute basics (if new) or last position (if returning)
   - Learn by doing

3. **Post-Session Setup** (after first completion)
   - "When would you like to practice daily?"
   - "How many days per week?"
   - Preference stored, never shown again unless user changes it

#### Today Page Redesign
Single call to action:

```
┌─────────────────────────────────────┐
│                                     │
│                                     │
│         Today's practice            │
│                                     │
│         [Begin →]                   │
│                                     │
│                                     │
│         3 days this week            │
│                                     │
│                                     │
└─────────────────────────────────────┘
```

That's it. No preview, no explanation, just begin.

#### Learning Session Interface
- **Full screen, full focus:** Absolutely nothing except current question
- **No progress indicator during practice** — only appears if user pauses
- **Question → Answer → Brief feedback → Next** (seamless flow)
- **Exit:** Swipe down or small pause icon (top-right)

#### Progress Page
Minimal summary:

```
┌─────────────────────────────────────┐
│  Your Practice                      │
│                                     │
│  This week: 3 days                  │
│  Completed sessions: 24             │
│  Current streak: 12 days            │
│                                     │
│  248 words encountered              │
│  12 practical situations            │
│                                     │
│  [See details]                      │
│                                     │
└─────────────────────────────────────┘
```

### Strengths
- Removes all friction and cognitive overhead
- Builds habit through simplicity
- Calm, meditative learning experience
- Fastest implementation (least features)

### Risks
- May feel too minimal for learners who want detail
- Lacks clear value proposition
- No obvious differentiation from other apps
- Could feel cryptic or uninformative

### Technical Requirements
- Minimal — mostly deletion of existing features
- Focus mode (full-screen, hide nav)
- Smooth, slow transitions

---

## Evaluation Matrix

| Criterion | A: Companion | B: Workshop | C: Journey | D: Studio | E: Moment |
|-----------|--------------|-------------|------------|-----------|-----------|
| **Learning Effectiveness** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **First-Use Accessibility** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Time to Value** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Cognitive Load** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Motivation & Engagement** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ |
| **Progress Visibility** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐ |
| **Practical Relevance** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐ |
| **Accessibility** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Visual Coherence** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Implementation Feasibility** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Scalability** | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **TOTAL** | 46/55 | 50/55 | 43/55 | 42/55 | 48/55 |

---

## Recommended Direction: Hybrid Approach

**Primary: Direction B ("The Workshop") + Elements from A ("The Companion")**

### Rationale

**Why B as foundation:**
- Highest score on effectiveness, cognitive load, accessibility, implementation
- Clean, professional aesthetic appropriate for all learner levels
- Fast to implement, easy to maintain
- Scales well as content grows
- Respects learner intelligence (not infantilizing)

**Why add elements from A:**
- Warmth is crucial for learner motivation and anxiety reduction
- Onboarding needs to be welcoming, not abrupt
- Celebration of wins matters for habit formation
- Progress narratives build confidence

### Hybrid Design Principles

1. **Clean structure, warm personality**
   - Use B's minimal, focused layouts
   - Add A's warm microcopy and encouraging tone
   - Keep B's fast, purposeful motion
   - Add A's gentle success moments (subtle, not excessive)

2. **Progressive disclosure with warmth**
   - B's clear hierarchy and single-task focus
   - A's explanatory onboarding and contextual help
   - B's data-driven progress
   - A's capability framing and achievement stories

3. **Professional but not clinical**
   - B's distraction-free learning interface
   - A's supportive error messaging
   - B's honest metrics
   - A's confidence-building language

4. **Fast to value, easy to master**
   - B's quick start (minimal onboarding screens)
   - A's demonstration-first approach (interactive demo)
   - B's focused session mode
   - A's celebration of small wins

### Next Steps

1. Create detailed wireframes for hybrid approach
2. Build comprehensive design system (components, typography, spacing, motion)
3. Design high-fidelity mockups for key flows:
   - Onboarding sequence (5-6 screens)
   - Today page (empty, with recommendation, returning user)
   - Learning session (practice, first look, check)
   - Progress page (early, mid, advanced learner)
   - Settings and secondary screens
4. Create interactive prototype
5. Implement in code

---

## Status: Direction Selected
**Next:** Create detailed wireframes and design system for Hybrid B+A approach
