# Pīn learning-experience audit

Date: 2026-12-11. Scope: what a learner actually does in the current app, compared with published learning research.

**Method.**
- Profiled the largest bundled release (`adaptiveCompleteRelease`, 309 items, 125 targets) and the two practical releases (69 and 84 items) directly from `packages/learning-engine`.
- Read the session, scheduling and hint code.
- Checked each research claim against the source or a review that cites it. Where only a secondary source was found, the finding says so.

**Short answer: yes, we should change how Pīn helps people study.** Scheduling, pretesting, guarding against overload and honest evidence are already sound. But the practice itself is almost all one easy format, the hints usually hand over the answer, and checks never show what was wrong. Those three things limit what Pīn can make "usable", and all three can be fixed without breaking the evidence rules.

---

## What learners actually do (measured)

| Measure | Value | Source |
|---|---|---|
| Items that are 4-option multiple choice | **291 of 309 (94%)** | release profile |
| Of those, Chinese → English ("what does this mean?") | 274 | options in English |
| English → Chinese ("choose the sentence") | 17 | options in hanzi |
| Build-a-sentence (tiles) | 18 (6%) | `tiles` present |
| Typed, spoken or free-recall items | **0** | — |
| Items with audio | **0** in all three releases | `recordingId` absent |
| Items with 3 hints | 179 | `hints.length` |
| Hint 1 is a word-by-word gloss ("我 = I; 书 = book") | 140 | contains "=" |
| **Hint 3 is exactly the correct option** | **141 of 179** | `hints[2]` ∈ options |
| Hints available before any attempt | yes | `reveal` allowed before Confirm |
| Feedback after a check | none, only counts | `ui_assessment`, contract §7 |
| Review scheduling | FSRS, only unhinted first-attempt practice; journeys revisit after 1, 3, 7, 14 days | `index.ts:21`, practical-experience.md |
| "On your own" in My Chinese | a single unhinted correct answer | `journeys.ts:144` |
| Session cap | 24 items, adaptive budget, stops after repeated misses | `session.ts` |

---

## Findings

### Keep these (the research supports them)

**K1. Spaced review with FSRS and widening gaps.** Retention is best when the gap between reviews grows with how long you want to remember. Cepeda et al. (2008) found the best gap was about 20% of the retention interval at one year, and that it widens as the interval grows. The 1/3/7/14-day revisits and FSRS follow this.

**K2. Retrieval before seeing the answer.** Practice testing beats restudying. Meta-analyses report g ≈ 0.50 (Rowland 2014) and g ≈ 0.70 (Adesope et al. 2017, as cited by a later review; the 0.70 was not confirmed in the abstract). Pīn's whole loop is built on attempting first.

**K3. Unscored "Try one" and first look.** Trying before you are taught helps, even when the attempt fails (Kornell, Hays & Bjork 2009; Richland, Kornell & Kao 2009).

