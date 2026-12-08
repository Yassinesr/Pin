# Pīn Design System v2.0

**Designer:** Claude Fable 5.2  
**Date:** 2026-12-07  
**Status:** Implementation Specification  
**Approach:** Hybrid "Workshop + Companion" (Clean structure, warm personality)

---

## 1. Design Tokens

### Color Palette (Ink & Amber — Preserved)

#### Light Theme
```css
--surface-0: #FCFBF9;    /* Page background (slightly warmer than current) */
--surface-1: #FFFFFF;    /* Card/panel background */
--surface-2: #F8F7F3;    /* Subtle elevation */

--ink-primary: #1A1B1F;  /* Body text (slightly darker) */
--ink-secondary: #5A5B63; /* Secondary text (more contrast) */
--ink-tertiary: #8A8B93;  /* Tertiary/disabled text */

--line-subtle: #E8E7E2;  /* Subtle borders */
--line-default: #D0CFC8; /* Default borders */
--line-strong: #B0AFA8;  /* Emphasized borders */

--accent-amber: #FFC34B; /* Primary action */
--accent-hover: #FFD675; /* Hover state */
--accent-pressed: #E5A020; /* Active/pressed */
--accent-bg: #FFF8E6;    /* Accent background tint */

--semantic-success: #2D7A4F; /* Correct (darker for better contrast) */
--semantic-success-bg: #E7F5ED;
--semantic-error: #C13843;   /* Incorrect */
--semantic-error-bg: #FCE9EA;
--semantic-info: #0369A1;    /* Informational */
--semantic-info-bg: #E0F2FE;

--focus-ring: #996000;   /* Keyboard focus */
--selection-bg: #FFF0CE; /* Text selection */
```

#### Dark Theme
```css
--surface-0: #16171C;    /* Page background */
--surface-1: #1E1F26;    /* Card/panel background */
--surface-2: #26272F;    /* Subtle elevation */

--ink-primary: #F5F3EE;  /* Body text */
--ink-secondary: #B8B7C1; /* Secondary text */
--ink-tertiary: #88879`;  /* Tertiary/disabled text */

--line-subtle: #2E2F37;  /* Subtle borders */
--line-default: #3E3F47; /* Default borders */
--line-strong: #4E4F57;  /* Emphasized borders */

--accent-amber: #FFC34B; /* Primary action (unchanged) */
--accent-hover: #FFD675;
--accent-pressed: #E5A020;
--accent-bg: #3D3220;    /* Accent background tint */

--semantic-success: #6EE7A6; /* Correct */
--semantic-success-bg: #1A3D2A;
--semantic-error: #FF9CA3;   /* Incorrect */
--semantic-error-bg: #3D2026;
--semantic-info: #7DD3FC;    /* Informational */
--semantic-info-bg: #1E3A4D;

--focus-ring: #FFC34B;   /* Keyboard focus (brighter in dark) */
--selection-bg: #4A3820; /* Text selection */
```

### Typography Scale

```css
/* System font stack — optimized for readability */
--font-family-base: -apple-system, BlinkMacSystemFont, "Segoe UI", 
                    Roboto, "Helvetica Neue", Arial, sans-serif;
--font-family-chinese: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", 
                       "Source Han Sans CN", sans-serif;

/* Type scale (1.25 ratio, clamped for mobile) */
--text-xs: clamp(0.75rem, 0.7rem + 0.25vw, 0.8125rem);    /* 12-13px */
--text-sm: clamp(0.875rem, 0.825rem + 0.25vw, 0.9375rem); /* 14-15px */
--text-base: clamp(1rem, 0.95rem + 0.25vw, 1.125rem);     /* 16-18px */
--text-lg: clamp(1.125rem, 1.05rem + 0.375vw, 1.375rem);  /* 18-22px */
--text-xl: clamp(1.25rem, 1.15rem + 0.5vw, 1.625rem);     /* 20-26px */
--text-2xl: clamp(1.5rem, 1.35rem + 0.75vw, 2rem);        /* 24-32px */
--text-3xl: clamp(1.875rem, 1.65rem + 1.125vw, 2.625rem); /* 30-42px */

