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

All acceptance tests added or modified during a climb MUST undergo independent review before the first `try` step, not merely before merging.

**Rationale:** Prevents weakening of tests to pass a check. The climb cannot grade itself. Review before the first implementation step catches test design flaws early.

**Process:**
- New tests added during setup are committed separately before the first `try`
- Tests modified during the climb trigger a review gate
- A separate reviewer (human or independent agent) validates test rigor before the first `try`
- Approval must be an explicit independent review gate, not encoded in CLI syntax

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
- Keep holdouts separate from the check command (outside `.hill-climb/` workspace)
- Run holdout validation before final report (using independent verification)
- Document holdout results in the final report
- Holdout files and references must be outside the agent's accessible workspace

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

## Mandatory Git Delivery

**Scope:** All engineering tasks involving repository changes — implementation, bug fixes, audits, documentation, refactoring, installation, content pipeline work, and Hill Climb executions.

**Principle:** A task involving repository changes is not considered delivered until its commits are pushed to the remote repository and remote availability is verified.

### Protocol

At the end of every task:

1. **Inspect working tree** — Review complete diff of all changes
2. **Execute verification checks** — Run all required tests, build, and acceptance gates
3. **Stage task-related changes** — Stage only files directly related to the task scope
4. **Commit with descriptive message** — Clear summary of changes, rationale, and verification results
5. **Push to appropriate branch** — `main` for approved changes, `climb/*` for Hill Climb work, feature branches for in-progress work
6. **Verify remote commit** — Confirm the remote branch contains the final commit SHA
7. **Report remote URL** — Provide the remote commit URL in the task report

### Restrictions

- **Never force-push** — Preserve git history integrity
- **Never commit secrets** — No credentials, private datasets, API keys, or sensitive configuration
- **Never commit unrelated changes** — Stage only task-scoped modifications
- **Never bypass acceptance gates** — All ICM gates, content review, and test requirements remain mandatory
- **Never merge unapproved work to main** — Feature branches and climb branches require review before merge
- **Preserve incomplete work on branches** — Blocked or partial implementations go on separate branches with clear names
- **Do not weaken tests** — Test modifications require independent review (see section 2)
- **Do not violate architectural constraints** — ICM structure, evidence integrity, and content gates remain enforced

### Branch discipline

- **main:** Approved, reviewed, complete implementations only
- **climb/*:** Hill Climb execution branches (e.g., `climb/ts-strict-20261207`)
- **feature/*:** In-progress feature development
- **fix/*:** Bug fixes under review
- **docs/*:** Documentation updates
- **audit/*:** Security or quality audit implementations

### Mandatory final report

Every task report must include:

- **Task status** — Complete, blocked, partial, or requires review
- **Files changed** — List of modified, added, deleted files
- **Verification commands** — Exact commands run with their results
- **Unresolved blockers** — Any issues preventing full completion
- **Branch name** — Where the work was committed
- **Final commit SHA** — Full 40-character SHA
- **Remote commit URL** — Full GitHub URL to the commit
- **Git push status** — Confirmation that remote contains the commit

### Verification examples

**Standard task completion:**
```bash
# 1. Review diff
git diff

# 2. Run verification
npm run test:core
npm run build

# 3. Stage and commit
git add <task-files>
git commit -m "Description of changes

Verification: test:core passed, build successful

Co-Authored-By: Claude <noreply@anthropic.com>"

# 4. Push and verify
git push origin main
git ls-remote origin main  # Verify SHA matches local

# 5. Report URL
# https://github.com/Yassinesr/Pin/commit/<sha>
```

**Hill Climb completion:**
```bash
# On climb branch
git push origin climb/goal-name-20261207
git ls-remote origin climb/goal-name-20261207
# Report: https://github.com/Yassinesr/Pin/commit/<sha>
```

**Blocked work:**
```bash
# Preserve partial implementation
git checkout -b feature/partial-implementation
git add <completed-files>
git commit -m "Partial: <description>

Blocker: <reason>

Co-Authored-By: Claude <noreply@anthropic.com>"
git push origin feature/partial-implementation
# Report branch and blocker explicitly
```

### Rationale

**Durable delivery:** Commits exist beyond the conversation context window. Future sessions can access completed work without re-derivation.

**Review readiness:** Remote branches enable independent review, CI validation, and collaborative iteration.

**Context compaction resilience:** Pushed commits survive context summarization. Work persists even if conversation details are compressed.

**Audit trail:** Remote history provides clear record of what was implemented, when, and what verification was performed.

**Recovery path:** If a session ends unexpectedly, pushed work remains accessible for continuation or rollback.

### Integration with Hill Climb

Hill Climb's `climb.py` manages its own commit discipline during execution. The mandatory Git delivery protocol applies at climb completion:

1. Climb completes on its branch with final commit
2. Push climb branch to remote
3. Verify remote contains final climb commit
4. Report climb URL in final report
5. Create pull request with climb report (section 6)
6. Independent review before merge

The climb branch push is delivery; the merge to main is integration.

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
- Add `.hill-climb/` to .gitignore
- Store all climb state under `.hill-climb/<climb-name>/`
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
- 2026-12-07: Added Mandatory Git Delivery section — applies to all engineering tasks, enforces remote push verification, defines branch discipline and mandatory final report format
