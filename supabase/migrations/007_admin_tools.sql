-- =========================================================
-- BPO Connect: Migration 007
-- Admin tools: admin check, admin read access, review
-- functions and an audit log.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

-- ---------- 1. Is the logged-in person an admin? ----------

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------- 2. The audit log ----------
-- Every admin decision is written here by the functions below.
-- There are no insert, update or delete permissions, so nobody can
-- add, edit or remove entries directly.

create table public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null check (target_type in ('company', 'job')),
  target_id uuid not null,
  detail text,
  created_at timestamptz not null default now()
);

alter table public.admin_audit_log enable row level security;

revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;

create policy "Admins can read the audit log"
  on public.admin_audit_log
  for select
  to authenticated
  using (public.is_admin());

-- ---------- 3. Admins can read every company and job ----------

create policy "Admins can read all companies"
  on public.companies
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can read all jobs"
  on public.jobs
  for select
  to authenticated
  using (public.is_admin());

-- ---------- 4. Verify, reject or reset a company ----------

create function public.admin_set_company_status(
  p_company_id uuid,
  p_status text,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only an admin can do this.' using errcode = '42501';
  end if;

  if p_status not in ('pending', 'verified', 'rejected') then
    raise exception 'Invalid status.' using errcode = '22023';
  end if;

  if p_status = 'rejected'
     and (p_reason is null or char_length(btrim(p_reason)) < 5) then
    raise exception 'A reason is required when rejecting a company.'
      using errcode = '22023';
  end if;

  update public.companies
  set verification_status = p_status,
      verified_at = case when p_status = 'verified' then now() else null end,
      verified_by = case when p_status = 'verified' then auth.uid() else null end,
      rejection_reason = case
        when p_status = 'rejected' then left(btrim(p_reason), 500)
        else null
      end
  where id = p_company_id;

  if not found then
    raise exception 'Company not found.' using errcode = 'P0002';
  end if;

  insert into public.admin_audit_log (admin_id, action, target_type, target_id, detail)
  values (auth.uid(), 'company_' || p_status, 'company', p_company_id, left(btrim(p_reason), 500));
end;
$$;

revoke all on function public.admin_set_company_status(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_set_company_status(uuid, text, text)
  to authenticated;

-- ---------- 5. Publish or reject a job ----------

create function public.admin_review_job(
  p_job_id uuid,
  p_decision text,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_job record;
begin
  if not public.is_admin() then
    raise exception 'Only an admin can do this.' using errcode = '42501';
  end if;

  if p_decision not in ('publish', 'reject') then
    raise exception 'Invalid decision.' using errcode = '22023';
  end if;

  select j.status, c.verification_status as company_status
    into current_job
    from public.jobs j
    join public.companies c on c.id = j.company_id
    where j.id = p_job_id
    for update of j;

  if not found then
    raise exception 'Job not found.' using errcode = 'P0002';
  end if;

  if p_decision = 'publish' then
    if current_job.status <> 'pending_review' then
      raise exception 'Only a job that is waiting for review can be published.'
        using errcode = '22023';
    end if;

    if current_job.company_status = 'rejected' then
      raise exception 'This company was not approved, so its jobs cannot be published.'
        using errcode = '22023';
    end if;

    update public.jobs
    set status = 'published',
        published_at = now(),
        reviewed_by = auth.uid(),
        rejection_reason = null
    where id = p_job_id;
  else
    if p_reason is null or char_length(btrim(p_reason)) < 5 then
      raise exception 'A reason is required when rejecting a job.'
        using errcode = '22023';
    end if;

    if current_job.status not in ('pending_review', 'published') then
      raise exception 'Only a job that is waiting for review or live can be rejected.'
        using errcode = '22023';
    end if;

    update public.jobs
    set status = 'rejected',
        published_at = null,
        reviewed_by = auth.uid(),
        rejection_reason = left(btrim(p_reason), 500)
    where id = p_job_id;
  end if;

  insert into public.admin_audit_log (admin_id, action, target_type, target_id, detail)
  values (auth.uid(), 'job_' || p_decision, 'job', p_job_id, left(btrim(p_reason), 500));
end;
$$;

revoke all on function public.admin_review_job(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_review_job(uuid, text, text)
  to authenticated;