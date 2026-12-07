# Pīn Full UI/UX Redesign — Initial Analysis

**Designer:** Claude Fable 5.2  
**Date:** 2026-12-07  
**Authority:** Full creative authority over UI/UX within governing constraints  

---

## 1. Current Implementation Analysis

### Current Architecture
- **Framework:** Vanilla TypeScript + vanilla DOM manipulation
- **Styling:** Single minified CSS file (style.css) with custom properties
- **State Management:** LocalStore + session snapshots
- **Routing:** Client-side page switching ('today', 'explore', 'proof', 'settings')
- **Learning Engine:** Separate packages (learning-engine, local-storage)

### Current Color Palette (Ink & Amber)
**Light Theme:**
- Background: `#F8F7F3` (warm paper)
- Surface: `#fff` (white cards)
- Ink: `#222328` (dark gray text)
- Muted: `#62636B` (secondary text)
- Line: `#D8D7D2` (borders)
- Accent: `#FFC34B` (amber primary)
- Focus: `#996000` (amber dark)
- Good: `#236B45` / bg `#E7F3EA` (green)
- Bad: `#A33B42` / bg `#FBE9E8` (red)

**Dark Theme:**
- Background: `#191A20`
- Surface: `#24252C`
- Ink: `#F6F4EF`
- Accent: `#FFC34B` (amber preserved)
- Good: `#8ED5A8` / bg `#21382C`
- Bad: `#FF9CA3` / bg `#422A30`

### Current Information Architecture
```
┌─ Today (page='today')
│  ├─ Journey preview
│  ├─ Practice recommendation
│  ├─ Check-in invitation
│  ├─ Weekly stats
│  └─ Sample challenge (first-time)
│
├─ Explore (page='explore')
│  ├─ Focus selection (vocabulary, sentence, grammar, construction, listening)
│  ├─ Character reconstruction menu
│  └─ Independent checks
│
├─ My Chinese (page='proof')
│  ├─ Word evidence list (expandable details)
│  ├─ Constructions in context
│  ├─ Contrast hypotheses
│  ├─ Everyday contexts
│  └─ Character practice history
│
└─ Settings (page='settings')
   ├─ Appearance (theme toggle)
   ├─ Weekly practice plan
   └─ Local data (backup/restore/clear)
```

### Current Learning Flow
1. **Sample Challenge** (first-time only, unrecorded)
2. **Adaptive Session** (can include):
   - First Look (probe responses, no feedback until complete)
   - Word Introductions (new vocabulary)
   - Practice (with optional Reveal assistance)
   - Journey-based scenarios (practical-v2)
3. **Review Screen** (completion summary, answer review)
4. **Independent Check** (optional, periodic invitation)

### Current Interaction Patterns
- **Progressive Reveal:** Three-stage hints (Words → Structure → Meaning)
- **Explicit Confirmation:** Selected answer requires "Check answer" button press
- **Not Sure Option:** Always available, neutrally treated
- **Pause/Resume:** Exit button (×) in top-left, maintains state
- **Keyboard Support:** Focus rings, radio button navigation
- **Audio Playback:** Manual play button, skip option
- **Character Reconstruction:** Optional guided tracing + blank practice

---

## 2. Identified Strengths

### Strong Foundations
- ✅ Clear color system with excellent light/dark theme support
- ✅ Explicit confirmation prevents accidental submissions
- ✅ "Not sure" treated neutrally (no punishment)
- ✅ Progressive reveal respects learner autonomy
- ✅ Pause/resume preserves learning context
- ✅ Mobile-first responsive design
- ✅ Accessibility: focus indicators, ARIA labels, screen reader announcements
- ✅ Local-first architecture (privacy, offline capability)

### Sound Learning Principles
- ✅ Evidence-based spaced repetition (FSRS)
- ✅ Separate modalities (written vs. audio recognition)
- ✅ Transfer testing (changed contexts)
- ✅ Optional weekly plan (no coercive streaks)
- ✅ Honest progress (counts days, not fake percentages)

---

## 3. Critical UX Problems

### A. Onboarding & First-Use Experience

**Problem:** No true onboarding flow exists
- App opens directly to "Today" page
- No introduction to what Pīn is or how it works
- Sample challenge appears only after clicking "Start practice"
- Complete beginners see Chinese characters immediately on "Today" page title
- No adaptive placement to establish learner level
- No explanation of key concepts (Reveal, Not Sure, Weekly Plan)

**Learner Impact:**
- Complete beginners may be intimidated or confused
- Experienced learners forced through trivial material
- No "aha moment" demonstration before commitment
- Unclear value proposition

### B. Information Architecture & Navigation

**Problem:** Flat navigation doesn't support progressive disclosure
- Three tabs (Today, Explore, My Chinese) all equally prominent
- "Explore" is a catch-all for disparate features
- "My Chinese" shows raw evidence data, not meaningful progress narrative
- No clear primary path vs. secondary features
- Settings buried as a button, not in main nav

**Cognitive Load:**
- Too many choices presented simultaneously
- No guidance on what to do first
- Advanced features (like character reconstruction) mixed with core learning

### C. Today Page — Unclear Value

**Problem:** "Today" page is passive information display
- Shows recommendation but doesn't explain WHY this practice matters
- Weekly stats lack context (3 days this week — is that good?)
- Journey titles abstract ("Handle a minor disagreement")
- No motivating preview or learner-relevant framing
- Empty states not handled gracefully

**Engagement Impact:**
- No compelling reason to begin
- Doesn't connect practice to real-world capability
- Lacks personality and warmth

### D. Learning Session Experience

**Problem:** Clinical, test-like interface
- Looks like a quiz app, not a learning environment
- Progress dots feel like exam pressure
- Minimal visual hierarchy (everything same weight)
- No celebration or encouragement
- Feedback is text-only, emotionally flat
- Character size inconsistent (35px in some contexts, 23px in others)

