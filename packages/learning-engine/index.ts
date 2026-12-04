/** Framework-independent, local-first learning primitives. No scheduler or network I/O. */
export type Outcome = 'correct' | 'incorrect' | 'not_sure' | 'skipped' | 'technical_failure';
export type Mode = 'practice' | 'first_look' | 'placement' | 'check';
export interface Observation {
  readonly id: string; readonly sessionId: string; readonly itemId: string; readonly targetId: string;
  readonly modality: 'written' | 'audio'; readonly mode: Mode; readonly outcome: Outcome;
  readonly firstAttempt: boolean; readonly hintLevel: 0 | 1 | 2 | 3;
}
export function classify(response: number | 'not_sure' | 'skipped' | 'technical_failure', correctIndex: number): Outcome {
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) throw new Error('Invalid answer key');
  if (typeof response !== 'number') { if (!['not_sure','skipped','technical_failure'].includes(response)) throw new Error('Invalid response'); return response; }
  if (!Number.isInteger(response) || response < 0 || response > 3) throw new Error('Invalid response');
  return response === correctIndex ? 'correct' : 'incorrect';
}
export function summarize(events: readonly Observation[]): Record<Outcome, number> {
  const counts: Record<Outcome, number> = {correct: 0, incorrect: 0, not_sure: 0, skipped: 0, technical_failure: 0};
  for (const e of events) if (e.firstAttempt) counts[e.outcome]++;
  return counts;
}
/** Call only on committed, eligible observations; partial probes remain quarantined. */
export function retrievalRating(e: Observation, eligibleRetrieval: boolean): 'Good' | 'Again' | null {
  if (!eligibleRetrieval || e.mode !== 'practice' || !e.firstAttempt || e.hintLevel !== 0) return null;
  return e.outcome === 'correct' ? 'Good' : e.outcome === 'incorrect' || e.outcome === 'not_sure' ? 'Again' : null;
}
export function append(events: readonly Observation[], next: Observation): readonly Observation[] {
  const previous = events.find(e => e.id === next.id);
  if (previous) {
    const keys = Object.keys(next) as (keyof Observation)[];
    if (keys.length !== Object.keys(previous).length || keys.some(k => previous[k] !== next[k])) throw new Error('Event ID collision');
    return events;
  }
  if (next.firstAttempt && events.some(e => e.sessionId === next.sessionId && e.itemId === next.itemId && e.firstAttempt)) throw new Error('Duplicate first attempt');
  return [...events, {...next}];
}
export interface Target { readonly id: string; readonly isolated: boolean; readonly pairEligible: boolean }
export interface ProbeEvidence { readonly targetId: string; readonly modality: 'written' | 'audio'; readonly completedSet: boolean; readonly outcome: Outcome }
export function firstLookNeeded(target: Target, evidence: readonly ProbeEvidence[]): readonly ('written' | 'audio')[] {
  if (!target.isolated) return []; // Context-only targets need a separate contextual probe policy.
  const observed = new Set(evidence.filter(e => e.targetId === target.id && e.completedSet && e.outcome !== 'skipped' && e.outcome !== 'technical_failure').map(e => e.modality));
  const required = target.pairEligible ? (['written','audio'] as const) : (['written'] as const);
  return required.filter(m => !observed.has(m));
}
export function validVoice(mode: Mode, voice: 'A' | 'B' | 'C'): boolean {
  return mode === 'practice' ? voice === 'A' || voice === 'B' : voice === 'C';
}
