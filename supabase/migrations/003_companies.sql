-- =========================================================
-- BPO Connect: Migration 003
-- Companies table, with security rules so employers cannot
-- verify themselves.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

-- ---------- 1. The companies table ----------
-- owner_id links the company to the employer's profile.
-- "unique" means one company per employer account (for now).

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique
    references public.profiles (id) on delete cascade,

  -- Details the employer fills in
  name text not null
    check (char_length(name) between 2 and 150),
  location text not null
    check (char_length(location) between 2 and 200),
  website text
    check (
      website is null
      or (char_length(website) <= 200 and website ~* '^https?://')
    ),
  description text
    check (char_length(description) <= 2000),
  hr_name text
    check (char_length(hr_name) <= 100),
  hr_email text
    check (char_length(hr_email) <= 254),
  hr_phone text
    check (char_length(hr_phone) <= 20),

  -- Controlled by admins only. Employers cannot write these columns.
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'verified', 'rejected')),
  verified_at timestamptz,
  verified_by uuid references public.profiles (id) on delete set null,
  rejection_reason text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- 2. Turn on Row Level Security ----------

alter table public.companies enable row level security;

-- ---------- 3. Table permissions (the first lock) ----------
-- Remove all access, then give back only what employers need.
-- Visitors who are not logged in get nothing.
-- The verification columns are NOT in the insert or update lists,
-- so no employer can ever set them.

revoke all on public.companies from anon, authenticated;

grant select on public.companies to authenticated;

grant insert (
  owner_id, name, location, website, description,
  hr_name, hr_email, hr_phone
) on public.companies to authenticated;

grant update (
  name, location, website, description,
  hr_name, hr_email, hr_phone
) on public.companies to authenticated;

-- ---------- 4. Row policies (the second lock) ----------

-- An employer can see only their own company.
create policy "Employers can read their own company"
  on public.companies
  for select
  to authenticated
  using ((select auth.uid()) = owner_id);

-- Only accounts with the employer role can create a company, and only
-- one that is owned by themselves.
create policy "Employers can create their own company"
  on public.companies
  for insert
  to authenticated
  with check (
    (select auth.uid()) = owner_id
    and exists (
      select 1 from public.profiles
      where id = (select auth.uid())
        and role = 'employer'
    )
  );

-- An employer can edit only their own company.
create policy "Employers can update their own company"
  on public.companies
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- ---------- 5. Verification resets if the identity changes ----------
-- If a verified company changes its name or location, it goes back to
-- "pending" until an admin reviews it again.

create function public.reset_verification_on_company_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.verification_status = 'verified'
     and (
       new.name is distinct from old.name
       or new.location is distinct from old.location
     )
     and coalesce(
       (select role from public.profiles where id = (select auth.uid())),
       ''
     ) <> 'admin'
  then
    new.verification_status := 'pending';
    new.verified_at := null;
    new.verified_by := null;
  end if;

  return new;
end;
$$;

create trigger companies_reset_verification
  before update on public.companies
  for each row execute function public.reset_verification_on_company_change();

-- ---------- 6. Keep updated_at correct ----------
-- Uses the function created in migration 001.

create trigger companies_set_updated_at
  before update on public.companies
  for each row execute function public.set_updated_at();