-- =========================================================
-- BPO Connect: Migration 010
-- Adds a city to every job, so the site works across India.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

-- ---------- 1. The new column ----------
-- Existing jobs are test jobs from Bengaluru, so they start there.

alter table public.jobs add column city text;

update public.jobs set city = 'bengaluru' where city is null;

alter table public.jobs alter column city set not null;

-- A city code is lowercase letters and hyphens, for example "hyderabad".
-- The list of allowed cities lives in the website code.
alter table public.jobs
  add constraint jobs_city_format check (city ~ '^[a-z][a-z-]{1,39}$');

create index jobs_city_published_idx
  on public.jobs (city, published_at desc)
  where status = 'published';

-- ---------- 2. Let employers set the city ----------
-- Column permissions are listed one by one, so the new column needs them too.

grant insert (city) on public.jobs to authenticated;
grant update (city) on public.jobs to authenticated;

-- ---------- 3. Changing the city of a live job needs a new review ----------
-- Same rule as migration 004, with city added to the checked fields.

create or replace function public.enforce_job_rules()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_is_admin boolean := false;
begin
  -- No logged-in user means a change made in the Supabase dashboard
  if caller is null then
    return new;
  end if;

  select (role = 'admin') into caller_is_admin
  from public.profiles
  where id = caller;

  if coalesce(caller_is_admin, false) then
    return new;
  end if;

  -- New jobs can only start as a draft or be submitted for review
  if tg_op = 'INSERT' then
    if new.status not in ('draft', 'pending_review') then
      raise exception 'A new job must start as a draft or pending review.'
        using errcode = '42501';
    end if;
    return new;
  end if;

  -- Status changes: employers may only use draft, pending review or closed,
  -- and a live job can only be closed.
  if new.status is distinct from old.status then
    if new.status not in ('draft', 'pending_review', 'closed') then
      raise exception 'Only an admin can publish or reject a job.'
        using errcode = '42501';
    end if;

    if old.status = 'published' and new.status <> 'closed' then
      raise exception 'A live job can only be closed.'
        using errcode = '42501';
    end if;
  end if;

  -- Editing a live job sends it back for review
  if old.status = 'published'
     and new.status = 'published'
     and (
       new.title, new.description, new.process_type, new.market_type,
       new.location, new.city, new.experience_required, new.openings,
       new.salary_min, new.salary_max, new.salary_note
     ) is distinct from (
       old.title, old.description, old.process_type, old.market_type,
       old.location, old.city, old.experience_required, old.openings,
       old.salary_min, old.salary_max, old.salary_note
     )
  then
    new.status := 'pending_review';
    new.published_at := null;
  end if;

  return new;
end;
$$;

-- ---------- 4. Show the city in the public job view ----------
-- A view can only gain columns at the end, so city goes last.

create or replace view public.public_jobs
with (security_invoker = false)
as
select
  j.id,
  j.title,
  j.description,
  j.process_type,
  j.market_type,
  j.location,
  j.experience_required,
  j.openings,
  j.salary_min,
  j.salary_max,
  j.salary_note,
  j.is_demo,
  j.published_at,
  c.name as company_name,
  (c.verification_status = 'verified') as company_verified,
  j.city
from public.jobs j
join public.companies c on c.id = j.company_id
where j.status = 'published'
  and c.verification_status <> 'rejected';

revoke all on public.public_jobs from anon, authenticated;
grant select on public.public_jobs to anon, authenticated;