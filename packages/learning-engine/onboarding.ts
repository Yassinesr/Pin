import type { Snapshot } from './session.js';

export const onboardingFocuses = ['listening', 'reading', 'beginner', 'starting-point'] as const;
export const startingLevels = ['new', 'short', 'everyday', 'complex', 'unsure'] as const;
export const followUpCharacters = ['he', 'she', 'book', 'listen', 'arrive'] as const;
export type OnboardingFocus = typeof onboardingFocuses[number];
export type StartingLevel = typeof startingLevels[number];
export type FollowUpCharacter = typeof followUpCharacters[number];
export interface OnboardingProgress {
  focus?: OnboardingFocus;
  level?: StartingLevel;
  step: 'focus' | 'level' | 'pinyin' | 'encounter' | 'try' | 'feedback' | 'done';
  guided?: boolean;
  clueShown?: boolean;
  transfer?: boolean;
  firstExampleAnswer?: number;
  revisitAnswer?: number;
  revisitAfter?: string;
  revisited?: boolean;
  answer?: number;
  firstAnswer?: number;
}

export function validateOnboarding(value: OnboardingProgress): void {
  if (!value || !['focus', 'level', 'pinyin', 'encounter', 'try', 'feedback', 'done'].includes(value.step)
    || (value.step !== 'focus' && !onboardingFocuses.includes(value.focus!))
    || (value.focus !== undefined && !onboardingFocuses.includes(value.focus))
    || (!['focus', 'level'].includes(value.step) && !startingLevels.includes(value.level!))
    || (value.level !== undefined && !startingLevels.includes(value.level))
    || [value.guided,value.transfer,value.clueShown,value.revisited].some(flag=>flag!==undefined&&typeof flag!=='boolean')
    || (value.revisitAfter!==undefined&&(typeof value.revisitAfter!=='string'||!Number.isFinite(Date.parse(value.revisitAfter))))
    || (value.firstExampleAnswer!==undefined && (!value.transfer || !Number.isInteger(value.firstExampleAnswer) ||
      value.firstExampleAnswer<0 || value.firstExampleAnswer>3))
    || (value.transfer && value.firstExampleAnswer===undefined)
    || (value.transfer && (!value.guided || !['try','feedback','done'].includes(value.step)))
    || (value.revisitAnswer !== undefined && (!value.revisited || value.step!=='done' ||
      !Number.isInteger(value.revisitAnswer) || value.revisitAnswer<0 || value.revisitAnswer>3))
    || (value.step === 'feedback' && value.answer === undefined)
    || (value.firstAnswer !== undefined && (value.focus !== 'starting-point' || !Number.isInteger(value.firstAnswer) || value.firstAnswer < 0 || value.firstAnswer > 3))
    || (value.answer !== undefined && (!Number.isInteger(value.answer) || value.answer < 0 || value.answer > 3))) {
    throw Error('Invalid onboarding progress');
  }
}

export function needsOnboarding(s: Snapshot): boolean {
  return s.preferences?.onboarding?.step !== 'done' && !s.sampleSeen && !s.run
    && !s.history.length && !s.completedPracticeDates.length && !s.reconstruct?.active
    && !s.reconstruct?.history.length;
}

export function dueHanziFollowUp(s: Snapshot, at: string): FollowUpCharacter | undefined {
  const practiced = s.reconstruct?.history ?? [];
  const completed = s.preferences?.hanziFollowUps ?? [];
  return followUpCharacters.find(id => !completed.includes(id) && practiced.some(event =>
    event.guideId === id && (event.status === 'completed' || event.traces > 0)
    && Date.parse(at) - Date.parse(event.endedAt) >= 86400000));
}
