# Hill Climb - Upstream Source

**Repository:** https://github.com/Bil0000/Hill-Climb  
**Pinned commit:** 84b95909383379d4a84ad02ecadf928aba6b3b9b  
**Installed:** 2026-12-07  
**License:** MIT (see LICENSE file)

## Modifications

- Removed Codex judge support from `judge.py` to support Claude Code only
- Removed hardcoded model tier names from `SKILL.md` and `checks.md`
- Claude is now the only supported judge for subjective scoring

## Routing

The skill is invoked via `.claude/skills/hill-climb/SKILL.md`. The root `AGENTS.md` routing table (line 20) directs Hill Climb tasks to load this skill alongside `_factory/technical/engineering-verification.md` and the governing criterion.
