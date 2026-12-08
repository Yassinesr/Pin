// P2 Onboarding module - Pīn Ultimate Learner Experience
// Provides welcome, demo, placement, and preview screens

export function createOnboardingHTML(step, btnFn) {
  const steps = [
    {
      id: 'welcome',
      html: `<header class="brand"><b>Pīn.</b><span>DRAFT CONTENT</span></header><main class="main"><h1 tabindex="-1">Make your Chinese usable</h1><p class="quiet">Practice everyday situations until you can really use them.</p><div class="onboarding-features"><article><h2>One situation at a time</h2><p>Order food, make plans, navigate daily life with realistic Mandarin.</p></article><article><h2>Progressive help when you need it</h2><p>Reveal words, structure, and meaning step by step.</p></article><article><h2>Use what you know</h2><p>Adaptive learning builds from your actual responses.</p></article></div><div class="actions">${btnFn('Show me how', 'onboarding-demo', true)}${btnFn('Skip tutorial', 'onboarding-skip', false)}</div><p class="quiet">Your practice stays on this device. No accounts needed.</p></main>`
    },
    {
      id: 'demo',
      html: `<header class="taskbar"><span>Interactive demo</span>${btnFn('Skip', 'onboarding-skip', false)}</header><main class="main"><h1 tabindex="-1">Try it yourself</h1><p>Here's how Pīn helps when you're not sure.</p><div class="hanzi" lang="zh-Hans">谢谢</div><p class="quiet">I want to say thank you.</p><div class="progress-dots"><i class="progress-dot complete"></i><i class="progress-dot active"></i><i class="progress-dot"></i><i class="progress-dot"></i></div><div class="actions">${btnFn('Continue', 'onboarding-next', true)}</div></main>`
    },
    {
      id: 'placement',
      html: `<header class="taskbar"><span>Adaptive placement</span>${btnFn('Not now', 'onboarding-skip', false)}</header><main class="main"><h1 tabindex="-1">Find your starting point</h1><p class="quiet">A quick 2-minute check to place you where you'll learn most.</p><div class="hanzi" lang="zh-Hans">你好</div><p class="quiet">Choose the correct meaning:</p><div class="options"><label><input type="radio" name="place" value="0"><span>Hello</span></label><label><input type="radio" name="place" value="1"><span>Thank you</span></label><label><input type="radio" name="place" value="2"><span>Goodbye</span></label></div><div class="actions">${btnFn('Next', 'onboarding-next', true)}</div><p class="quiet">${btnFn('Start from beginning', 'onboarding-start', false)}</p></main>`
    },
    {
      id: 'preview',
      html: `<header class="brand"><b>Pīn.</b><span>DRAFT CONTENT</span></header><main class="main"><h1 tabindex="-1">Let's begin</h1><p class="quiet">Based on your answers, here's what we'll work on:</p><article class="onboarding-card"><div class="onboarding-situation"><span class="eyebrow">Order food</span><h2>At a restaurant</h2><p class="quiet">Learn to order your favorite dish and respond naturally.</p></div><div class="hanzi" lang="zh-Hans">我想吃面条</div><p class="quiet">I want to eat noodles.</p></article><div class="actions">${btnFn("Let's begin", "onboarding-start", true)}</div><p class="quiet">You can always change this later.</p></main>`
    }
  ];

  const validStep = step > 4 ? 1 : step;
  const content = steps.find(s => s.id === ['welcome', 'demo', 'placement', 'preview'][validStep - 1]);
  return `<div class="onboarding">${content?.html || steps[0].html}</div>`;
}
