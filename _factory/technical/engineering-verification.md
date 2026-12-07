---
type: policy
layer: technical
status: active
---

# Pīn Engineering Verification Policy

This document defines the verification requirements for all Hill Climb executions within the Pīn repository. These requirements protect the learning system's integrity, preserve ICM workspace structure, and enforce the governing criterion.

## Governing context

Every Hill Climb must load and apply:

1. **Governing criterion:** `_factory/vision/00_criterion.md` — Does this make something the learner previously couldn't understand or use become genuinely accessible?
2. **This verification policy** — Engineering gates and acceptance requirements

## Mandatory requirements

### 1. Isolated worktrees

All climbs MUST execute in isolated Git worktrees. No climb runs in the main checkout.

**Rationale:** Prevents unintended modification of active development state, allows parallel work, and ensures clean separation between climb branches and main.

**Enforcement:** `climb.py init` must verify execution from a worktree or refuse to start.

### 2. Independent acceptance-test review

All acceptance tests added or modified during a climb MUST undergo independent review before the climb's changes can merge.

**Rationale:** Prevents weakening of tests to pass a check. The climb cannot grade itself.

**Process:**
- New tests added during setup are committed separately before the first `try`
- Tests modified during the climb trigger a review gate
- A separate reviewer (human or independent agent) validates test rigor before merge

### 3. Authorization for relocking

Any change to locked check files requires explicit authorization.

**Rationale:** Lock files define the success criteria. Changing them mid-climb invalidates all prior steps.

**Process:**
- Initial lock via `--lock` files at `init` time
- Request authorization with specific justification before any relock
- Document the change reason in the climb notes

### 4. Independent holdouts

Climbs targeting correctness, behavior, or learning effectiveness MUST include independent holdout validation.

**Rationale:** Prevents overfitting to the check. A system that passes on training data but fails on held-out data has not improved.

**Process:**
- Define holdout data/scenarios before `init`
- Keep holdouts separate from the check command
- Run holdout validation before final report
- Document holdout results in the final report

### 5. Regression guards

All existing passing tests MUST remain passing throughout the climb.

**Rationale:** Improvements cannot break existing functionality. The learning system's behavior is specified by its tests.

**Process:**
- Identify all passing tests before `init`
- Include them as guards: `--guard "npm run test:core" --guard "npm run test:context"`
- Any guard failure immediately stops the climb

**Pīn-specific guards:**
- Core learning engine: `npm run test:core`
- Context/assessment: `npm run test:context`
- Corpus intelligence: `npm run test:corpus`
- Build verification: `npm run build`
- TypeScript compilation: `npx tsc --noEmit`

### 6. No automatic merges

No climb branch merges to `main` automatically. All merges require manual review and approval.

**Rationale:** Preserves human oversight on integrated changes. Hill Climb accelerates development but does not replace review.

**Process:**
- Climb completes on its own branch
- Create pull request with climb report
- Independent review of full diff
- Manual merge after approval

## ICM compliance

### 7. Preserve workspace structure

Climbs MUST NOT:
- Restructure `_factory/`, `pipelines/`, or other ICM directories
- Move files between stable (factory) and working (product) areas
- Modify CONTEXT.md contracts without explicit authorization
- Change the entry file (AGENTS.md) routing table

**Rationale:** ICM workspace architecture is load-bearing. Structure changes require separate architectural review.

### 8. Generated state outside version control

All climb-generated state (logs, notes, check outputs, temporary files) MUST remain outside version control.

**Rationale:** Preserves git history clarity. Only intentional code changes commit.

**Implementation:**
- Add `.climb/` to .gitignore
- Store all climb state under `.climb/<climb-name>/`
- Only the climb branch commits code changes

## Learning system protection

### 9. Evidence integrity

Climbs touching evidence projection, session management, or assessment MUST preserve:
- Catalog lineage validation
- Event provenance checking
- Modality separation (written vs audio)
- Independent assessment rules
- 24-item session cap
- Immutable event history

**Rationale:** Evidence integrity is non-negotiable. The learning system's adaptive behavior depends on accurate historical observations.

### 10. Content production gates

Climbs touching content compilation or release MUST NOT bypass:
- Semantic review (native speaker approval)
- Family partitioning validation
- Audio approval (owner-managed)
- Release immutability
- Review hash verification

**Rationale:** Content quality gates protect learners from unreviewed or incorrect material.

## Windows/WSL execution

### 11. Platform compatibility

The upstream `climb.py` uses Unix-only system calls (`fcntl`, process groups). On Windows:

**Required:** Execute via WSL (Windows Subsystem for Linux)

**Verification:** Test the check command in WSL before `init`

**Do NOT claim native Windows compatibility without explicit testing.**

## Final architectural review

### 12. Completion gates

Before merging any climb to main, verify:

- [ ] All acceptance tests pass independently
- [ ] Regression guards pass (all original tests still passing)
- [ ] Holdout validation complete (where applicable)
- [ ] No locked files modified without authorization
- [ ] ICM structure preserved
- [ ] Evidence integrity maintained (for learning system changes)
- [ ] Content gates respected (for content changes)
- [ ] Full diff reviewed by independent reviewer
- [ ] Climb report generated and attached to PR
- [ ] Platform compatibility verified (WSL for Windows)

## Goal-specific requirements

### Correctness climbs (bug fixes, audit findings)

- Independent acceptance tests from spec/bug report
- Holdout scenarios not in check command
- Original behavior preserved via regression guards

### Performance climbs (faster, smaller)

- Fresh random input for each check run
- Reference implementation for output comparison
- Multiple runs with `--runs 3` minimum
- Guard validates output equivalence

### Learning effectiveness climbs

- Observable learner capability as criterion
- Independent assessment (not just check pass)
- Evidence of transfer to new contexts
- Behavioral distinction from mere completion

### Content production climbs

- Native speaker review before activation
- Family separation validation
- Audio approval gate
- Immutable release after review

## Non-compliant climbs

A climb that cannot satisfy these requirements MUST NOT proceed. Alternative approaches:

1. Manual implementation with standard review
2. Restructure the goal to satisfy requirements
3. Request policy exception with explicit owner approval

## Update process

This policy may evolve as Hill Climb integration matures. Changes require:

1. Explicit documentation of rationale
2. Verification that existing climbs remain valid
3. Update to this document with change history
4. Commit with clear justification

## Change history

- 2026-12-07: Initial policy established during Hill Climb integration
