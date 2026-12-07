# Pīn UI/UX Redesign — Implementation Plan

**Designer:** Claude Fable 5.2  
**Date:** 2026-12-07  
**Status:** Ready for Implementation  

---

## Overview

This document outlines the implementation plan for Pīn's complete UI/UX redesign, transforming it from a clinical quiz application into a warm, supportive learning companion while preserving all learning science integrity and assessment constraints.

**Governing Criterion:**
- **Previously inaccessible:** Learners couldn't see practical value quickly; beginners faced intimidating entry; progress felt abstract; interface felt clinical rather than supportive
- **Newly accessible:** Clear demonstration of real-world capability within 60 seconds; adaptive onboarding respects all levels; progress framed as capability growth; warm personality reduces anxiety
- **Mechanism:** Progressive disclosure, capability framing, warm microcopy, celebration of wins, clean visual hierarchy
- **Evidence:** Time to first aha moment, onboarding completion rate, voluntary return rate, accessibility compliance
- **Safeguards:** All assessment integrity rules preserved, honest progress metrics, no fabricated mastery, accessibility standards maintained

---

## Phase 1: Foundation (Week 1)

### 1.1 Design System Implementation

**Files to create/modify:**
- `apps/web/styles/tokens.css` — CSS custom properties for new design system
- `apps/web/styles/components.css` — Reusable component styles
- `apps/web/styles/layout.css` — Layout patterns and responsive breakpoints
- `apps/web/styles/utilities.css` — Utility classes

**Key changes:**
- Implement new color tokens (warmer backgrounds, improved contrast)
- Update typography scale (responsive clamp values, improved line heights)
- Create new spacing system (consistent 4px base unit)
- Define motion/transition standards
- Update shadow/elevation system

**Validation:**
- Run color contrast validator (WCAG AA compliance)
- Test responsive typography at 320px, 390px, 430px viewports
- Verify dark theme token definitions
- Check reduced-motion compliance

### 1.2 Component Library

**New components to build:**
- Updated button variants (primary, secondary, tertiary)
- Card system (basic, interactive, focus states)
- Progress indicators (connected dots, not bars)
- Radio button redesign (larger touch targets, warmer styling)
- Feedback cards (success, error, neutral with icons)
- Chinese text display components

**Testing:**
- Keyboard navigation through all interactive elements
- Focus indicator visibility (3px outline, 2px offset)
- Touch target sizes (minimum 48×48px)
- Hover/active states in both themes

---

## Phase 2: Onboarding Experience (Week 2)

### 2.1 Welcome Flow

**New screens to implement:**

1. **Welcome Screen** (`apps/web/onboarding/welcome.ts`)
   - Large headline: "Make your Chinese usable"
   - 3-sentence value proposition
   - Primary CTA: "Show me how"
   - Secondary: "I've used Pīn before" (restoration flow)

2. **Interactive Demo** (`apps/web/onboarding/demo.ts`)
   - Single example question (unrecorded)
   - Live Reveal interaction demonstration
   - Tooltip annotations explaining features
   - Shows correct answer with encouraging feedback
   - Transitions to placement or first session

3. **Adaptive Placement** (`apps/web/onboarding/placement.ts`) - OPTIONAL
   - "Let's find your starting point — 2 minutes"
   - 3-5 carefully selected questions
   - Mix: character recognition, vocabulary, simple sentences
   - Friendly progress dots (not intimidating bar)
   - Skip options: "Start from beginning" / "I'm intermediate"
   - Uses existing placement logic, new UI wrapper

4. **First Session Preview** (`apps/web/onboarding/preview.ts`)
   - "Based on your answers, let's start with..."
   - Shows 3 situation cards as preview
   - "These should feel challenging but reachable"
   - CTA: "Let's begin"

**Integration points:**
- New learner state: `hasCompletedOnboarding: boolean`
- Onboarding progress tracking: `onboardingStep: number`
- Placement results storage (if completed)
- Smooth transition to first real session

