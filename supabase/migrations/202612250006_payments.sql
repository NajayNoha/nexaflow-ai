create table public.payment_incidents (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 event jsonb not null,
 external_event_id text generated always as (event->>'event_id') stored not null,
 severity text not null check(severity in ('critical','high','medium','low','none')),
 mode text not null check(mode='local'),
 first_check smallint not null check(first_check in (0,1)),
 status text not null check(status in ('needs_review','reviewed','escalated','no_action')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 unique(user_id,external_event_id),
 check(external_event_id ~ '^SIM-[A-P]{16}$'),
 check((severity='none')=(status='no_action')),
 check(severity<>'critical' or status<>'reviewed'),
 check((status in ('reviewed','escalated'))=(reviewed_at is not null))
);
create index payments_by_owner on public.payment_incidents(user_id,created_at desc);
alter table public.payment_incidents enable row level security;
revoke all on public.payment_incidents from anon, authenticated, public;
grant select on public.payment_incidents to authenticated;
grant select,insert,update on public.payment_incidents to service_role;
create policy payment_owner on public.payment_incidents for select to authenticated using(user_id=(select auth.uid()));
