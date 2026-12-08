# Adaptive Learning Intelligence Integration

## Overview

The adaptive policy module provides intelligent session control that adjusts content selection, novelty budgets, hint levels, and stopping conditions based on learner context and practical objectives.

## Barrier → Capability

**Previously inaccessible:** Fixed session parameters forced struggling learners through arbitrary quotas (e.g., complete 24 items regardless of difficulty) and pushed experienced learners through unnecessary repetition.

**Newly accessible:** Learners receive contextually appropriate:
- Session length matched to experience level and available time
- Novelty budgets that prevent overwhelming unfamiliar content
- Assistance levels calibrated to current performance
- Stopping points that respect objectives and struggle patterns

**Mechanism:** Adaptive policy functions consume learner context (practice history, recent accuracy, due reviews) and return decisions about continuation, hint levels, and session structure. Each decision is deterministic and explainable.

**Evidence:** Deterministic test suite demonstrates different recommendations for:
- Cold-start vs. experienced learners
- Struggling vs. proficient learners  
- Time-constrained vs. open sessions
- Journey-based vs. mixed practice objectives

## Core API

### `deriveLearnerContext(snapshot, release, evidence, cards, at, availableStudyMinutes?)`

Extracts learner state from snapshot:
- Total practice sessions and items
- Recent accuracy (last 10 items)
- Unfamiliar targets remaining
- Due review count
- Available study time

### `selectSessionObjective(context, hasUnfinishedJourney, recommendedJourney?, checkEligible?)`

Determines session goal:
- `first_look`: Initial vocabulary introduction (cold-start)
- `practical_journey`: Contextual practical experience
- `review_focus`: Due retrieval practice
- `mixed_practice`: Balanced session
- `check`: Scheduled assessment

### `evaluateContinuation(run, objective, context, params?)`

Decides whether to continue session:
- `objective_met`: Journey complete or target count reached
- `struggling_support`: Multiple misses, guard limit reached
- `time_limit`: Available study time nearly exhausted
- `content_exhausted`: No suitable next items
- `early_success`: Short objective met with high accuracy
- `normal_progress`: Continue session

### `recommendHintLevel(item, context, priorAttempts)`

Suggests initial hint level (0–3):
- Recognition: always 0
- Construction (cold-start): 1
- Struggling learner: 1
- Repeated family failure: 2
- Default: 0

### `estimateSessionLength(context, params)`

Calculates appropriate session length:
- Cold-start (< 3 sessions): ≤ 12 items
- Struggling (< 50% accuracy): 70% reduction
- Time-constrained: items fitting available minutes
- Bounds: 3–24 items

## Integration Points

### Session Start
```typescript
const context = deriveLearnerContext(snapshot, release, evidence, cards, at, availableMinutes);
const objective = selectSessionObjective(context, !!unfinishedJourney, recommendedJourney, checkEligible);
const targetLength = estimateSessionLength(context, DEFAULT_PARAMETERS);
```

### During Session
```typescript
const decision = evaluateContinuation(run, objective, context);
if (!decision.continueSession) {
  // Finish session with reason: decision.reason
}
```

### Item Presentation
```typescript
const hintLevel = recommendHintLevel(item, context, priorFamilyAttempts);
// Initialize run.hint to this value for practical journeys or struggling learners
```

## Behavioral Examples

### Example 1: Cold-Start Learner
```
Context:
- 0 practice sessions
- 15 unfamiliar targets
- No due reviews

Decision:
→ first_look objective, 6 targets
→ Session length: 12 items (reduced from 24)
→ Construction hints: level 1
```

### Example 2: Struggling Learner
```
Context:
- 5 practice sessions
- Recent accuracy: 30%
- 50 total items practiced

Decision:
→ Session length: 17 items (70% of 24)
→ Hint level: 1 for sentences/grammar
→ Early stop after 2nd guard trigger
```

### Example 3: Experienced Learner with Reviews
```
Context:
- 10 practice sessions
- Recent accuracy: 75%
- 12 due reviews

Decision:
→ review_focus objective
→ Target: 12 items
→ Hint level: 0 (default)
→ Early stop if 10+ items and 75%+ correct
```

### Example 4: Time-Constrained Session
```
Context:
- 5 practice sessions
- Available: 10 minutes
- Estimate: 45 seconds/item

Decision:
→ Session length: 13 items (10 min ÷ 45s)
→ Stop at 90% of time budget
```

### Example 5: Journey Completion
```
Run state:
- Journey closing item completed
- 3 practice items committed
- Objective: practical_journey

Decision:
→ continueSession: false
→ Reason: objective_met
```

## Parameters (Provisional)

All parameters in `DEFAULT_PARAMETERS` are uncalibrated engineering defaults:

- `maxUnfamiliarCharacters`: 8
- `maxUnfamiliarConstructions`: 3
- `maxSessionItems`: 24 (existing cap)
- `minSessionItems`: 3
- `minPracticeForCompletion`: 2
- `strugglingThreshold`: 3 misses
- `strugglingWindow`: 4 items
- `earlyStopGuardCount`: 2
- `defaultSessionMinutes`: 20
- `estimatedSecondsPerItem`: 45

These should be refined based on observed learner data and usage patterns.

## Distinctions Maintained

1. **Content complexity ≠ learner difficulty**: Item properties (kind, construction, length) are independent of observed learner performance.

2. **Character recognition ≠ lexical knowledge**: The adaptive policy does not infer word meaning mastery from character practice.

3. **Exposure ≠ knowledge**: Seeing content does not update evidence; only eligible committed observations count.

4. **Response time not used**: Speed is not treated as knowledge signal, fatigue indicator, or failure marker.

5. **Assistance ≠ independent performance**: Hint level affects evidence eligibility; assisted correct answers don't update FSRS cards.

6. **Session length ≠ daily quota**: No forced completion; learners may finish early or resume later.

## Limitations

- **Cold-start calibration**: Initial parameters are hypotheses, not validated constants.
- **Individual variation**: Learners may need different pacing; current policy uses population-level rules.
- **Context burden estimation**: Character/construction novelty is a rough heuristic, not measured cognitive load.
- **No deep knowledge tracing**: Does not model latent skills or prerequisite mastery beyond observed evidence.
- **Audio remains gated**: Audio-dependent learning unavailable until recordings approved.

## Testing

Run adaptive policy tests:
```bash
node --test tests/adaptive_policy.test.mjs
```

14 deterministic tests covering:
- Cold-start vs. experienced learners
- Struggling vs. proficient performance
- Time constraints
- Journey objectives
- Early stopping conditions
- Hint level recommendations
- Novelty estimation

All existing learning-engine and session tests pass without modification.

## Next Steps

1. **UI integration**: Expose adaptive decisions in session controller
2. **Observable behavior**: Log decisions for retrospective analysis
3. **Parameter refinement**: Adjust thresholds based on real learner data
4. **Individual adaptation**: Learn per-learner pace and support needs conservatively
5. **Content exhaustion handling**: Allow reviewed catalog expansion to reopen opportunities
