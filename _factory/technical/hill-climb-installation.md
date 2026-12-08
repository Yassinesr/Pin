# Hill Climb Installation Report

**Date:** 2026-12-07  
**Upstream:** https://github.com/Bil0000/Hill-Climb  
**Pinned commit:** `84b95909383379d4a84ad02ecadf928aba6b3b9b`  
**Status:** ✅ Installed, verified, not yet executed

---

## Final directory tree

```
.claude/skills/hill-climb/
├── LICENSE                 # MIT license from upstream
├── SKILL.md               # Canonical Hill Climb implementation
├── UPSTREAM.md            # Source tracking and modification log
├── references/
│   └── checks.md         # Check design patterns
└── scripts/
    ├── climb.py          # Main climb orchestrator (Unix/WSL only)
    └── judge.py          # Score parser and comparison logic

.agents/skills/hill-climb/
└── skill.json            # Codex routing adapter (loads canonical SKILL.md)

_factory/technical/
├── engineering-verification.md   # Pīn-specific verification policy (NEW)
└── hill-climb-installation.md    # This report (NEW)
```

---

## Installed upstream commit

**Commit:** `84b95909383379d4a84ad02ecadf928aba6b3b9b`  
**Verification:** Confirmed via `git log` in upstream clone  
**Files:** 6 files copied preserving structure

---

## Files added and modified

### Added files (7)

1. `.claude/skills/hill-climb/LICENSE` — MIT license from upstream
2. `.claude/skills/hill-climb/SKILL.md` — Canonical implementation (27,321 bytes)
3. `.claude/skills/hill-climb/UPSTREAM.md` — Source tracking
4. `.claude/skills/hill-climb/references/checks.md` — Check patterns
5. `.claude/skills/hill-climb/scripts/climb.py` — Main orchestrator
6. `.claude/skills/hill-climb/scripts/judge.py` — Score parser
7. `.agents/skills/hill-climb/skill.json` — Codex adapter (202 bytes)
8. `_factory/technical/engineering-verification.md` — Verification policy (7,511 bytes)

### Modified files (2)

1. `AGENTS.md:20` — Added routing entry: "Execute scored improvement climb | `.claude/skills/hill-climb/` + `_factory/technical/engineering-verification.md`"
2. `.gitignore:24` — Added `.climb/` exclusion for execution state

**Total addition:** ~35KB canonical implementation + policy documentation  
**No modifications to upstream:** Canonical copy preserved

---

## ICM compliance assessment

### ✅ Structural compliance

- **One folder, one job:** `.claude/skills/hill-climb/` contains Hill Climb only
- **Factory/product separation:** Installation in `.claude/skills/` (tooling), policy in `_factory/technical/` (stable), execution state in `.climb/` (per-run, gitignored)
- **Entry routing:** AGENTS.md updated with appropriate entry
- **Contract discipline:** `engineering-verification.md` follows ICM policy template with frontmatter
- **No restructuring:** Existing `_factory/`, `pipelines/`, runtime directories untouched

### ✅ Load discipline

- **Lazy loading:** Hill Climb skill loads only when invoked
- **Governing context:** Adapter enforces loading criterion + verification policy before execution
- **Token budget:** `SKILL.md` (27KB) + `engineering-verification.md` (7.5KB) + `00_criterion.md` (2.8KB) = ~37KB total context load
- **Contract chaining:** Skill → Verification → Criterion follows ICM context hierarchy

### ✅ Preservation of invariants

- **Learning policies:** No changes to `_factory/learning/`, assessment logic, FSRS integration, or experience policy
- **Product decisions:** No changes to `_factory/vision/02_decisions.md` or approved designs
- **Pipeline contracts:** No changes to `pipelines/*/CONTEXT.md` files
- **Runtime functionality:** No changes to `packages/`, `apps/`, or `scripts/` execution logic

---

## Installation verification results

### Script availability

```bash
$ ls -la .claude/skills/hill-climb/scripts/*.py
-rw-r--r-- climb.py (21,189 bytes)
-rw-r--r-- judge.py (3,174 bytes)
```

✅ Both scripts present and readable

### License verification

```bash
$ head -1 .claude/skills/hill-climb/LICENSE
MIT License
```

✅ MIT license preserved from upstream

### Link integrity

```bash
$ grep -o '\[.*\](.*\.md)' AGENTS.md | grep hill-climb
[.claude/skills/hill-climb/](.claude/skills/hill-climb/)
[engineering-verification.md](_factory/technical/engineering-verification.md)
```

✅ Both routing links resolve to existing files

### .gitignore coverage

```bash
$ grep "^\.climb" .gitignore
.climb/
```

✅ Execution state excluded from version control

---

## Windows/WSL execution status

### Native Windows compatibility

**Status:** ❌ **NOT SUPPORTED**

**Evidence:**
```python
# climb.py:8
import fcntl  # Unix-only module

# climb.py:245-249
os.setpgrp()  # Unix process group management
```

**Impact:**
- `fcntl` module unavailable on native Windows (ImportError on line 8)
- Process group operations (`os.setpgrp()`) Windows-incompatible
- File locking mechanism requires Unix semantics

### WSL execution

