# Infrastructure setup runbook

No services have been created or paid for. Stack proposed; owner approves before activation. Use owner-controlled project email, MFA and recovery codes, least-privilege agent tokens. Never share secrets in chat or git.

| Service | Register / docs | First action |
|---|---|---|
| GitHub | https://github.com/signup | Private repo, protected main, Actions, owner-controlled access |
| Cloudflare | https://dash.cloudflare.com/sign-up | Static staging deployment, restricted preview, separate R2 buckets |
| Supabase | https://supabase.com/dashboard | Dev/staging project, Singapore candidate, migrations/RLS, Auth callbacks |
| ElevenLabs | https://elevenlabs.io/pricing/api | Confirm commercial license, generation budget, scoped API key, 50-item benchmark |
| Resend | https://resend.com/signup | Verified sending domain and SMTP for external email auth |
| Domain | https://www.cloudflare.com/products/registrar/ | Check availability, trademark, renewal; purchase only after owner approval |
| Sentry | https://sentry.io/signup/ | Later, redact PII and answer payloads |
| Apple/Google | https://developer.apple.com/programs/ / https://play.google.com/console/ | Later, after PWA and native capability checks |

## Smoke tests
1. Create private repo and CI with test-only data; no secrets in history. Deploy minimal static app to staging.
2. Provision local Supabase stack and isolated staging project. Apply migrations, RLS and test accounts; verify email redirects, recovery, deletion.
3. R2 write token restricted to staging bucket; approved test assets readable with correct CORS and range requests. Never expose write key.
4. From intended development network (including mainland China if relevant), test cold load, auth, database RPC, audio download and reconnect sync; record p50/p95 latency, error rate, region and network conditions. Do not assume access.
5. Store API keys in local secret manager/CI environments, set spending caps/alerts where supported. Verify backup and restore. Free Supabase projects may pause for inactivity; review before public release.
6. Review official pricing and plan limits before purchase: https://supabase.com/pricing ; https://developers.cloudflare.com/workers/platform/pricing/ ; https://developers.cloudflare.com/r2/pricing/ ; https://elevenlabs.io/pricing/api ; https://resend.com/pricing . Use free development tiers if adequate; generation and domain are separate costs. No fixed vendor price guaranteed.

## Release checklist
Separate environments, RLS, audit, content rights, privacy policy, account deletion, accessibility, license compliance, owner release approval. iOS builds require suitable Apple tooling; verify native plugins and store policies before enrollment.

## Sequencing revision
Account setup and staging are optional parallel activities, not prerequisites for local development. See 17 and 22. No cloud mutations or paid services are required for initial local learning. Supabase plugin reported installed; project access and local Codex MCP authentication have not been verified. Cloudflare/ElevenLabs integration not verified.
