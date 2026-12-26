create table public.demo_bookings (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 contact_alias text not null check(contact_alias in ('Demo A','Demo B','Demo C')),
 purpose text not null check(purpose in ('website','automation','support')),
 starts_at timestamptz not null check(starts_at in ('2027-01-11 10:00:00+00','2027-01-11 14:00:00+00','2027-01-12 10:00:00+00')),
 status text not null default 'confirmed' check(status='confirmed'),
 source text not null default 'simulated_text' check(source='simulated_text'),
 created_at timestamptz not null default now(),
 unique(user_id,starts_at)
);
alter table public.demo_bookings enable row level security;
revoke all on public.demo_bookings from anon, authenticated, public;
grant select on public.demo_bookings to authenticated;
grant select,insert on public.demo_bookings to service_role;
create policy booking_owner on public.demo_bookings for select to authenticated using(user_id=(select auth.uid()));
