create table public.invoices (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
 mode text not null check (mode in ('fixture','live')),
 origin text not null check (origin in ('pdf','text')),
 original jsonb not null,
 details jsonb not null,
 status text not null default 'needs_review' check (status in ('needs_review','approved','rejected')),
 subtotal_minor bigint, tax_minor bigint, total_minor bigint,
 errors jsonb not null,
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 unique(user_id,mode,fingerprint),
 check(status <> 'approved' or (
   subtotal_minor is not null and tax_minor is not null and total_minor is not null
   and subtotal_minor>=0 and tax_minor>=0 and subtotal_minor+tax_minor=total_minor
   and errors='[]'::jsonb and reviewed_at is not null))
);
create index invoice_history on public.invoices(user_id,created_at desc);
alter table public.invoices enable row level security;
revoke all on public.invoices from public,anon,authenticated;
grant select on public.invoices to authenticated;
grant select,insert,update on public.invoices to service_role;
create policy invoice_owner on public.invoices for select to authenticated using ((select auth.uid())=user_id);
