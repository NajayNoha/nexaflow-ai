-- Provider attempts are server-only. Failed attempts count against today's UTC quota.
create table public.sales_attempts (
  owner_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  fingerprint text not null,
  outcome text not null default 'reserved' check (outcome in ('reserved','failed','saved')),
  primary key(owner_id, day, fingerprint)
);
alter table public.sales_attempts enable row level security;
revoke all on public.sales_attempts from public, anon, authenticated;
grant select,insert,update on public.sales_attempts to service_role;
grant select,insert on public.automation_runs to service_role;

create function public.reserve_sales(p_owner uuid, p_key text, p_limit int)
returns text language plpgsql security invoker set search_path = '' as $$
declare today date;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_owner::text, 0));
  today := (clock_timestamp() at time zone 'UTC')::date;
  if exists(select from public.automation_runs where user_id=p_owner and module='sales'
      and ai_mode='live' and idempotency_key=p_key) then return 'duplicate'; end if;
  if exists(select from public.sales_attempts where owner_id=p_owner and day=today and fingerprint=p_key)
    then return 'attempted'; end if;
  if p_limit is null or p_limit not between 1 and 100 or
    (select count(*) from public.sales_attempts where owner_id=p_owner and day=today) >= p_limit
    then return 'limit'; end if;
  insert into public.sales_attempts(owner_id,day,fingerprint) values(p_owner,today,p_key);
  return to_char(today,'YYYY-MM-DD');
end $$;
revoke all on function public.reserve_sales(uuid,text,int) from public,anon,authenticated;
grant execute on function public.reserve_sales(uuid,text,int) to service_role;

-- Keep scored facts and evidence immutable during review, including via PostgREST.
create function public.guard_sales_review() returns trigger language plpgsql set search_path='' as $$
declare editable text[] := array['email_subject','email_draft','linkedin_draft'];
begin
  if old.module='sales' and (
    (new.result_json - editable) is distinct from (old.result_json - editable)
    or not (new.result_json ?& editable)
    or jsonb_typeof(new.result_json->'email_subject') <> 'string'
    or jsonb_typeof(new.result_json->'email_draft') <> 'string'
    or jsonb_typeof(new.result_json->'linkedin_draft') <> 'string'
    or length(new.result_json->>'email_subject') not between 1 and 200
    or length(new.result_json->>'email_draft') not between 1 and 2000
    or length(new.result_json->>'linkedin_draft') not between 1 and 1000
  ) then raise exception 'Invalid review'; end if;
  return new;
end $$;
create trigger guard_sales_review before update on public.automation_runs
for each row execute function public.guard_sales_review();