**Validation:**
- Complete beginner can reach first practice in <90 seconds
- Intermediate learner can skip placement efficiently
- Returning user can restore without onboarding
- All keyboard navigable, screen reader accessible

### 2.2 Sample Challenge Redesign

**Current:** Appears after clicking "Start practice" (awkward)
**New:** Integrated into interactive demo (onboarding step 2)

**Changes:**
- Remove `sampleOpen` state from main flow
- Sample becomes part of demo, not separate mode
- Already unrecorded, just moves to onboarding context

---

## Phase 3: Today Page Redesign (Week 2-3)

### 3.1 Core Today Page

**File:** `apps/web/pages/today.ts`

**New structure:**
```
1. Personalized greeting (time-based: morning/afternoon/evening)
2. Main recommendation card (larger, more prominent)
   - For journeys: Scene, title, what you'll practice, why it helps
   - For general practice: Focus area, brief description
   - Large primary CTA
3. Weekly progress (friendly display: dots + counts)
4. Secondary actions (choose different focus, not now)
```

**Key improvements:**
- Warmer language ("Ready to practice?" not "Resume your session")
- Explain WHY this practice matters (capability framing)
- Journey recommendations show practical relevance clearly
- Empty states handled gracefully with guidance
- Loading states with spinner, not blank screen

**States to handle:**
- First-time user (after onboarding)
- Returning user with recommendation
- No available practice (exhausted content)
- Incomplete session (resume)
- Check invitation (periodic assessment)

### 3.2 Check Invitation Redesign

**Current:** Modal-like `checkOffer` state
**New:** Integrated card in Today page flow

**Improvements:**
- Clearer explanation: "Optional — see what you recognize on your own"
- Transparent about effort: "X prompts, no timer, answers at the end"
- Easy decline: "Not now" saves preference for the day
- Preview shows content type (not just count)

---

## Phase 4: Learning Session Redesign (Week 3-4)

### 4.1 Session Interface

**File:** `apps/web/session/session.ts`

**Visual changes:**
- Connected dot progress (replace segmented bars)
- Warmer question framing
- Larger, more comfortable answer options
- Improved Reveal button hierarchy
- Celebration on correct answers (subtle amber glow + warm message)
- Supportive error messaging ("Here's what it means" not "Incorrect")

**Interaction improvements:**
- Clearer pause/resume (save icon, not ×)
- "Finish now" always visible but non-intrusive
- Progress counter less prominent during active learning
- Feedback cards with icons (✓ for correct, etc.)
- Smooth transitions between questions (200ms fade)

**Journey-specific improvements:**
- Phase labels more prominent ("Encounter the situation")
- Practical-v2 Reveal labels clearer per phase
- Final closure better celebrates completion
- Journey arc more visually apparent

### 4.2 Feedback States

**Success feedback:**
```
[✓ Icon] Nice work
我 (I) 想 (want) 吃 (eat) 面条 (noodles). 
This is how you express what you'd like to eat.
```

**Error feedback:**
```
Here's what it means
[Correct answer + explanation]
[Optional: contrast note if applicable]
```

**Not sure feedback:**
```
Here's the answer
[Answer + explanation]
No penalty — uncertainty is useful feedback for us
```

**Validation:**
- All feedback uses semantic colors + icons (not color alone)
- Screen reader announces outcome
- Focus moves to feedback card
- Keyboard: Enter continues to next question

---

## Phase 5: Progress Page Redesign (Week 4)

### 5.1 "Your Chinese" Reframing

**File:** `apps/web/pages/progress.ts`

**New structure:**

1. **Capability Story** (top section)
   - "🌱 Growing capabilities"
   - "You can handle these situations:" [list with ✓]
   - "Getting more familiar:" [list with 🔄]
   - Framed as real-world capabilities, not data points

2. **Practice Observations** (expandable)
   - Honest metrics: responses, correct, with hints, not sure
   - Clearly labeled "observations" not "scores"
   - Context: "These are practice observations, not measures of retained learning"

