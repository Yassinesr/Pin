// Governing criterion: Does this make something the learner previously couldn't understand or use become genuinely accessible?
// Barrier: Fixed session parameters force struggling learners through arbitrary quotas and push experienced learners through unnecessary repetition.
// Accessible: Learners receive contextually appropriate content length, novelty, assistance and stopping points matched to their current evidence and objectives.
// Mechanism: Adaptive policy adjusts novelty budget, content selection, hint levels and session continuation based on observed performance, practical goals and available time.
// Evidence: Deterministic simulations show different recommendations for cold-start vs. experienced learners; sessions can conclude early when objectives are met.

import type {Release, Item} from './content.js';
import type {Event, Run, Snapshot} from './session.js';
import type {ProbeEvidence} from './index.js';
import {firstLookNeeded} from './index.js';

export interface AdaptiveParameters {
  // Novelty budget: unfamiliar characters/constructions per session
  readonly maxUnfamiliarCharacters: number;
  readonly maxUnfamiliarConstructions: number;

  // Content length bounds
  readonly minSessionItems: number;
  readonly maxSessionItems: number;
  readonly minPracticeForCompletion: number;

  // Performance thresholds
  readonly strugglingThreshold: number; // misses in recent window
  readonly strugglingWindow: number;
  readonly earlyStopGuardCount: number;

  // Time and pacing
  readonly defaultSessionMinutes: number;
  readonly estimatedSecondsPerItem: number;
}

export const DEFAULT_PARAMETERS: AdaptiveParameters = {
  maxUnfamiliarCharacters: 8,
  maxUnfamiliarConstructions: 3,
  minSessionItems: 3,
  maxSessionItems: 24,
  minPracticeForCompletion: 2,
  strugglingThreshold: 3,
  strugglingWindow: 4,
  earlyStopGuardCount: 2,
  defaultSessionMinutes: 20,
  estimatedSecondsPerItem: 45,
};

export interface LearnerContext {
  readonly totalPracticeSessions: number;
  readonly totalPracticeItems: number;
  readonly recentAccuracy: number; // correct / (correct + incorrect) in last 10 items
  readonly unfamiliarTargetsRemaining: number;
  readonly dueReviewCount: number;
  readonly availableStudyMinutes: number | null;
}

export interface SessionObjective {
  readonly type: 'first_look' | 'practical_journey' | 'mixed_practice' | 'review_focus' | 'check';
  readonly journeyId?: string;
  readonly targetItemCount?: number;
  readonly reason?: string;
}

export interface AdaptiveDecision {
  readonly continueSession: boolean;
  readonly reason: 'objective_met' | 'struggling_support' | 'time_limit' | 'content_exhausted' | 'normal_progress' | 'early_success';
  readonly recommendedHintLevel?: 0 | 1 | 2 | 3;
  readonly suggestedNextItems?: number;
}

/** Derive learner context from snapshot and release for adaptive decisions. */
export function deriveLearnerContext(
  s: Snapshot,
  r: Release,
  evidence: readonly ProbeEvidence[],
  cards: Map<string, {dueAt: string}>,
  at: string,
  availableStudyMinutes: number | null = null
): LearnerContext {
  const practiceSessions = s.history.filter(run =>
    run.stage === 'review' &&
    run.events.some(e => e.mode === 'practice' && e.firstAttempt && e.outcome !== 'skipped' && e.outcome !== 'technical_failure')
  ).length;

  const allPracticeEvents = [...s.history, ...(s.run ? [s.run] : [])]
    .flatMap(run => run.events)
    .filter(e => e.mode === 'practice' && e.firstAttempt && ['correct', 'incorrect', 'not_sure'].includes(e.outcome));

  const recent = allPracticeEvents.slice(-10);
  const recentCorrect = recent.filter(e => e.outcome === 'correct').length;
  const recentTotal = recent.filter(e => e.outcome === 'correct' || e.outcome === 'incorrect').length;
  const recentAccuracy = recentTotal > 0 ? recentCorrect / recentTotal : 0.5;

  const unfamiliarTargets = r.targets.filter(t => firstLookNeeded(t, evidence).length > 0);

  const now = Date.parse(at);
  const dueCards = [...cards.values()].filter(c => Date.parse(c.dueAt) <= now);

  return {
    totalPracticeSessions: practiceSessions,
    totalPracticeItems: allPracticeEvents.length,
    recentAccuracy,
    unfamiliarTargetsRemaining: unfamiliarTargets.length,
    dueReviewCount: dueCards.length,
    availableStudyMinutes,
  };
}

/** Determine session objective based on learner state and practical goals. */
export function selectSessionObjective(
  context: LearnerContext,
  hasUnfinishedJourney: boolean,
  recommendedJourney?: {id: string; reason: string},
  checkEligible: boolean = false
): SessionObjective {
  if (checkEligible) {
    return {type: 'check'};
  }

  if (context.totalPracticeSessions === 0 && context.unfamiliarTargetsRemaining > 0) {
    return {
      type: 'first_look',
      targetItemCount: Math.min(6, context.unfamiliarTargetsRemaining),
      reason: 'Initial vocabulary introduction',
    };
  }

  if (hasUnfinishedJourney || recommendedJourney) {
    return {
      type: 'practical_journey',
      journeyId: recommendedJourney?.id,
      reason: recommendedJourney?.reason ?? 'Resume unfinished journey',
    };
  }

  if (context.dueReviewCount >= 8) {
    return {
      type: 'review_focus',
      targetItemCount: Math.min(context.dueReviewCount, 12),
      reason: 'Focus on due reviews',
    };
  }

  return {
    type: 'mixed_practice',
    targetItemCount: estimateSessionLength(context, DEFAULT_PARAMETERS),
    reason: 'Balanced practice and review',
  };
}

