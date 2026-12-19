-- =========================================================
-- BPO Connect: Migration 011
-- Records when a person agreed to the Terms and Privacy Policy.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

-- ---------- 1. Two new columns on profiles ----------
-- Users cannot edit these. Column permissions on profiles are listed one
-- by one, and these columns are not on the list.

alter table public.profiles
  add column terms_accepted_at timestamptz,
  add column terms_version text
    check (terms_version is null or char_length(terms_version) <= 40);

-- ---------- 2. Save consent when an account is created ----------
-- Same function as migration 001, with the consent step added.
-- Accounts created without consent (for example from the Supabase
-- dashboard) still work. They simply have no consent record.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text;
  consented boolean;
begin
  requested_role := coalesce(new.raw_user_meta_data ->> 'role', 'candidate');

  if requested_role not in ('candidate', 'employer') then
    requested_role := 'candidate';
  end if;

  consented :=
    coalesce(new.raw_user_meta_data ->> 'consent_accepted', '') = 'true';

  insert into public.profiles (
    id, role, email, full_name, terms_accepted_at, terms_version
  )
  values (
    new.id,
    requested_role,
    new.email,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    case when consented then now() end,
    case
      when consented
        then left(nullif(new.raw_user_meta_data ->> 'terms_version', ''), 40)
    end
  );

  return new;
end;
$$;