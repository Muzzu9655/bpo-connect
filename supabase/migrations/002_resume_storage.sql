-- =========================================================
-- BPO Connect: Migration 002
-- Private storage for candidate resumes.
-- Run this ONCE in the Supabase SQL Editor.
-- =========================================================

-- ---------- 1. The private bucket ----------
-- public = false means files can never be opened by a plain web address.
-- Only PDFs up to 2 MB are accepted (2097152 bytes).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 2097152, array['application/pdf'])
on conflict (id) do nothing;

-- ---------- 2. Storage rules ----------
-- Each candidate may only touch ONE file: <their user id>/resume.pdf
-- Nobody else can read, replace or delete it.

create policy "Users can read their own resume"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'resumes'
    and name = (select auth.uid())::text || '/resume.pdf'
  );

create policy "Users can upload their own resume"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'resumes'
    and name = (select auth.uid())::text || '/resume.pdf'
  );

create policy "Users can replace their own resume"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'resumes'
    and name = (select auth.uid())::text || '/resume.pdf'
  )
  with check (
    bucket_id = 'resumes'
    and name = (select auth.uid())::text || '/resume.pdf'
  );

create policy "Users can delete their own resume"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'resumes'
    and name = (select auth.uid())::text || '/resume.pdf'
  );

-- ---------- 3. Protect the resume_path column ----------
-- Users can edit resume_path on their own profile, so we make sure it can
-- only ever be empty or point at their OWN resume file.

alter table public.profiles
  add constraint profiles_resume_path_check
  check (resume_path is null or resume_path = id::text || '/resume.pdf');