/* Line heights */
--leading-tight: 1.25;
--leading-snug: 1.375;
--leading-normal: 1.5;
--leading-relaxed: 1.625;
--leading-loose: 1.75;

/* Font weights */
--font-normal: 400;
--font-medium: 500;
--font-semibold: 600;
--font-bold: 700;

/* Letter spacing */
--tracking-tight: -0.025em;
--tracking-normal: 0;
--tracking-wide: 0.025em;
```

### Spacing Scale

```css
/* Base unit: 4px (0.25rem) */
--space-1: 0.25rem;  /* 4px */
--space-2: 0.5rem;   /* 8px */
--space-3: 0.75rem;  /* 12px */
--space-4: 1rem;     /* 16px */
--space-5: 1.25rem;  /* 20px */
--space-6: 1.5rem;   /* 24px */
--space-8: 2rem;     /* 32px */
--space-10: 2.5rem;  /* 40px */
--space-12: 3rem;    /* 48px */
--space-16: 4rem;    /* 64px */
--space-20: 5rem;    /* 80px */

/* Layout gutters */
--gutter-mobile: var(--space-4);  /* 16px */
--gutter-tablet: var(--space-6);  /* 24px */
--gutter-desktop: var(--space-8); /* 32px */

/* Safe area insets (for mobile notches) */
--safe-top: env(safe-area-inset-top);
--safe-bottom: env(safe-area-inset-bottom);
--safe-left: env(safe-area-inset-left);
--safe-right: env(safe-area-inset-right);
```

### Border Radius

```css
--radius-sm: 0.375rem;  /* 6px - subtle rounding */
--radius-md: 0.5rem;    /* 8px - default */
--radius-lg: 0.75rem;   /* 12px - cards */
--radius-xl: 1rem;      /* 16px - prominent cards */
--radius-full: 9999px;  /* Fully rounded (pills, avatars) */
```

### Shadows & Elevation

```css
/* Light theme */
--shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
--shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.08),
             0 2px 4px -1px rgba(0, 0, 0, 0.04);
--shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1),
             0 4px 6px -2px rgba(0, 0, 0, 0.05);
--shadow-focus: 0 0 0 3px var(--focus-ring), 
                0 0 0 1px var(--surface-1);

/* Dark theme - subtle, colored shadows */
--shadow-sm-dark: 0 1px 2px 0 rgba(0, 0, 0, 0.3);
--shadow-md-dark: 0 4px 6px -1px rgba(0, 0, 0, 0.4),
                  0 2px 4px -1px rgba(0, 0, 0, 0.3);
--shadow-lg-dark: 0 10px 15px -3px rgba(0, 0, 0, 0.5),
                  0 4px 6px -2px rgba(0, 0, 0, 0.4);
```

### Motion & Transitions

```css
/* Durations */
--duration-instant: 100ms;
--duration-fast: 150ms;
--duration-base: 200ms;
--duration-slow: 300ms;
--duration-slower: 400ms;

/* Easing curves */
--ease-in: cubic-bezier(0.4, 0, 1, 1);
--ease-out: cubic-bezier(0, 0, 0.2, 1);  /* Primary easing */
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
--ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);

/* Common transitions */
--transition-base: all var(--duration-base) var(--ease-out);
--transition-fast: all var(--duration-fast) var(--ease-out);
--transition-colors: color var(--duration-fast) var(--ease-out),
                     background-color var(--duration-fast) var(--ease-out),
                     border-color var(--duration-fast) var(--ease-out);
```

---

## 2. Component Library

### Buttons

#### Primary Button
```css
.btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  
  padding: var(--space-3) var(--space-5);
  min-height: 3rem; /* 48px - thumb-friendly */
  
  font-size: var(--text-base);
  font-weight: var(--font-semibold);
  line-height: var(--leading-snug);
  text-align: center;
  
  background: var(--accent-amber);
  color: var(--ink-primary);
  border: 1px solid var(--accent-pressed);
  border-radius: var(--radius-lg);
  
  cursor: pointer;
  transition: var(--transition-colors);
}

