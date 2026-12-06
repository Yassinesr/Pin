# How ICM Makes Your Life Easier — Pin Workflow Guide

## 🎯 What Changed and Why

**Before ICM:** 40+ numbered docs in flat `docs/` folder, hard to know what's current vs historical, agents read everything every time.

**After ICM:** Organized workspace where **folder structure = agent navigation**. Agents know what to read by looking at the directory tree.

---

## ✅ What You Can Do Now

### 1. **Quick Agent Routing — Just Point to a Folder**

Instead of: *"Read docs 02, 03, 06, 07, 11, 25-29, 34, 37-39 for learning system context"*

**Now:** *"Check `_factory/learning/` for learning system design"*

```
"Improve the adaptive journeys algorithm"
→ Agent reads _factory/learning/ + pipelines/02_content/CONTEXT.md
→ Knows constraints, gates, and what's already decided
```

### 2. **Explicit Gates Stop Mistakes**

Each pipeline has a `CONTEXT.md` with gates that must pass:

**Example: Corpus Pipeline** (`pipelines/01_corpus/CONTEXT.md`)
- ✋ **Gate 1:** Source file hash verified
- ✋ **Gate 2:** Permission manifest approved
- ✋ **Gate 3:** Corpus analysis validated

**Agents cannot proceed past a gate without approval.** No more:
- Running corpus analysis on unverified files
- Publishing content without review
- Deploying UI changes without QA

### 3. **Vision Layer Always Loads First**

Three docs agents **always read first** (in `_factory/vision/`):
1. `00_criterion.md` — The governing learning criterion
2. `01_vision.md` — Product identity and promise
3. `02_decisions.md` — Locked decisions

This prevents:
- Redesigning the product vision every conversation
- Violating approved policies
- Contradicting owner decisions

### 4. **Know What's Historical vs Active**

```
_factory/
  ├── vision/           ← Always current, always enforced
  ├── learning/         ← Active learning system design
  ├── content/          ← Active content production
  ├── technical/        ← Active technical specs
  └── _archive/
      └── milestones/   ← Historical checkpoints (don't re-implement)
```

### 5. **Pipeline Status Visible on Disk**

Each pipeline folder shows its state:

```
pipelines/01_corpus/
├── CONTEXT.md              ← Contract: inputs, process, outputs, gates
├── scripts/                ← Implementation
├── input/                  ← Source data
├── output/                 ← Generated artifacts
└── references/             ← Research and documentation
```

**Check status:**
```powershell
ls pipelines/01_corpus/output/
# Empty? Pipeline hasn't run yet
# Has files? Check output manifest for dates
```

### 6. **Cross-References Work Like Code**

Documents can link to each other using ICM paths:

```markdown
See [[_factory/learning/adaptive-engine]] for routing logic
Governed by [[_factory/vision/00_criterion]]
Implementation: [[pipelines/02_content/CONTEXT]]
```

Run `python _tools/links.py` to validate all links — no more broken references.

### 7. **Clearer Agent Instructions**

**Old way:**
> "Build a content generation feature for Pin. Read all docs and figure out the context."

**New way:**
> "Add dialogue variety to context production. Start with `pipelines/02_content/CONTEXT.md` for contract, check `_factory/content/context-production.md` for mechanism, verify gates before generating."

Agents waste less time reading irrelevant docs.

---

## 🚀 Common Workflows Now

### A. I want to improve the learning algorithm

```
1. Read: _factory/vision/ (criterion + decisions)
2. Read: _factory/learning/ (current design)
3. Read: pipelines/02_content/CONTEXT.md (what content is available)
4. Propose changes with rationale tied to criterion
5. Update relevant _factory/learning/*.md
6. Run tests
7. Commit
```

### B. I want to add new content

```
1. Read: pipelines/02_content/CONTEXT.md (gates!)
2. Read: _factory/content/context-production.md (mechanism)
3. Create drafts in pipelines/02_content/source/
4. Run: npm run content:build
5. Gate check: Review hashes, family partitions, approval flags
6. If gates pass → content goes to _releases/
7. If gates fail → stays in draft, explicit blocker noted
```

### C. I want to understand current state

```
# What's the product promise?
cat _factory/vision/01_vision.md

# What are locked decisions?
cat _factory/vision/02_decisions.md

# What's the content pipeline contract?
cat pipelines/02_content/CONTEXT.md

# What tests must pass?
cat runtime/CONTEXT.md
```

### D. I want agents to stop suggesting forbidden things

Add to `_factory/vision/02_decisions.md`:

```markdown
## Deferred Until Justified

- AI tutor/role-play
- Speech grading
- Cloud sync redesign
- Monetization
- HSK course levels

**Rationale:** These don't serve criterion; focus on core journey first.
```

Agents read this **before** proposing features.

### E. I want to validate workspace integrity

```powershell
# Check all cross-references valid
python _tools/links.py

# Generate navigation index
python _tools/index.py

# Visualize dependency graph
python _tools/viz.py

# Run all tests
npm run test:all
```

---

## 🎁 Specific Pin Benefits

### 1. **Corpus Work is Gated Now**

Before: Agents might run corpus analysis on wrong file or publish unapproved stats

**Now:** `pipelines/01_corpus/CONTEXT.md` enforces:
- Hash verification gate
- Permission manifest gate  
- Review approval gate

