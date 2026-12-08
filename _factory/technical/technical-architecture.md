# Technical architecture and infrastructure

Version 1.0 | 2026-12-04 | Implementation baseline

## Proposed stack (pending owner infrastructure confirmation)
TypeScript monorepo, React/Vite, Tailwind/Radix or equivalent accessible primitives, PWA first, Capacitor for Android/iOS later; PostgreSQL/Supabase Auth, IndexedDB/Dexie web, SQLite native adapter pending plugin tests; Cloudflare Workers static assets, R2 content/audio, Resend SMTP, GitHub Actions, Vitest/Playwright, Python corpus/audio tooling. FSRS pinned library. No graph DB, live AI inference or dedicated server required. Keep domain code framework-independent. Official refs: https://developers.cloudflare.com/workers/static-assets/ ; https://supabase.com/docs ; https://capacitorjs.com/docs ; https://developers.cloudflare.com/r2/ .

```mermaid
flowchart LR
 UI[React web and Capacitor] --> CORE[Pure learning engine]
 CORE --> LOCAL[Local storage adapter]
 LOCAL <-->|Idempotent event sync| API[Supabase Auth and RPC]
 API --> DB[Postgres RLS]
 CONTENT[Reviewed content pipeline] --> R2[Versioned assets in R2]
 R2 --> UI
 CONTENT --> DB
```

## Synchronization protocol
Local transaction commits answer + session cursor + outbox entry. Upload authenticated batch with stable UUID, per-device sequence and content version; server validates profile ownership, idempotency, schema and duplicate collision. Server assigns monotonic sync cursor (per account serialized transaction) and receipt time; client pulls after acknowledged cursor, transactionally inserts missing events, then advances cursor. Paginate until caught up. Canonical deterministic replay uses normalized effective timestamp (clamp unreasonable clock skew using stored server policy), device ID and sequence then event ID, preserving within-device ordering (per-device effective time nondecreasing); server persists normalization version. On late events recompute affected learner states and FSRS cards. Offline provisional ordering may differ; surface sync status, not lost work. Never merge snapshots last-writer-wins. Preferences use versioned explicit conflict rules (server revision, deterministic tie); preserve separate active sessions on each device, allow explicit selection. Deduplicate retries; account migration transactional, with owner confirmation. Test concurrent upload, interrupted pull, out-of-order events, clock skew, schema migration, signout, deletion.

## Deployment
Development local + test DB; staging restricted and separate; production only approved commits. GitHub PR checks types, lint, validator, test suite, secret scan, browser tests. Manual owner approval for production. Web build only public Supabase URL/publishable key, R2 public read endpoint; admin and generation secrets server/pipeline only. RLS deny by default, service-role never client. Signed private access if needed; public approved content only if rights allow. CSP, HTTPS, auth redirects allowlisted, rate limits, backup restore checks, dependency pins, minimal telemetry, error-report redaction. Public user policy/legal review before launch.

## Setup sequence
Read [infrastructure runbook](../../INFRASTRUCTURE_SETUP.md). Provision account ownership first, test mainland-China connectivity if relevant, select region after measurements (Singapore candidate). No services provisioned yet. Do not hardwire domain until purchase and trademark check. Cloudflare static requests and worker limits: https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ ; Supabase free project pausing: https://supabase.com/docs/guides/platform/free-project-pausing .

## Core-first sequencing
The local app, typed engine, reviewed original starter items, local storage and local pre-generated audio do not require cloud accounts or network access. Hosted auth/sync, R2 delivery and staging are parallel optional integrations until local vertical slice is stable. Current apps/web is a dependency-light TypeScript development harness using tsc, not a React/Vite production app; proposed production stack unchanged. Do not activate paid services or deploy without owner authorization.
