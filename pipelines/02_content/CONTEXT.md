# 02_content — Content Production

One job: compile hand-authored source JSON from root `content/` into reviewed content. Three independent stages do the compiling, one per compiler family; each ends at its own check. They share no inputs or outputs, so they carry no numbers: run whichever has changed.

| Stage | Compiles | Reaches the runtime |
|---|---|---|
| [starter/](starter/CONTEXT.md) | starter bank | no: drafts only |
| [contexts/](contexts/CONTEXT.md) | context frame banks | no: drafts only |
| [practical/](practical/CONTEXT.md) | practical-v2 tasks | `practical-expansion.generated.ts`, which [../03_runtime/CONTEXT.md](../03_runtime/CONTEXT.md) builds; it appears only in the dev-only `?profile=legacy-expanded` preview |

Every check uses [references/review-checklist.md](references/review-checklist.md).

All commands run from the repository root. Node >=24; TypeScript 6.0.3, esbuild 0.28.2.

Only when the owner asks, never as part of these stages: `npm run content:corpus-informed`, `npm run audio:approve`.
