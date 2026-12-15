-- =========================================================
-- BPO Connect: Migration 006
-- Saves the job title and company name on each application,
-- so they stay visible even after a job is closed.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

alter table public.applications
  add column job_title text,
  add column company_name text;

-- Same function as migration 005, with one new step on insert:
-- copy the job title and company name from the public job view.
create or replace function public.applications_before_write()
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

    select pj.title, pj.company_name
      into new.job_title, new.company_name
      from public.public_jobs pj
      where pj.id = new.job_id;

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