**Motivation Impact:**
- Doesn't feel supportive or encouraging
- Success not celebrated
- Errors feel like failures, not learning opportunities

### E. Practical Journeys (Context-v2)

**Problem:** Scenario structure unclear
- Journey phases labeled but not visually distinguished
- "Encounter → Connect → Apply" progression not obvious
- Reveal button changes labels per phase but pattern unclear
- Final "closure" summary disconnected from journey arc

**Learning Impact:**
- Learners may not understand the pedagogical structure
- Practical relevance not obvious
- Transfer moment not highlighted

### F. Evidence & Progress Presentation

**Problem:** "My Chinese" is a data dump, not a story
- Raw counts (12 of 20 correct) without interpretation
- Expandable word list overwhelming
- No sense of achievement or capability growth
- Contrast hypotheses read like bug reports
- No clear path forward ("what should I practice next?")

**Motivation Impact:**
- Doesn't build confidence
- Hard to see progress
- Feels like surveillance, not support

### G. Mobile Experience Gaps

**Problem:** While mobile-first, some patterns don't optimize for thumb zones
- Exit button (×) top-left corner (hard to reach one-handed)
- Primary action sometimes requires scroll
- Tile builder wraps unpredictably
- Safe area insets applied but not consistently

### H. Empty & Error States

**Problem:** Minimal handling of edge cases
- "No eligible material" messages blunt
- Technical errors expose internal language
- Loading states minimal
- First-time empty states don't guide

---

## 4. Competitor Analysis Summary

*(Detailed research pending from background agent)*

### Known Patterns to Consider
- **Duolingo:** Gamified progression, clear level structure, celebration animations, persistent character mascot
- **HelloChinese:** Character stroke order, inline pinyin toggle, grammar explanations
- **Pleco:** Dictionary-first, reader tools, flashcard customization
- **LingQ:** Immersion-based, text import, vocabulary tracking

### Patterns to AVOID
- Manipulative streaks (daily pressure)
- Gem/XP economies (extrinsic motivation overload)
- Social comparison / leaderboards
- Modal interruptions for upsells
- Fake percentages for guessed answers

---

## 5. Governing Constraints (Non-Negotiable)

### Product Vision
- **Core criterion:** Make the Chinese you know USABLE
- **Not another language app** — this is a learning ENVIRONMENT
- **Evidence-driven** — no fabricated mastery

### Visual Identity
- Ink & Amber palette (must preserve)
- Light and dark themes
- Green = correct, Red = incorrect, Amber = primary action
- Mobile-first priority
- WCAG AA accessibility

### Learning Science
- Maximum 24 scored items per session
- Matched-probe separation of 4 prompts
- No premature assessment feedback
- Neutral treatment of uncertainty
- First-look eligibility rules
- FSRS scheduling integrity
- Modality-specific evidence
- No automatic pronunciation grading

### Behavioral Design
- No coercive engagement mechanics
- Optional weekly plan
- Honest progress (no fake percentages)
- Autonomous learner control (pause, skip, decline)
- Progressive reveal as signature interaction

### Technical
- Local-first architecture
- Existing learning engine contracts
- Content lineage versioning
- Assessment integrity rules

---

## 6. Design Hypothesis

**Core UX Problem:**  
Pīn currently presents as a *quiz application* rather than a *learning environment*. The interface prioritizes data collection over learner support, information display over motivation, and functional completeness over emotional engagement.

**Design Opportunity:**  
Transform Pīn into a **warm, supportive learning companion** that:
1. Demonstrates practical value within 60 seconds
2. Adapts to learner level without tedious setup
3. Celebrates small wins genuinely
4. Makes progress visible and meaningful
5. Guides learners toward capability growth
6. Reduces cognitive load through progressive disclosure
7. Feels encouraging, not clinical

**Success Metrics:**
- Time to first "aha moment" < 2 minutes
- Onboarding abandonment < 20%
- Voluntary return rate (next-day) > 60%
- Weekly plan completion (self-selected) > 70%
- Accessibility: 0 critical WCAG violations

---

## 7. Next Steps

1. **Complete UX Research** (background agent running)
   - Cognitive load studies
   - Competing product analysis
   - Habit formation research
   - Onboarding pattern library

2. **Design Exploration**
   - Sketch 3–5 substantially different creative directions
   - Evaluate against learning effectiveness, accessibility, implementation feasibility
   - Select strongest direction

3. **Information Architecture Redesign**
   - Restructure navigation for progressive disclosure
   - Define primary vs. secondary features
   - Map user journeys (beginner, intermediate, advanced, returning)

4. **Visual Design System**
   - Component library (buttons, cards, progress indicators, feedback states)
   - Typography scale
   - Spacing system
   - Motion principles (subtle, meaningful)
   - Illustration style (if applicable)

5. **High-Fidelity Mockups**
   - Complete flow: acquisition → onboarding → first lesson → aha moment → habit formation
   - Representative screens for all learner profiles
   - Empty states, error states, loading states
   - Light and dark themes
   - Mobile (320px, 390px, 430px) and desktop (800px+) breakpoints

6. **Interactive Prototype**
   - Clickable prototype demonstrating key interactions
   - Screen recordings of major journeys

7. **Implementation**
   - Refactor UI components
   - Build new onboarding flow
   - Redesign Today/Explore/Progress pages
   - Enhance learning session interface
   - Implement new visual system

8. **Validation**
   - Test with representative learner profiles
   - Run accessibility audit
   - Regression test learning engine integration
   - Document remaining manual validation requirements

---

## Status: Research Phase
Next: Awaiting background UX research completion, then begin design exploration.