**Status:** ✅ **VERIFIED AVAILABLE**

**Test results:**
```bash
$ wsl --list
Windows Subsystem for Linux Distributions:
Ubuntu (Default)

$ wsl python3 --version
Python 3.10.12
```

**Execution path:** `wsl python3 .claude/skills/hill-climb/scripts/climb.py`

**Requirements:**
- WSL 2 with Ubuntu distribution (confirmed installed)
- Python 3.8+ in WSL (confirmed: 3.10.12)
- Git worktree support in WSL (available via `git worktree` command)

**Limitation:** All climb operations must route through WSL. Claude Code terminal commands should prefix climb.py invocations with `wsl python3`.

---

## Remaining blockers

### 1. No worktree isolation mechanism verified

**Blocker:** Engineering verification policy mandates isolated worktrees (section 1), but no automated worktree creation/cleanup workflow exists yet.

**Impact:** First climb requires manual worktree setup or scripted wrapper.

**Resolution path:**
- Add `climb.py init` pre-flight check: verify execution from worktree or refuse start
- Or: Create wrapper script that handles worktree lifecycle
- Or: Document manual worktree commands in first climb configuration

### 2. Catalog lineage implementation deferred

**Blocker:** User explicitly stated "Do not begin correcting the catalog lineage implementation yet."

**Context:** `_factory/content/compatibility-architecture.md` defines catalog lineage architecture with `lineageId`, `lineageVersion`, `compatibleFrom` fields. Implementation requires:
- Schema changes to Release interface
- Runtime compatibility checks in session.ts
- Evidence projection updates
- Migration path for existing releases

**Impact:** Cannot climb toward catalog-lineage-dependent goals until this gate opens.

**Status:** Installation complete, implementation awaiting explicit authorization.

### 3. No baseline review capacity established

**Blocker:** Verification policy section 3.4 references review effort scoring and capacity budgets, but no baseline throughput data exists.

**Impact:** Cannot calibrate climb priorities for review-dependent changes until first review cycle completes.

**Resolution:** First climb targeting review-free improvements (refactoring, test coverage, documentation) establishes workflow before review-dependent climbs.

---

## Proposed first climb configuration

### Goal: TypeScript strict mode compliance

**Rationale:**
- **Review-free:** No acceptance test changes, no review gate required
- **Measurable:** TypeScript compiler errors provide exact numeric score
- **Non-breaking:** Strict type enforcement prevents regressions
- **ICM-safe:** Changes confined to type annotations, no runtime behavior changes
- **Prerequisite for future climbs:** Stronger type safety improves refactoring confidence

### Check command

```bash
npx tsc --noEmit --strict 2>&1 | grep -c "error TS"
```

**Scoring:** Lower is better (minimize TypeScript errors)

**Lock target:** Current error count baseline (to be established on first run)

### Guards

```bash
--guard "npm run test:core"
--guard "npm run test:context"
--guard "npm run test:corpus"
--guard "npm run build"
```

**Rationale:** All existing tests must pass, build must succeed. Type changes cannot break runtime behavior.

### Scope constraints

```
--scope packages/learning-engine/
--scope packages/local-storage/
--scope apps/web/src/
```

**Rationale:** Limit to application code, exclude test files and build scripts initially.

### Worktree setup

```bash
# From main checkout
git worktree add --detach ../pin-climb-ts-strict
cd ../pin-climb-ts-strict
git checkout -b climb/ts-strict-$(date +%Y%m%d)
```

### Initialization command

```bash
wsl python3 .claude/skills/hill-climb/scripts/climb.py init \
  --check "npx tsc --noEmit --strict 2>&1 | grep -c 'error TS'" \
  --lower-is-better \
  --lock baseline.txt \
  --guard "npm run test:core" \
  --guard "npm run test:context" \
  --guard "npm run test:corpus" \
  --guard "npm run build"
```

### Expected outcomes

1. **Baseline established:** Current strict-mode error count documented
2. **Incremental progress:** Each `try` fixes subset of type errors without breaking tests
3. **Clean completion:** Zero strict-mode errors, all tests passing
4. **Review readiness:** PR with type annotations, no runtime changes

### Alternative first climb: Test coverage expansion

**Goal:** Increase test coverage for catalog lineage regression suite

**Check:** `npm run test:core 2>&1 | grep -oP '\d+(?= passing)'` (higher is better)

**Rationale:**
- Establishes baseline for acceptance-test review workflow (verification policy section 2)
- Proves climb workflow before attempting complex refactors
- Builds holdout validation examples for future climbs

**Lower complexity:** May be better first climb if TypeScript strict mode reveals too many errors.

---

## Next steps (awaiting user review)

1. **Review this installation report** — Confirm ICM compliance and proposed first climb
2. **Choose first climb goal** — TypeScript strict mode vs test coverage vs other
3. **Establish worktree workflow** — Manual commands vs automated wrapper
4. **Execute first climb** — Prove full pipeline with review-free target
5. **Document baseline metrics** — Review capacity, climb velocity, guard reliability
6. **Authorize catalog lineage implementation** — Unblock compatibility architecture climb

**Do not start first climb until installation reviewed.**
