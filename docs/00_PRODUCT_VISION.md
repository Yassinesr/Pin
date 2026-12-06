# Pīn — Product vision

Version 1.0 | 2026-12-04 | Implementation baseline

**Make the Chinese you know usable.**

Pīn is a greenfield adaptive Mandarin learning environment that turns existing and newly acquired knowledge into increasingly independent language use. It is not an extension of the old app, a listening-only trainer, a conventional course clone, or an app for accumulating XP. Competition is design intelligence; the goal is better execution, not uniqueness for its own sake.

## Product pillars
- Coverage-informed: derive recurrence and document dispersion from rights-cleared texts; no dependency on external frequency lists. Prioritize useful language and track lexical coverage with honest denominators.
- Evidence-driven: written, spoken, retrieval, guided construction and contextual evidence stay separate. No diagnostic or mastery claims based on insufficient evidence.
- Context-centered: use words and grammatical constructions in meaningful reading, listening and application.
- Adaptive: one recommended session, suitable difficulty, spaced retrieval, opportunities to acquire new words, and optional exploration.
- Sustainable: curiosity, competence, autonomy and recovery after absence; no punitive backlog or artificial lives.

## Core audience and scope
Adult English-interface Mandarin learners, from absolute beginners through experienced learners who want to use Mandarin in everyday life. Allow introductions for unfamiliar words; no HSK credential required. Expand to richer texts, dialogues and independent listening as content matures. HSK is optional curriculum metadata, not the progression engine.

## Product loop
```mermaid
flowchart LR
 A[Encounter] --> B[Attempt]
 B --> C[Reveal and train]
 C --> D[Apply in new context]
 D --> E[Recheck later]
 E --> A
```

## UI principles (owner-approved)
1. Useful over pretty: remove decorative panels that do not help a task.
2. Keep only one signature interaction: the Pīn Reveal (progressive assistance to meaning). Other controls follow familiar conventions.
3. Highlight one thing at a time: one primary action per state, a focused training surface, and no competing dashboards.
4. Trust numbers over opinions: show actual counts, denominators and dates; measure task success and learning outcomes before calling a design superior.

## Evidence limits
Learner trials remain off until the owner authorizes them. Simulations and expert reviews establish correctness and plausibility, not effectiveness or demand. Do not claim 99% comprehension, unique market positioning, or superiority. The long-term repository is coverage-driven, not arbitrarily capped at 5,000 words. That earlier figure is a planning scale only. See [lexicon](05_FREQUENCY_LEXICON.md) and [evaluation](16_EVALUATION_PROTOCOL.md).

## Governing learning criterion (owner-mandated)

**Does this make something the learner previously couldn't understand or use become genuinely accessible?**

Apply this as the primary decision and acceptance filter for every Pīn change, prompt and response. Define the learner barrier, practical capability unlocked, mechanism, and evidence; retain safeguards and disclose uncertainty. See [Pīn governing criterion](https://github.com/Yassinesr/Pin/blob/main/docs/35_GOVERNING_LEARNING_CRITERION.md). This requirement applies even when older specifications use different priorities.

## Current controlling direction — 2026-12-06
Real-life usability, not textbook proficiency: Pīn indirectly teaches Mandarin by helping the learner navigate a coherent everyday situation. One adaptive system from absolute beginner through experienced learners. The learner's practical goal determines the needed language and support, not an arbitrary lesson order or game mechanic. Encounter → discover/understand → guided practice where needed → fitting action/reply → delayed unfamiliar application. Skip unnecessary activities; distinguish a hypothesis about a barrier from observed evidence. The 3,000-character inventory is a statistical starting point, not a prerequisite or proficiency scale. No forced writing, no composite mastery, no independent-transfer claim from repeated or guided practice. Use original reviewed contextual material; subtitle data only for aggregate statistics. Owner handles audio generation. Preserve evidence eligibility, independent completed assessments, local storage, and explicit review gates. Current implementation and limitations: docs/34–39 and docs/40_MAIN_CONSOLIDATION.md.