/** Estimate appropriate session length based on learner experience and available time. */
export function estimateSessionLength(
  context: LearnerContext,
  params: AdaptiveParameters
): number {
  let target = params.maxSessionItems;

  // Cold-start learners: shorter sessions
  if (context.totalPracticeSessions < 3) {
    target = Math.min(12, target);
  }

  // Time constraint
  if (context.availableStudyMinutes !== null) {
    const timeBasedLimit = Math.floor(
      (context.availableStudyMinutes * 60) / params.estimatedSecondsPerItem
    );
    target = Math.min(target, Math.max(params.minSessionItems, timeBasedLimit));
  }

  // Recent struggle: reduce load
  if (context.recentAccuracy < 0.5 && context.totalPracticeItems >= 10) {
    target = Math.floor(target * 0.7);
  }

  return Math.max(params.minSessionItems, Math.min(params.maxSessionItems, target));
}

/** Decide whether to continue session based on run state and objectives. */
export function evaluateContinuation(
  run: Run,
  objective: SessionObjective,
  context: LearnerContext,
  params: AdaptiveParameters = DEFAULT_PARAMETERS
): AdaptiveDecision {
  const practiceEvents = run.events.filter(
    e => e.mode === 'practice' && e.firstAttempt && e.outcome !== 'skipped' && e.outcome !== 'technical_failure'
  );

  const committedCount = practiceEvents.length;

  // Journey-based objectives
  if (objective.type === 'practical_journey' && run.journeyId) {
    const journeyComplete = run.events.some(e => e.itemId === run.plan.at(-1)?.itemId);
    if (journeyComplete && committedCount >= params.minPracticeForCompletion) {
      return {continueSession: false, reason: 'objective_met'};
    }
  }

  // Check struggle pattern
  const recentWindow = practiceEvents.slice(-params.strugglingWindow);
  const recentMisses = recentWindow.filter(e => e.outcome === 'incorrect').length;

  if (recentMisses >= params.strugglingThreshold && (run.guards ?? 0) >= params.earlyStopGuardCount) {
    return {
      continueSession: false,
      reason: 'struggling_support',
    };
  }

  // Time-based limit
  if (context.availableStudyMinutes !== null) {
    const estimatedElapsedMinutes = (committedCount * params.estimatedSecondsPerItem) / 60;
    if (estimatedElapsedMinutes >= context.availableStudyMinutes * 0.9) {
      return {
        continueSession: false,
        reason: 'time_limit',
      };
    }
  }

  // Session length cap
  if (committedCount >= params.maxSessionItems) {
    return {continueSession: false, reason: 'objective_met'};
  }

  // Early success for short objectives
  if (objective.targetItemCount && committedCount >= objective.targetItemCount) {
    const recentCorrect = recentWindow.filter(e => e.outcome === 'correct').length;
    if (recentCorrect >= Math.min(3, recentWindow.length * 0.75)) {
      return {continueSession: false, reason: 'early_success'};
    }
  }

  // Plan exhausted
  if (run.cursor >= run.plan.length - 1 && !run.journeyId) {
    return {continueSession: false, reason: 'content_exhausted'};
  }

  return {continueSession: true, reason: 'normal_progress'};
}

/** Recommend hint level based on item difficulty and learner context. */
export function recommendHintLevel(
  item: Item,
  context: LearnerContext,
  priorAttempts: readonly Event[]
): 0 | 1 | 2 | 3 {
  // Recognition items: no hints by default
  if (item.kind === 'recognition') {
    return 0;
  }

  // Cold-start learners get more support
  if (context.totalPracticeItems < 20 && item.kind === 'construction') {
    return 1;
  }

  // Struggling pattern: offer first hint
  if (context.recentAccuracy < 0.4 && context.totalPracticeItems >= 10) {
    return Math.min(1, item.hints.length) as 0 | 1;
  }

  // Prior failure on same family: escalate support
  const familyAttempts = priorAttempts.filter(
    e => e.familyId === item.family && e.outcome === 'incorrect' && e.hintLevel === 0
  );
  if (familyAttempts.length >= 2) {
    return Math.min(2, item.hints.length) as 0 | 1 | 2 | 3;
  }

  return 0;
}

/** Estimate contextual burden: unfamiliar elements in an item. */
export function estimateNovelty(
  item: Item,
  exposures: readonly string[],
  introducedTargets: readonly string[]
): {unfamiliarCharacters: number; unfamiliarConstructions: number} {
  const familiarTarget = introducedTargets.includes(item.targetId);
  const familiarFamily = exposures.includes(item.family);

  // Rough heuristic: each new target/family implies unfamiliar characters
  const unfamiliarCharacters = familiarTarget || familiarFamily ? 0 : item.stimulus.length;

  const unfamiliarConstructions = item.constructionId && !familiarFamily ? 1 : 0;

  return {unfamiliarCharacters, unfamiliarConstructions};
}
