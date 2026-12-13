-- =========================================================
-- BPO Connect: Migration 001
-- Creates the profiles table, its security rules,
-- and the automatic profile creation on signup.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

-- ---------- 1. The profiles table ----------
-- One row per user. The id is the same id Supabase Auth gives the user.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'candidate'
    check (role in ('candidate', 'employer', 'admin')),
  email text,
  full_name text check (char_length(full_name) <= 100),
  phone text check (char_length(phone) <= 20),
  city text check (char_length(city) <= 100),
  experience_level text
    check (experience_level in (
      'fresher', 'under_1_year', '1_to_3_years', '3_to_5_years', 'over_5_years'
    )),
  preferred_process text
    check (preferred_process in (
      'voice', 'non_voice', 'chat_email', 'technical_support', 'back_office'
    )),
  resume_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- 2. Turn on Row Level Security ----------
-- With RLS on, nobody can read or change a row unless a policy allows it.

alter table public.profiles enable row level security;

-- ---------- 3. Table permissions (the first lock) ----------
-- Start by removing all access, then give back only what is needed.
-- Visitors who are not logged in get nothing.
-- Logged-in users can read, and can update ONLY the columns listed below.
-- The role, email and id columns are not listed, so no user can change them.

revoke all on public.profiles from anon, authenticated;

grant select on public.profiles to authenticated;

grant update (
  full_name, phone, city, experience_level, preferred_process, resume_path
) on public.profiles to authenticated;

-- ---------- 4. Row policies (the second lock) ----------
-- A user can only see and edit their OWN row.

create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------- 5. Create a profile automatically at signup ----------
-- The signup form can ask for 'candidate' or 'employer'.
-- Anything else, including 'admin', becomes 'candidate'.
-- Admins can only be created by you, directly in the database.

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'candidate');

  if requested_role not in ('candidate', 'employer') then
    requested_role := 'candidate';
  end if;

  insert into public.profiles (id, role, email, full_name)
  values (
    new.id,
    requested_role,
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name', '')
  );

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 6. Keep updated_at correct ----------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();