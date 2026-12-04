# Database schema and migration contract

Version 1.0 | 2026-12-04 | Implementation baseline

## Logical schema
Use UUIDs or stable content IDs as appropriate; all content entities include version/release and approval. Tables:
- `corpus_sources`, `corpus_snapshots`, `lexeme_counts`, `coverage_reports` (internal provenance and aggregates).
- `lexemes`, `senses`, `pronunciations`, `grammar_patterns`, `language_edges`, `sentence_families`, `sentences`, `sentence_tokens`, `dialogues`, `passages`, `exercise_items`, `audio_assets`, `content_releases`, `content_packs`.
- `profiles`, `devices`, `settings`, `sessions`, `answer_events`, `review_cards` (derived), `learner_evidence` (derived), `assessment_attempts`, `exposures`, `sync_cursor`.
- `review_records`, `generation_jobs`, `rights_records`, `audit_logs` (restricted).

## Example SQL skeleton (not deployed migration)
```sql
create table public.answer_events (
 id uuid primary key,
 profile_id uuid not null references auth.users(id) on delete cascade,
 device_id uuid not null,
 device_seq bigint not null check (device_seq > 0),
 session_id uuid not null,
 item_id text not null,
 item_version text not null,
 release_id text not null,
 occurred_at timestamptz not null,
 received_at timestamptz not null default now(),
 payload jsonb not null,
 unique(profile_id,device_id,device_seq)
);
alter table public.answer_events enable row level security;
create policy read_own_events on public.answer_events for select
 using (auth.uid() = profile_id);
-- Insert through validated RPC; no client update/delete policy.
```
Add validated foreign keys including `(profile_id,device_id)` and session ownership; server assigns receipt and effective time, monotonic cursor and schema validation. RPC security definer only with explicit ownership check, fixed search_path and least privilege. Privacy deletion controlled server operation. RLS tests for cross-account reads/writes and unauthenticated clients. Public content views expose only approved public licenses; research bank excluded from ordinary packs.

## Local model
IndexedDB stores events, outbox, cursor, sessions, exposures, content manifest, cached derived state and preferences partitioned by profile. Audio in Cache Storage/native files. Single transaction for attempt+cursor+outbox. SQLite implementation same domain adapter. Versioned backup with checksum, schema version, profile intent, dry-run validation; export no auth secrets. Restore idempotent; refuse unsupported schema without data loss. Browser quota/eviction warnings and backup offered.

## Migrations
Forward-only migrations with tested rollback/recovery plan; schema version adapters for old events; content references stable and versioned. Never silently reinterpret past assessment items. Test clean install, upgrade, backup/restore, account deletion, concurrent device sync. No production schema currently deployed.
