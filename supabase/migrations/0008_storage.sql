-- =============================================================================
-- PrajaSetu — 0008: private evidence storage bucket and access policies
-- =============================================================================
-- Evidence files are stored under a path of the form
-- "<grievance_id>/<filename>" inside the private "grievance-evidence"
-- bucket, so storage access can be scoped using the same
-- public.can_access_grievance() helper used for the relational tables.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'grievance-evidence',
  'grievance-evidence',
  false,
  10485760, -- 10 MB
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do nothing;

create policy grievance_evidence_select on storage.objects for select to authenticated
  using (
    bucket_id = 'grievance-evidence'
    and public.can_access_grievance((storage.foldername(name))[1]::uuid)
  );

create policy grievance_evidence_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'grievance-evidence'
    and public.can_access_grievance((storage.foldername(name))[1]::uuid)
  );

-- No update/delete policy: uploaded evidence cannot be modified or removed
-- by ordinary users once stored, matching the append-only evidence trail.