3. **Vocabulary List** (expandable, searchable)
   - Search input (Chinese or English)
   - Clean list display
   - Total count visible
   - Details on demand (expand to see evidence)

4. **Summary Stats** (bottom)
   - Completed sessions count
   - Days with meaningful practice
   - Optional: Character practice count

**Key improvements:**
- Lead with capabilities, not raw counts
- Expandable details reduce initial overwhelm
- Search makes vocabulary list useful
- Contrast hypotheses moved to contextual moments (session feedback)
- Less data dump, more progress narrative

---

## Phase 6: Secondary Features (Week 5)

### 6.1 Explore Page Refinement

**Current:** Catch-all for disparate features
**New:** Clearer organization, progressive disclosure

**Improvements:**
- Group related features
- Explain when each is appropriate
- Better empty states
- Reconstruct menu clearer about what it offers

### 6.2 Settings Page

**Minor improvements:**
- Consistent card styling
- Clearer copy
- Weekly plan visual selection (not just dropdown)
- Backup/restore with better guidance

### 6.3 Navigation

**Mobile:** Bottom tabs preserved, improved styling
**Desktop:** Side navigation improved layout

---

## Phase 7: Polish & Accessibility (Week 6)

### 7.1 Motion & Transitions

**Add:**
- Gentle success animations (subtle scale/glow on correct)
- Smooth page transitions (fade, 200ms)
- Loading spinners (replace blank states)
- Progress dot animations

**Ensure:**
- All respect `prefers-reduced-motion`
- No motion required for comprehension
- Fast enough to not feel sluggish (< 300ms)

### 7.2 Accessibility Audit

**Checklist:**
- [ ] All interactive elements keyboard accessible
- [ ] Focus indicators visible in both themes
- [ ] Screen reader announcements for dynamic content
- [ ] Color contrast meets WCAG AA (4.5:1 text, 3:1 large)
- [ ] Touch targets minimum 48×48px
- [ ] Text resizable to 200% without breaking
- [ ] Semantic HTML throughout
- [ ] ARIA labels where needed (icon buttons)
- [ ] Form validation accessible
- [ ] Skip links for keyboard users

### 7.3 Cross-browser Testing

**Test in:**
- Chrome 100+ (Windows, macOS, Android)
- Firefox 100+
- Safari 15+ (macOS, iOS)
- Edge 100+

**Viewports:**
- 320px (iPhone SE)
- 390px (iPhone 14)
- 430px (iPhone 14 Pro Max)
- 768px (iPad)
- 1024px+ (desktop)

---

## Phase 8: Validation & Iteration (Week 7)

### 8.1 Representative Learner Profiles

Test complete flows with:

1. **Complete Beginner**
   - Can they complete onboarding without confusion?
   - Does first practice feel appropriate?
   - Is the interface approachable?

2. **Intermediate Learner**
   - Can they skip trivial onboarding efficiently?
   - Does practice feel appropriately challenging?
   - Is progress visible and meaningful?

3. **Advanced Learner**
   - Does the interface respect their level?
   - Can they access granular details when needed?
   - Is capability framing accurate?

4. **Returning User**
   - Can they restore smoothly?
   - Does Today page immediately offer value?
   - Is their progress preserved correctly?

### 8.2 Metrics to Instrument

**Onboarding:**
- Time to complete welcome → first practice
- Placement completion rate
- Skip vs. complete choices

**Engagement:**
- Voluntary next-day return rate
- Weekly plan completion rate (self-selected)
- Session completion rate

**Learning:**
- First-look → practice progression
- Reveal usage patterns
- Not sure usage patterns

**Accessibility:**
- Keyboard navigation usage
- Screen reader usage (if detectable)
- Contrast/font size adjustments

### 8.3 Regression Testing

**Run:**
- All existing test suites (`npm run test:all`)
- Browser smoke tests (`python tests/real_origin.py`)
- Learning engine integration tests
- FSRS scheduling tests
- Assessment integrity tests

