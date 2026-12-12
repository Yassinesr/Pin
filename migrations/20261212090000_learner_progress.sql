-- Preserve an account's practice when the learner changes devices.
create table public.learner_progress (
  owner_id text primary key references auth."user"(id) on delete cascade,
  version integer not null check (version > 0),
  write_id uuid not null,
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object' and snapshot @> '{"schema":1}'::jsonb
    and octet_length(snapshot::text) <= 10000000
  )
);
alter table public.learner_progress enable row level security;
create policy learner_owns_progress on public.learner_progress
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
revoke all on public.learner_progress from public, anon, authenticated;

create function public.pin_read_progress(account text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('version', p.version, 'snapshot', p.snapshot)
  from public.learner_progress p
  where p.owner_id = account and p.owner_id = (select auth.uid())
$$;

create function public.pin_save_progress(
  account text, base_version integer, operation uuid, progress jsonb
) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  learner text := auth.uid();
  saved_version integer;
begin
  if learner is null or learner is distinct from account then
    raise exception 'Invalid learner account' using errcode = '42501';
  end if;
  if base_version = 0 then
    insert into public.learner_progress(owner_id, version, write_id, snapshot)
    values (learner, 1, operation, progress)
    on conflict (owner_id) do nothing
    returning version into saved_version;
  else
    update public.learner_progress
    set version = version + 1, write_id = operation, snapshot = progress
    where owner_id = learner and version = base_version and write_id <> operation
    returning version into saved_version;
  end if;
  if saved_version is null then
    -- The same request can be retried if the first response was lost.
    select version into saved_version from public.learner_progress
      where owner_id = learner and write_id = operation;
  end if;
  return saved_version;
end;
$$;

revoke all on function public.pin_read_progress(text) from public, anon, authenticated;
revoke all on function public.pin_save_progress(text, integer, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.pin_read_progress(text) to authenticated;
grant execute on function public.pin_save_progress(text, integer, uuid, jsonb) to authenticated;