.btn-primary:hover {
  background: var(--accent-hover);
}

.btn-primary:active {
  background: var(--accent-pressed);
  transform: translateY(1px);
}

.btn-primary:disabled {
  background: var(--line-default);
  border-color: var(--line-strong);
  color: var(--ink-tertiary);
  cursor: not-allowed;
}

.btn-primary:focus-visible {
  outline: 3px solid var(--focus-ring);
  outline-offset: 2px;
}
```

#### Secondary Button
```css
.btn-secondary {
  /* Same structure as primary */
  background: transparent;
  color: var(--ink-secondary);
  border: 1px solid var(--line-default);
}

.btn-secondary:hover {
  background: var(--surface-2);
  border-color: var(--line-strong);
  color: var(--ink-primary);
}
```

#### Tertiary Button (Text-only)
```css
.btn-tertiary {
  /* Same structure, no border */
  background: transparent;
  color: var(--ink-secondary);
  border: none;
  padding: var(--space-2) var(--space-3);
  min-height: 2.5rem; /* 40px */
}

.btn-tertiary:hover {
  color: var(--ink-primary);
  background: var(--surface-2);
}
```

### Cards

#### Basic Card
```css
.card {
  background: var(--surface-1);
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--shadow-sm);
  transition: var(--transition-base);
}

.card:hover {
  box-shadow: var(--shadow-md);
  border-color: var(--line-default);
}

.card-title {
  font-size: var(--text-xl);
  font-weight: var(--font-semibold);
  line-height: var(--leading-tight);
  color: var(--ink-primary);
  margin-bottom: var(--space-3);
}

.card-body {
  font-size: var(--text-base);
  line-height: var(--leading-relaxed);
  color: var(--ink-secondary);
}
```

#### Interactive Card (Clickable)
```css
.card-interactive {
  /* Extends .card */
  cursor: pointer;
}

.card-interactive:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.card-interactive:active {
  transform: translateY(0);
}

.card-interactive:focus-visible {
  outline: 3px solid var(--focus-ring);
  outline-offset: 2px;
}
```

### Form Elements

#### Text Input
```css
.input {
  width: 100%;
  padding: var(--space-3) var(--space-4);
  min-height: 3rem; /* 48px */
  
  font-size: var(--text-base);
  font-family: inherit;
  line-height: var(--leading-normal);
  
  background: var(--surface-1);
  color: var(--ink-primary);
  border: 1px solid var(--line-default);
  border-radius: var(--radius-md);
  
  transition: var(--transition-colors);
}

.input:focus {
  outline: none;
  border-color: var(--accent-pressed);
  box-shadow: var(--shadow-focus);
}

.input::placeholder {
  color: var(--ink-tertiary);
}
```

#### Radio Button (Custom)
```css
.radio-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.radio-label {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4);
  
  background: var(--surface-1);
  border: 1px solid var(--line-subtle);
  border-radius: var(--radius-md);
  
  cursor: pointer;
  transition: var(--transition-base);
}

.radio-label:hover {
  background: var(--surface-2);
  border-color: var(--line-default);
}

.radio-label:has(input:checked) {
  background: var(--accent-bg);
  border-color: var(--accent-pressed);
}

.radio-input {
  appearance: none;
  width: 1.5rem;
  height: 1.5rem;
  border: 2px solid var(--line-strong);
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  
  transition: var(--transition-colors);
}

.radio-input:checked {
  border-color: var(--accent-pressed);
}

.radio-input:checked::before {
  content: '';
  width: 0.75rem;
  height: 0.75rem;
  background: var(--accent-pressed);
  border-radius: 50%;
}

.radio-input:focus-visible {
  outline: 3px solid var(--focus-ring);
  outline-offset: 2px;
}
```

### Progress Indicators

#### Connected Dots (New Design)
```css
.progress-path {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-4) 0;
}

.progress-dot {
  width: 0.5rem;  /* 8px */
  height: 0.5rem;
  border-radius: 50%;
  background: var(--line-default);
  position: relative;
  flex-shrink: 0;
  transition: var(--transition-base);
}

