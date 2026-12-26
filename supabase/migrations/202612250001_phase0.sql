-- Phase 0: authenticated fixture runs. Apply to a development Supabase project.
-- Do not use this project to store private prospect or payment data.
create table if not exists public.automation_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  module text not null check (module in ('sales','support','documents','knowledge','payments','voice')),
  status text not null check (status in ('queued','running','needs_review','succeeded','failed','approved','rejected')),
  ai_mode text not null check (ai_mode in ('fixture','live')),
  workflow_mode text not null check (workflow_mode in ('direct','n8n')),
  data_mode text not null check (data_mode in ('synthetic','simulated','user_authorized')),
  input_json jsonb not null,
  result_json jsonb not null,
  idempotency_key text not null check (length(idempotency_key) between 1 and 128),
  created_at timestamptz not null default now(),
  finished_at timestamptz not null,
  unique(user_id,module,idempotency_key)
);
create index if not exists automation_runs_owner_created on public.automation_runs(user_id,created_at desc);
alter table public.automation_runs enable row level security;
revoke all on public.automation_runs from anon, authenticated;
grant select,insert on public.automation_runs to authenticated;
grant update(status,result_json) on public.automation_runs to authenticated;
create policy "read own runs" on public.automation_runs for select to authenticated using ((select auth.uid())=user_id);
create policy "insert own runs" on public.automation_runs for insert to authenticated with check ((select auth.uid())=user_id and ai_mode='fixture' and workflow_mode='direct' and data_mode='synthetic' and status='needs_review' and module='sales');
create policy "review own runs" on public.automation_runs for update to authenticated using ((select auth.uid())=user_id and status='needs_review') with check ((select auth.uid())=user_id and status in ('approved','rejected'));
-- Production hardening: use narrowly-scoped RPCs/privileged validated write interfaces
-- and transactionally enforced usage quotas before enabling paid or live operations.
