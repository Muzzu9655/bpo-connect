-- =========================================================
-- BPO Connect: Migration 008
-- Reporting suspicious jobs, with admin review.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

-- ---------- 1. The job_reports table ----------

create table public.job_reports (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null
    references public.jobs (id) on delete cascade,
  reporter_id uuid not null
    references public.profiles (id) on delete cascade,

  -- Written by the reporter
  reason text not null
    check (reason in (
      'asks_for_money', 'fake_company', 'salary_mismatch',
      'off_platform', 'inappropriate', 'other'
    )),
  details text
    check (char_length(details) <= 1000),

  -- Controlled by the database and admins only
  status text not null default 'open'
    check (status in ('open', 'resolved', 'dismissed')),
  job_title text,
  company_name text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,

  created_at timestamptz not null default now(),

  -- One report per person per job
  constraint job_reports_one_per_job unique (job_id, reporter_id),

  -- "Other" must come with an explanation
  constraint job_reports_other_needs_details check (
    reason <> 'other'
    or (details is not null and char_length(btrim(details)) >= 10)
  )
);

create index job_reports_job_id_idx on public.job_reports (job_id);
create index job_reports_status_idx on public.job_reports (status, created_at);
create index job_reports_reporter_idx on public.job_reports (reporter_id, created_at);

-- ---------- 2. Turn on Row Level Security ----------

alter table public.job_reports enable row level security;

-- ---------- 3. Table permissions (the first lock) ----------
-- Visitors who are not logged in get nothing.
-- On insert, a user can send only the job, themselves, a reason and details.
-- Nobody can update or delete reports directly.

revoke all on public.job_reports from anon, authenticated;

grant select on public.job_reports to authenticated;

grant insert (job_id, reporter_id, reason, details)
  on public.job_reports to authenticated;

-- ---------- 4. Row policies (the second lock) ----------

-- Only admins can read reports. Reporters cannot read anything,
-- so nobody can see who reported a job.
create policy "Admins can read all reports"
  on public.job_reports
  for select
  to authenticated
  using (public.is_admin());

-- A report can be sent only as yourself, only with a job seeker account,
-- and only about a live job that is not a demo.
create policy "Candidates can report live jobs"
  on public.job_reports
  for insert
  to authenticated
  with check (
    (select auth.uid()) = reporter_id
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.role = 'candidate'
    )
    and exists (
      select 1 from public.public_jobs pj
      where pj.id = job_reports.job_id
        and pj.is_demo = false
    )
  );

-- ---------- 5. Rules on every new report (the third lock) ----------
-- Copies the job title and company name, sets the status to open,
-- and stops one person sending more than 10 reports in a day.

create function public.job_reports_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent integer;
begin
  select count(*) into recent
  from public.job_reports
  where reporter_id = new.reporter_id
    and created_at > now() - interval '24 hours';

  if recent >= 10 then
    raise exception 'report_limit' using errcode = 'P0001';
  end if;

  select j.title, c.name
    into new.job_title, new.company_name
    from public.jobs j
    join public.companies c on c.id = j.company_id
    where j.id = new.job_id;

  new.status := 'open';
  new.reviewed_by := null;
  new.reviewed_at := null;

  return new;
end;
$$;

revoke all on function public.job_reports_before_insert()
  from public, anon, authenticated;

create trigger job_reports_before_insert
  before insert on public.job_reports
  for each row execute function public.job_reports_before_insert();

-- ---------- 6. "Have I already reported this job?" ----------
-- Reporters cannot read the reports table, so the job page asks this
-- small function instead. It only ever answers about the caller.

create function public.has_reported_job(p_job_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.job_reports
    where job_id = p_job_id
      and reporter_id = (select auth.uid())
  );
$$;

revoke all on function public.has_reported_job(uuid)
  from public, anon, authenticated;
grant execute on function public.has_reported_job(uuid) to authenticated;

-- ---------- 7. Let the audit log record report decisions ----------
-- The audit log only accepted "company" and "job" so far.

do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.admin_audit_log'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%target_type%'
  loop
    execute format(
      'alter table public.admin_audit_log drop constraint %I',
      c.conname
    );
  end loop;
end $$;

alter table public.admin_audit_log
  add constraint admin_audit_log_target_type_check
  check (target_type in ('company', 'job', 'report'));

-- ---------- 8. Admins close a report ----------
-- "resolve" means the report was valid and the admin dealt with it.
-- "dismiss" means the report was not valid.

create function public.admin_resolve_report(
  p_report_id uuid,
  p_decision text,
  p_note text default null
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

  if p_decision not in ('resolve', 'dismiss') then
    raise exception 'Invalid decision.' using errcode = '22023';
  end if;

  update public.job_reports
  set status = case when p_decision = 'resolve' then 'resolved' else 'dismissed' end,
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_report_id
    and status = 'open';

  if not found then
    raise exception 'This report was not found, or it has already been reviewed.'
      using errcode = 'P0002';
  end if;

  insert into public.admin_audit_log (admin_id, action, target_type, target_id, detail)
  values (auth.uid(), 'report_' || p_decision, 'report', p_report_id, left(btrim(p_note), 500));
end;
$$;

revoke all on function public.admin_resolve_report(uuid, text, text)
  from public, anon, authenticated;
grant execute on function public.admin_resolve_report(uuid, text, text)
  to authenticated;