.progress-dot.past {
  background: var(--accent-pressed);
}

.progress-dot.current {
  width: 0.75rem;  /* 12px - larger */
  height: 0.75rem;
  background: var(--accent-amber);
  box-shadow: 0 0 0 3px var(--accent-bg);
}

/* Connecting line */
.progress-dot:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 100%;
  top: 50%;
  width: var(--space-1);
  height: 2px;
  background: var(--line-default);
  transform: translateY(-50%);
}

.progress-dot.past:not(:last-child)::after {
  background: var(--accent-pressed);
}
```

#### Circular Progress (For loading)
```css
.spinner {
  width: 2rem;
  height: 2rem;
  border: 3px solid var(--line-subtle);
  border-top-color: var(--accent-amber);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
```

### Feedback States

#### Success Card
```css
.feedback-success {
  padding: var(--space-4);
  background: var(--semantic-success-bg);
  border: 1px solid var(--semantic-success);
  border-radius: var(--radius-md);
  color: var(--semantic-success);
}

.feedback-success::before {
  content: '✓ ';
  font-weight: var(--font-bold);
  margin-right: var(--space-2);
}
```

#### Error Card
```css
.feedback-error {
  padding: var(--space-4);
  background: var(--semantic-error-bg);
  border: 1px solid var(--semantic-error);
  border-radius: var(--radius-md);
  color: var(--semantic-error);
}
```

#### Neutral Card (Not Sure)
```css
.feedback-neutral {
  padding: var(--space-4);
  background: var(--surface-2);
  border: 1px solid var(--line-default);
  border-radius: var(--radius-md);
  color: var(--ink-secondary);
}
```

### Chinese Text Display

#### Hanzi Display (Large)
```css
.hanzi {
  font-family: var(--font-family-chinese);
  font-size: var(--text-3xl);  /* 30-42px responsive */
  font-weight: var(--font-semibold);
  line-height: var(--leading-tight);
  color: var(--ink-primary);
  margin: var(--space-5) 0;
  overflow-wrap: anywhere;
}
```

#### Inline Chinese
```css
.chinese-inline {
  font-family: var(--font-family-chinese);
  font-size: 1.25em; /* Relative to parent */
  font-weight: var(--font-medium);
}
```

### Navigation

#### Bottom Tab Bar (Mobile)
```css
.nav-tabs {
  display: flex;
  justify-content: space-around;
  gap: var(--space-2);
  
  background: var(--surface-0);
  border-top: 1px solid var(--line-subtle);
  padding: var(--space-2) var(--space-4) 
           calc(var(--space-2) + var(--safe-bottom));
  
  position: sticky;
  bottom: 0;
  z-index: 10;
}

.nav-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1);
  
  min-width: 4.5rem; /* 72px */
  padding: var(--space-2);
  
  background: transparent;
  border: none;
  border-radius: var(--radius-md);
  
  font-size: var(--text-xs);
  font-weight: var(--font-medium);
  color: var(--ink-secondary);
  
  cursor: pointer;
  transition: var(--transition-colors);
}

.nav-tab:hover {
  background: var(--surface-2);
  color: var(--ink-primary);
}

.nav-tab.active {
  background: var(--accent-bg);
  color: var(--accent-pressed);
  font-weight: var(--font-semibold);
}

.nav-tab-icon {
  width: 1.5rem;
  height: 1.5rem;
}
```

#### Side Navigation (Desktop)
```css
@media (min-width: 800px) {
  .nav-tabs {
    flex-direction: column;
    justify-content: flex-start;
    border-top: none;
    border-right: 1px solid var(--line-subtle);
    padding: var(--space-5) var(--space-3);
    position: static;
  }
  
  .nav-tab {
    flex-direction: row;
    justify-content: flex-start;
    width: 100%;
    min-width: auto;
    font-size: var(--text-base);
  }
}
```

---

## 3. Layout Patterns

### Container
```css
.container {
  width: 100%;
  max-width: 42rem; /* 672px - optimal reading width */
  margin-left: auto;
  margin-right: auto;
  padding-left: var(--gutter-mobile);
  padding-right: var(--gutter-mobile);
}

