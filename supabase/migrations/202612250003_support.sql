create table public.workflow_jobs (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 module text not null check(module in ('sales','support')),
 mode text not null check(mode in ('fixture','live')),
 workflow text not null check(workflow in ('direct','n8n')),
 fingerprint text not null,
 input jsonb not null,
 result jsonb,
 status text not null default 'queued' check(status in ('queued','running','processed','needs_review','approved','rejected','failed')),
 branch text,
 created timestamptz not null default now(),
 unique(user_id,module,mode,workflow,fingerprint)
);
alter table public.workflow_jobs enable row level security;
revoke all on public.workflow_jobs from public,anon,authenticated;
grant select,insert,update on public.workflow_jobs to service_role;
grant select on public.workflow_jobs to authenticated;
create policy "owner job history" on public.workflow_jobs for select to authenticated using ((select auth.uid())=user_id);
create index jobs_history on public.workflow_jobs(user_id,created desc);
