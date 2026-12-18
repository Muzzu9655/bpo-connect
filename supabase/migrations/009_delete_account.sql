-- =========================================================
-- BPO Connect: Migration 009
-- Lets a logged-in person delete their own account and data.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  caller_role text;
  my_company uuid;
begin
  if caller is null then
    raise exception 'Not logged in.' using errcode = '42501';
  end if;

  select role into caller_role
  from public.profiles
  where id = caller;

  -- Admin accounts are never deleted from the website
  if caller_role = 'admin' then
    raise exception 'admin_cannot_delete' using errcode = 'P0001';
  end if;

  -- An employer cannot leave while candidates are still affected
  if caller_role = 'employer' then
    select id into my_company
    from public.companies
    where owner_id = caller;

    if my_company is not null then
      if exists (
        select 1 from public.jobs
        where company_id = my_company and status = 'published'
      ) then
        raise exception 'employer_has_live_jobs' using errcode = 'P0001';
      end if;

      if exists (
        select 1
        from public.applications a
        join public.jobs j on j.id = a.job_id
        where j.company_id = my_company
          and a.status in ('applied', 'reviewing', 'shortlisted', 'interview')
      ) then
        raise exception 'employer_has_open_applications' using errcode = 'P0001';
      end if;
    end if;
  end if;

  -- Deleting the login account also deletes the profile, company, jobs
  -- and applications that belong to it.
  delete from auth.users where id = caller;
end;
$$;

revoke all on function public.delete_my_account()
  from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;