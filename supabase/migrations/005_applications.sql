-- =========================================================
-- BPO Connect: Migration 005
-- Applications table, status rules, and employer access to the
-- resumes of their own applicants.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

-- ---------- 1. The applications table ----------

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null
    references public.jobs (id) on delete cascade,
  candidate_id uuid not null
    references public.profiles (id) on delete cascade,

  -- Written by the candidate
  cover_note text
    check (char_length(cover_note) <= 1000),

  -- Controlled by the employer (a candidate can only withdraw)
  status text not null default 'applied'
    check (status in (
      'applied', 'reviewing', 'shortlisted', 'interview',
      'hired', 'rejected', 'withdrawn'
    )),

  -- Copied from the candidate's profile by the database at apply time.
  -- Nobody can write these columns directly.
  applicant_name text not null,
  applicant_email text,
  applicant_phone text,
  applicant_city text,
  applicant_experience text,
  applicant_process text,
  applicant_has_resume boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- One application per candidate per job
  constraint applications_one_per_job unique (job_id, candidate_id)
);

create index applications_job_id_idx on public.applications (job_id);
create index applications_candidate_id_idx on public.applications (candidate_id);

-- ---------- 2. Turn on Row Level Security ----------

alter table public.applications enable row level security;

-- ---------- 3. Table permissions (the first lock) ----------
-- Visitors who are not logged in get nothing.
-- On insert, a user can send only the job, themselves, and a cover note.
-- On update, the only column that can change is the status.
-- Nobody gets delete: a candidate withdraws instead.

revoke all on public.applications from anon, authenticated;

grant select on public.applications to authenticated;

grant insert (job_id, candidate_id, cover_note)
  on public.applications to authenticated;

grant update (status) on public.applications to authenticated;

-- ---------- 4. Row policies (the second lock) ----------

create policy "Candidates can read their own applications"
  on public.applications
  for select
  to authenticated
  using ((select auth.uid()) = candidate_id);

create policy "Employers can read applications to their own jobs"
  on public.applications
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.jobs j
      join public.companies c on c.id = j.company_id
      where j.id = applications.job_id
        and c.owner_id = (select auth.uid())
    )
  );

-- A candidate can apply only as themselves, only with a candidate account,
-- and only to a live job that is not a demo.
create policy "Candidates can apply to live jobs"
  on public.applications
  for insert
  to authenticated
  with check (
    (select auth.uid()) = candidate_id
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'candidate'
    )
    and exists (
      select 1 from public.public_jobs pj
      where pj.id = applications.job_id
        and pj.is_demo = false
    )
  );

create policy "Candidates can update their own applications"
  on public.applications
  for update
  to authenticated
  using ((select auth.uid()) = candidate_id)
  with check ((select auth.uid()) = candidate_id);

create policy "Employers can update applications to their own jobs"
  on public.applications
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.jobs j
      join public.companies c on c.id = j.company_id
      where j.id = applications.job_id
        and c.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1
      from public.jobs j
      join public.companies c on c.id = j.company_id
      where j.id = applications.job_id
        and c.owner_id = (select auth.uid())
    )
  );

-- ---------- 5. The status and snapshot rules (the third lock) ----------
-- On insert: copies the applicant details from the profile, and refuses
-- the application if the profile has no name or phone number.
-- On update: a candidate may only withdraw; an employer may only use the
-- employer statuses. Admins and the Supabase dashboard are not restricted.

create function public.applications_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_role text;
  prof record;
begin
  if tg_op = 'INSERT' then
    select full_name, email, phone, city, experience_level,
           preferred_process, resume_path
      into prof
      from public.profiles
      where id = new.candidate_id;

    if prof.full_name is null
       or char_length(btrim(prof.full_name)) < 2
       or prof.phone is null then
      raise exception 'profile_incomplete' using errcode = 'P0001';
    end if;

    new.status := 'applied';
    new.applicant_name := prof.full_name;
    new.applicant_email := prof.email;
    new.applicant_phone := prof.phone;
    new.applicant_city := prof.city;
    new.applicant_experience := prof.experience_level;
    new.applicant_process := prof.preferred_process;
    new.applicant_has_resume := prof.resume_path is not null;

    return new;
  end if;

  -- From here on, this is an update.

  -- A change made in the Supabase dashboard has no logged-in user
  if caller is null then
    return new;
  end if;

  select role into caller_role
  from public.profiles
  where id = caller;

  if caller_role = 'admin' then
    return new;
  end if;

  if new.status is not distinct from old.status then
    return new;
  end if;

  -- The candidate who applied
  if caller = old.candidate_id then
    if new.status <> 'withdrawn' then
      raise exception 'Only the employer can change the status of an application.'
        using errcode = '42501';
    end if;

    if old.status in ('hired', 'rejected', 'withdrawn') then
      raise exception 'This application can no longer be withdrawn.'
        using errcode = '42501';
    end if;

    return new;
  end if;

  -- Otherwise it is the employer who owns the job
  -- (the row policy has already checked that).
  if new.status not in (
    'reviewing', 'shortlisted', 'interview', 'hired', 'rejected'
  ) then
    raise exception 'Employers can only set reviewing, shortlisted, interview, hired or rejected.'
      using errcode = '42501';
  end if;

  if old.status = 'withdrawn' then
    raise exception 'The candidate has withdrawn this application.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.applications_before_write()
  from public, anon, authenticated;

create trigger applications_before_write
  before insert or update on public.applications
  for each row execute function public.applications_before_write();

-- Keep updated_at correct (function created in migration 001)
create trigger applications_set_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

-- ---------- 6. Employers can open their applicants' resumes ----------
-- Only for a candidate who applied to one of the employer's own jobs,
-- who has not withdrawn, and only that candidate's resume file.

create policy "Employers can read resumes of their applicants"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and exists (
      select 1
      from public.applications a
      join public.jobs j on j.id = a.job_id
      join public.companies c on c.id = j.company_id
      where c.owner_id = (select auth.uid())
        and a.status <> 'withdrawn'
        and a.applicant_has_resume
        and objects.name = a.candidate_id::text || '/resume.pdf'
    )
  );