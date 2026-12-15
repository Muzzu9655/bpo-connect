-- =========================================================
-- BPO Connect: Migration 004
-- Jobs table, approval rules, and the public job view.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

-- ---------- 1. The jobs table ----------

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null
    references public.companies (id) on delete cascade,

  -- Details the employer fills in
  title text not null
    check (char_length(title) between 3 and 150),
  description text not null
    check (char_length(description) between 20 and 5000),
  process_type text not null
    check (process_type in (
      'voice', 'non_voice', 'chat_email', 'technical_support', 'back_office'
    )),
  market_type text not null
    check (market_type in ('domestic', 'international')),
  location text not null
    check (char_length(location) between 2 and 100),
  experience_required text not null
    check (experience_required in (
      'fresher', 'under_1_year', '1_to_3_years', '3_to_5_years', 'over_5_years'
    )),
  openings integer not null default 1
    check (openings between 1 and 1000),

  -- Salary is required: monthly, in rupees
  salary_min integer not null check (salary_min >= 5000),
  salary_max integer not null check (salary_max <= 500000),
  salary_note text check (char_length(salary_note) <= 300),

  -- Approval workflow
  status text not null default 'draft'
    check (status in (
      'draft', 'pending_review', 'published', 'rejected', 'closed'
    )),

  -- Controlled by admins or the project owner only
  is_demo boolean not null default false,
  published_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  rejection_reason text check (char_length(rejection_reason) <= 500),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint jobs_salary_range_check check (salary_max >= salary_min)
);

create index jobs_company_id_idx on public.jobs (company_id);

create index jobs_published_idx
  on public.jobs (published_at desc)
  where status = 'published';

-- ---------- 2. Turn on Row Level Security ----------

alter table public.jobs enable row level security;

-- ---------- 3. Table permissions (the first lock) ----------
-- Visitors who are not logged in get nothing on this table.
-- The admin-only columns (is_demo, published_at, reviewed_by,
-- rejection_reason) are not in the insert or update lists.

revoke all on public.jobs from anon, authenticated;

grant select on public.jobs to authenticated;
grant delete on public.jobs to authenticated;

grant insert (
  company_id, title, description, process_type, market_type, location,
  experience_required, openings, salary_min, salary_max, salary_note, status
) on public.jobs to authenticated;

grant update (
  title, description, process_type, market_type, location,
  experience_required, openings, salary_min, salary_max, salary_note, status
) on public.jobs to authenticated;

-- ---------- 4. Row policies (the second lock) ----------
-- An employer works only with jobs that belong to their own company.

create policy "Employers can read their own jobs"
  on public.jobs
  for select
  to authenticated
  using (
    exists (
      select 1 from public.companies c
      where c.id = jobs.company_id
        and c.owner_id = (select auth.uid())
    )
  );

create policy "Employers can create jobs for their own company"
  on public.jobs
  for insert
  to authenticated
  with check (
    status in ('draft', 'pending_review')
    and exists (
      select 1 from public.companies c
      where c.id = jobs.company_id
        and c.owner_id = (select auth.uid())
    )
  );

create policy "Employers can update their own jobs"
  on public.jobs
  for update
  to authenticated
  using (
    exists (
      select 1 from public.companies c
      where c.id = jobs.company_id
        and c.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.companies c
      where c.id = jobs.company_id
        and c.owner_id = (select auth.uid())
    )
  );

create policy "Employers can delete their own draft jobs"
  on public.jobs
  for delete
  to authenticated
  using (
    status = 'draft'
    and exists (
      select 1 from public.companies c
      where c.id = jobs.company_id
        and c.owner_id = (select auth.uid())
    )
  );

-- ---------- 5. The approval rules (the third lock) ----------
-- Runs before every insert or update. Employers can never publish or
-- reject a job. Admins (Phase 5) and changes made directly in the Supabase
-- dashboard are not restricted.

create function public.enforce_job_rules()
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
       new.location, new.experience_required, new.openings,
       new.salary_min, new.salary_max, new.salary_note
     ) is distinct from (
       old.title, old.description, old.process_type, old.market_type,
       old.location, old.experience_required, old.openings,
       old.salary_min, old.salary_max, old.salary_note
     )
  then
    new.status := 'pending_review';
    new.published_at := null;
  end if;

  return new;
end;
$$;

create trigger jobs_enforce_rules
  before insert or update on public.jobs
  for each row execute function public.enforce_job_rules();

-- Keep updated_at correct (function created in migration 001)
create trigger jobs_set_updated_at
  before update on public.jobs
  for each row execute function public.set_updated_at();

-- ---------- 6. The public job view ----------
-- This is what visitors and candidates will read. It contains only
-- published jobs and only safe company details: no HR email or phone.
-- It deliberately runs with the owner's permissions so the public can
-- read it even though they cannot read the companies table.

create view public.public_jobs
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
  (c.verification_status = 'verified') as company_verified
from public.jobs j
join public.companies c on c.id = j.company_id
where j.status = 'published'
  and c.verification_status <> 'rejected';

revoke all on public.public_jobs from anon, authenticated;
grant select on public.public_jobs to anon, authenticated;