Agent **cannot proceed** without passing gates.

### 2. **Content Production Has Clear Contract**

Before: Unclear what "review" means, when audio needed, what approval requires

**Now:** `pipelines/02_content/CONTEXT.md` defines:
- Input: Content demand from learning system
- Process: Frame compilation → semantic validation → review hash → audio manifest
- Output: Versioned immutable release in `_releases/`
- Gates: Family partition check, review approval, rights clearance

### 3. **Learning System Decisions Preserved**

Your approved policies are in `_factory/learning/`:
- CAP=24 items per session
- Matched probes need 4 intervening prompts
- Incomplete assessments don't leak
- `not_sure` is valid observation

Agents see these **before proposing changes**.

### 4. **UI/UX Constraints Clear**

`pipelines/03_runtime/CONTEXT.md` and `_factory/technical/ui-spec.md`:
- Mobile-first Everyday layout
- Ink & Amber theme
- One primary action per state
- Accessible (keyboard, screen reader, reduced motion)
- No timers, lives, streaks

Agents don't suggest forbidden UI patterns.

### 5. **Historical Context Separated**

Milestones 21-24 in `_factory/_archive/milestones/` — agents know these are **done**, not to-do items.

---

## 📋 Quick Reference Card

| I want to... | Look here |
|---|---|
| Understand product vision | `_factory/vision/01_vision.md` |
| Check governing criterion | `_factory/vision/00_criterion.md` |
| See locked decisions | `_factory/vision/02_decisions.md` |
| Understand learning algorithm | `_factory/learning/` |
| Understand content production | `_factory/content/` or `pipelines/02_content/` |
| Check technical architecture | `_factory/technical/architecture.md` |
| See pipeline contracts | `pipelines/*/CONTEXT.md` |
| Run tests | `runtime/CONTEXT.md` |
| Check what's historical | `_factory/_archive/` |
| Validate links | `python _tools/links.py` |
| Get agent routing | `AGENTS.md` or `CONTEXT.md` |

---

## 🧠 Mental Model

```
_factory/          → Stable reference material (the "cookbook")
  ├── vision/      → Always-load first principles
  ├── learning/    → How learning system works
  ├── content/     → How content is produced
  └── technical/   → How it's built

pipelines/         → Transformation pipelines (the "assembly line")
  ├── 01_corpus/   → Raw data → statistics
  ├── 02_content/  → Demand → reviewed content
  └── 03_runtime/  → Source → deployed app

runtime/           → Live codebase (packages/, apps/, tests/)

_releases/         → Versioned immutable outputs

_tools/            → Validation and dev utilities
```

**Key principle:** One folder, one job. Numbered sequences for order. Status visible on disk.

---

## 💡 Pro Tips

1. **Gate status check:** `ls pipelines/*/output/` — empty means pipeline hasn't cleared gates
2. **Quick context:** `cat CONTEXT.md` in any folder explains that folder's job
3. **Agent routing:** Point agent to folder, not list of files
4. **Validate often:** `python _tools/links.py` catches broken references
5. **Vision first:** Read `_factory/vision/` before proposing any change
6. **Gates are hard:** Cannot bypass pipeline gates with "just this once"
7. **Archive is read-only:** Don't re-implement historical milestones

---

## ⚠️ What ICM Does NOT Do

- ❌ Automatically run pipelines (you still run commands)
- ❌ Replace version control (still use git)
- ❌ Eliminate all documentation (just organizes it)
- ❌ Make agents perfect (but gives them better maps)

**ICM organizes knowledge so agents navigate efficiently and respect constraints.**

---

## 🎬 Next Steps for You

### Immediate
1. ✅ Documentation migrated
2. ✅ Gates explicit in pipeline contracts
3. ✅ Vision layer enforced
4. ⏭️ Familiarize yourself with new paths
5. ⏭️ Try a workflow (see Common Workflows above)

### Soon
1. Run `python _tools/links.py` to validate cross-references
2. Add any missing links to docs
3. Update `_factory/vision/02_decisions.md` with new locked decisions
4. Train agents to use pipeline contracts

### Later
1. Add custom gates to pipelines as needed
2. Create pipeline-specific validation scripts
3. Set up automated gate checks in CI
4. Build visualization of workspace structure

---

## 🤔 Questions You Might Have

**Q: Do I always read all of `_factory/`?**
A: No. Vision layer (`_factory/vision/`) always loads. Others load by relevance — learning work reads `_factory/learning/`, content work reads `_factory/content/`, etc.

**Q: Can I bypass gates in development?**
A: No. Gates exist to prevent mistakes. If a gate blocks legitimate work, modify the gate contract, don't bypass it.

**Q: What if two docs conflict?**
A: Precedence: `_factory/vision/00_criterion.md` > `01_vision.md` > `02_decisions.md` > layer docs > implementation. Update conflicts to match precedence.

**Q: Do I delete old `docs/` folder?**
A: Not yet. Keep it until you verify all important content migrated. Can archive to `_factory/_archive/original-docs/` after validation.

**Q: How do I add new documentation?**
A: Determine its layer (vision/learning/content/technical), add to appropriate `_factory/` subfolder with frontmatter. Update relevant `CONTEXT.md` if it changes a contract.

---

**The main win: Agents know where to look, what to enforce, and what's off-limits — just by folder structure.**