**K4. Not sure is rated Again (decision 1).** It removes guesses from the evidence and brings the item back sooner. Multiple choice already has a 25% guess rate (the project's own learning-science policy).

**K5. The overload guard.** After 3 misses in 4, Pīn moves to an easier item, and it stops after two such guards. Nothing found argues against this.

### Change these

**C1. Hints hand over the answer, and come before any attempt. Priority: high.**

*Data:*
- On 141 of 179 hinted items, the third hint is the correct option word for word, so "correct with 3 hints" means the learner read the answer.
- Hints can be opened before trying.
- On 140 items the first hint is word-by-word glosses, which contradicts the addendum's "sentence-level hints only" rule.

*Research:* the benefit comes from the attempt itself, including failed ones (Kornell et al. 2009). Help is most useful after a miss (the scaffolded-feedback line of work, Finn & Metcalfe 2010; other studies in that line reach different conclusions, so treat this as moderate evidence).

*Change:*
1. Hide "Show hint" until the learner has answered once, either with Not sure or a wrong confirm. The hinted second try is already `firstAttempt=false`, so it records no new evidence and the evidence rules do not change.
2. Replace the 3rd hint with "Show the answer" (recorded as Not sure, never as "correct with help").
3. Rewrite hint 1 at sentence level: a paraphrase or a situational cue, not glosses.

*Content work:* 179 items.

**C2. Checks never show what was wrong. Priority: high.**

*Research:*
- Multiple-choice tests without feedback make learners pick up the wrong options and repeat them later (Roediger & Marsh 2005).
- Feedback removes that harm (Butler & Roediger 2008).
- Feedback given *after* the test can be as good as or better than feedback during it (Butler, Karpicke & Roediger 2007).

*Change:* after a **completed** check, show each item with the correct answer and the one-line explanation. Keep showing nothing during the check, as the owner rule requires. This settles contract decision 6.

**C3. Almost all practice is the easiest kind of recognition. Priority: high, because it is the criterion.**

*Data:*
- 94% of items are multiple choice, almost all asking what a Chinese sentence means.
- No item has the learner produce Chinese apart from 18 tile builds.

*Research:*
- What you practise is what improves. Meaning-recognition practice builds recognition, and producing words builds production (Webb 2009, and Webb's thesis on receptive vs productive learning).
- Having to produce an answer beats picking one. Kang, McDermott & Roediger (2007) found short-answer practice with feedback beat multiple choice, d ≈ 0.41 on a multiple-choice final test (from a secondary summary). Later work (Smith & Karpicke 2014) says the gap depends on how often learners succeed at first.

*Change:* the criterion says "understand **or use"**, so add use.
1. Flip direction on more items ("you want to say X: build or choose the Chinese"), starting with the 17 existing ones.
2. Extend tile building from 18 items to every target that has a construction.
3. Test a cheap "think first" step: the options stay hidden until the learner taps "I have an answer in mind". Not proven for language learning, so run it as an A/B test.

**C4. No listening, in a tonal language. Priority: high, blocked by audio supply.**

*Data:* zero audio items ship. Tap-to-play and the A/B/C voice plan exist only as code paths.

*Research:* tone training with many different speakers raised English speakers' Mandarin tone identification from about 69% to 90% in 8 sessions. The gains transferred to new words and voices and held at 6 months (Wang, Spence, Jongman & Sereno 1999, as cited by later papers).

*Change:*
1. Make a short multi-voice audio set the next content priority: 2 or 3 voices per item on the core targets.
2. Add short "which tone/word did you hear" contrast items.
3. Audio stays owner-generated, per the existing rule.

**C5. "On your own" after one correct answer is too generous. Priority: medium.**

*Research:*
- Lasting retention comes from getting it right again across several spaced sessions (successive relearning: Rawson & Dunlosky). Three sessions is the common benchmark. The effect may be partly due to simply seeing the items more (Higham et al. 2022).
- With 4 options, one correct guess happens 25% of the time. Two on separate days happens about 6% of the time.

*Change:* My Chinese shows "on your own" only after unhinted correct answers on **2 separate days**. A single success reads "once on your own". This is a display rule only; it does not affect stored evidence.

**C6. Turn the weekly plan into a when-and-where plan. Priority: medium, cheap.**

*Research:* deciding in advance when and where you will act ("after X, I will Y") helps people follow through: d = 0.65 across 94 tests (Gollwitzer & Sheeran 2006).

*Change:* after the days-per-week chips, add one optional field: "When? e.g. after breakfast". It is stored only on the phone and shown on Today as "Your plan: after breakfast". There is no streak and no nagging.

### Consider (weaker or less certain evidence)

**S1. Mix only confusable items.** Interleaving helps overall (g = 0.42), but mainly for telling similar things apart; a preprint found it hurt for word lists (Brunmair & Richter 2019; the word figure is unconfirmed in the published version). Mix confusable constructions (了/过, 先/再, 在 vs 正在) in the same session. Don't mix vocabulary at random. The engine's `clash()` already keeps same-target items apart.

**S2. Longer connected input.** Each item is one sentence. Unassisted reading needs about 95–98% known words (Hu & Nation 2000; a 2025 replication found no sharp cutoff). After a situation, offer a 4–6 line dialogue built only from words the learner has seen. Optional and unscored.

**S3. Handwriting for characters.** Writing characters by hand improved later character recognition more than typing pinyin or reading alone (Guan et al. 2011). Keep Reconstruct optional, and suggest it after a learner misses a character twice.

---

## Effect on the redesign

| Change | Frames affected | Engine/content |
|---|---|---|
| C1 hint after attempt | Question (11:164), Feedback | `reveal` guard + 179 hint rewrites |
| C2 review after check | Check-in done (13:166) + new "Check answers" frame | UI only; data exists |
| C3 production direction | New "Say it in Chinese" question frame | content, existing item kinds |
| C4 audio | Listening (12:201) unchanged | owner audio production |
| C5 two-day rule | My Chinese (13:227) copy | display only |
| C6 when-plan | Review (13:109) | `Preferences.planCue` (new, local) |

## Suggested order
1. C2 and C5: UI only, they close evidence-honesty gaps, about a day.
2. C1: one engine guard plus a content pass on hints.
3. C6: small.
4. C3 and C4: the content programme. These are what move Pīn from "I recognise it" to "I can use it", and the learner test (decision 8) should measure them.

## Sources
- Adesope, Trevisan & Sundararajan (2017), *Rev. Educ. Res.* 87(3): https://education.wsu.edu/documents/2018/01/rethinking-use-tests.pdf/ ; effect sizes as cited in https://pmc.ncbi.nlm.nih.gov/articles/PMC10409703
- Cepeda et al. (2008), temporal ridgeline: https://pubmed.ncbi.nlm.nih.gov/19076480/
- Kornell, Hays & Bjork (2009): https://pubmed.ncbi.nlm.nih.gov/19586265/ ; Richland, Kornell & Kao (2009): https://pubmed.ncbi.nlm.nih.gov/19751074/
- Roediger & Marsh (2005): https://profiles.wustl.edu/en/publications/the-positive-and-negative-consequences-of-multiple-choice-testing/
- Butler & Roediger (2008): https://pubmed.ncbi.nlm.nih.gov/18491500/
- Butler, Karpicke & Roediger (2007): https://pcllab.github.io/downloads/2007/2007_Butler_Karpicke_Roediger_JEPA.pdf
- Kang, McDermott & Roediger (2007): https://www.gwern.net/docs/spaced-repetition/2007-kang.pdf ; Smith & Karpicke (2014): https://learninglab.psych.purdue.edu/downloads/2014/2014_Smith_Karpicke_Memory.pdf
- Webb (2009), *RELC Journal* 40(3): https://ir.wgtn.ac.nz/handle/123456789/23701?show=full
- Wang, Spence, Jongman & Sereno (1999): https://kuscholarworks.ku.edu/entities/publication/499786a0-dec8-4422-aaf9-68909b608369
- Successive relearning: https://journals.sagepub.com/doi/full/10.1177/09637214221100484 ; Higham et al.: https://eprints.soton.ac.uk/449677/1/Higham_et_al._in_press_JEdPsych.pdf
- Gollwitzer & Sheeran (2006): https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes
- Brunmair & Richter (2019): https://pubmed.ncbi.nlm.nih.gov/31556629/
- Hu & Nation (2000) and the 2025 replication: https://files.eric.ed.gov/fulltext/EJ887877.pdf , https://nflrc.hawaii.edu/rfl/item-detail/654
- Guan et al. (2011): https://www.lrdc.pitt.edu/perfettilab/pubpdfs/Writing%20strengthens%20Guan%20JEP.pdf
- Finn & Metcalfe (2010), *Mem. Cogn.* 38, 951–961 (abstract not retrieved; cited via https://pmc.ncbi.nlm.nih.gov/articles/PMC3079415)