**Verify:**
- No learning evidence fabricated
- Assessment rules preserved (24-item cap, 4-prompt separation, etc.)
- FSRS scheduling unchanged
- Modality separation intact
- Content lineage versioning preserved

---

## Implementation Strategy

### File Organization

```
apps/web/
├── styles/
│   ├── tokens.css          # Design tokens (new)
│   ├── components.css      # Component library (new)
│   ├── layout.css          # Layout patterns (new)
│   ├── utilities.css       # Utilities (new)
│   └── legacy.css          # Old styles (remove after migration)
├── components/
│   ├── Button.ts           # Button variants
│   ├── Card.ts             # Card components
│   ├── Progress.ts         # Progress indicators
│   ├── Feedback.ts         # Feedback cards
│   └── ...
├── onboarding/
│   ├── Welcome.ts          # Welcome screen
│   ├── Demo.ts             # Interactive demo
│   ├── Placement.ts        # Adaptive placement
│   └── Preview.ts          # First session preview
├── pages/
│   ├── Today.ts            # Redesigned Today page
│   ├── Session.ts          # Learning session
│   ├── Progress.ts         # Progress/capability view
│   ├── Explore.ts          # Explore page
│   └── Settings.ts         # Settings
└── main.ts                 # Entry point (refactored)
```

### Migration Approach

1. **Parallel implementation** — Build new components alongside old
2. **Feature flag** — `?redesign=true` URL param enables new UI
3. **Incremental rollout** — Page by page migration
4. **Fallback safety** — Old UI remains accessible during transition
5. **Clean cutover** — Remove old UI only when new fully validated

### Breaking Changes: None

**All learning engine contracts preserved:**
- Session state management unchanged
- Assessment rules unchanged
- FSRS scheduling unchanged
- Content lineage unchanged
- Storage schema unchanged

**UI changes only:**
- Visual design
- Information architecture
- Interaction patterns
- Microcopy

---

## Success Criteria

### Quantitative
- [ ] Onboarding completion > 80%
- [ ] Time to first practice < 90 seconds
- [ ] Voluntary next-day return > 60%
- [ ] Weekly plan adherence > 70% (self-selected)
- [ ] Zero WCAG AA violations
- [ ] All regression tests pass

### Qualitative
- [ ] Interface feels supportive, not clinical
- [ ] Progress feels meaningful, not abstract
- [ ] Practical relevance clear from first interaction
- [ ] Learners report reduced anxiety
- [ ] Advanced learners don't feel patronized
- [ ] Microcopy feels warm but honest

---

## Risk Mitigation

### Risk: Implementation takes longer than estimated
**Mitigation:** Prioritize onboarding and Today page (highest impact), defer polish

### Risk: New design doesn't resonate with users
**Mitigation:** Feature flag allows easy rollback; collect feedback early

### Risk: Accessibility regressions
**Mitigation:** Automated contrast checking, manual screen reader testing every sprint

### Risk: Learning engine integration bugs
**Mitigation:** Extensive regression testing, preserve all existing contracts

### Risk: Performance degradation
**Mitigation:** Lazy load onboarding screens, inline critical CSS, monitor bundle size

---

## Timeline Summary

| Week | Focus | Deliverable |
|------|-------|-------------|
| 1 | Foundation | Design system CSS, component library |
| 2 | Onboarding | Complete onboarding flow, Today page structure |
| 3 | Today Page | Fully functional Today page, check invitation |
| 4 | Learning Session | Session interface redesign, feedback states |
| 5 | Progress Page | Capability framing, Progress page complete |
| 6 | Secondary Features | Explore, Settings, navigation polish |
| 7 | Accessibility | Full audit, cross-browser testing |
| 8 | Validation | Learner profile testing, final adjustments |

**Total:** 6-8 weeks for complete redesign implementation

---

## Status: Plan Complete, Ready for Implementation
**Next:** Begin Phase 1 — Design System Foundation