@media (min-width: 768px) {
  .container {
    padding-left: var(--gutter-tablet);
    padding-right: var(--gutter-tablet);
  }
}

@media (min-width: 1024px) {
  .container {
    max-width: 48rem; /* 768px */
    padding-left: var(--gutter-desktop);
    padding-right: var(--gutter-desktop);
  }
}
```

### Full-Screen Learning Session
```css
.session-screen {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
  background: var(--surface-0);
}

.session-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--line-subtle);
}

.session-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: var(--space-6) var(--space-4);
  overflow-y: auto;
}

.session-actions {
  position: sticky;
  bottom: 0;
  padding: var(--space-4);
  background: var(--surface-0);
  border-top: 1px solid var(--line-subtle);
  padding-bottom: calc(var(--space-4) + var(--safe-bottom));
}
```

### Two-Column Layout (Desktop)
```css
@media (min-width: 800px) {
  .shell {
    display: grid;
    grid-template-columns: 14rem 1fr; /* 224px sidebar */
    min-height: 100dvh;
  }
  
  .shell-sidebar {
    grid-column: 1;
  }
  
  .shell-main {
    grid-column: 2;
    max-width: 48rem;
    margin: var(--space-8) auto;
  }
}
```

---

## 4. Microcopy & Tone

### Voice Principles
- **Warm but not saccharine** — "Let's explore this" not "OMG you're amazing!!!"
- **Encouraging but honest** — "Nice work" not "You're a genius!"
- **Supportive but not infantilizing** — "Take your time" not "Don't worry, sweetie"
- **Clear but not robotic** — "Here's what this means" not "DEFINITION:"

### Example Microcopy

**Onboarding:**
- ❌ "Welcome to Pīn, the revolutionary AI-powered..."
- ✅ "Let's make your Chinese usable"

**Errors:**
- ❌ "Incorrect. Try again."
- ✅ "Here's what it means: [explanation]"

**Success:**
- ❌ "CORRECT!!! 🎉🎊🏆"
- ✅ "✓ Correct"

**Uncertainty:**
- ❌ "Wrong answer"
- ✅ "Here's the answer: [explanation]"

**Progress:**
- ❌ "You're 73% fluent!"
- ✅ "12 practical situations practiced"

**Encouragement:**
- ❌ "Don't give up! You can do it!"
- ✅ "This takes time — you're making progress"

---

## 5. Accessibility Guidelines

### Keyboard Navigation
- All interactive elements must be reachable via Tab
- Focus indicators always visible (3px outline, 2px offset)
- Escape key closes modals/pauses sessions
- Enter/Space activates buttons
- Arrow keys navigate radio groups

### Screen Reader Support
- Semantic HTML (`<button>`, `<nav>`, `<main>`)
- ARIA labels for icon-only buttons
- Live regions for dynamic feedback (`aria-live="polite"`)
- Status announcements after actions
- Skip links for keyboard users

### Visual Accessibility
- Minimum text contrast: 4.5:1 for normal text, 3:1 for large text (WCAG AA)
- Focus indicators never removed
- Color never sole indicator (icons + text for status)
- Text resizable to 200% without loss of content
- Touch targets minimum 44×44px (iOS), 48×48px (Android)

### Motion Accessibility
```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 6. Implementation Notes

### CSS Architecture
- CSS Custom Properties for all tokens (easy theme switching)
- BEM naming convention for components (`.block__element--modifier`)
- Mobile-first media queries
- Utility classes for common patterns (`.sr-only`, `.flex-center`)

### Performance
- Inline critical CSS (above-the-fold)
- Defer non-critical styles
- Minimize repaints (use `transform` over `top`/`left`)
- Hardware-accelerated animations (`transform`, `opacity`)

### Browser Support
- Modern evergreen browsers (Chrome, Firefox, Safari, Edge)
- iOS Safari 15+
- Android Chrome 100+
- CSS Grid and Custom Properties required

---

## Status: Design System Complete
**Next:** Create high-fidelity mockups using this system
