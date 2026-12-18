-- =============================================================================
-- PrajaSetu — 0012: fix can_access_grievance for assigned field enquiries
-- =============================================================================
-- Bug found via scripts/verify-field-enquiry.mjs: public.can_access_grievance()
-- granted a Panchayat Secretary access only when the grievance's
-- gram_panchayat_id matched their own static profile scope. Nothing
-- enforced that match at assignment time (public.create_field_enquiry()
-- only checks that the assignee is an active Panchayat Secretary), so a
-- GRO/MPDO could validly assign a Secretary to a grievance outside their
-- default GP — after which the assigned Secretary could not even SELECT
-- the grievance, their own field_enquiries row, or its activity_logs,
-- because every one of those policies is built on can_access_grievance().
--
-- PRODUCT_REQUIREMENTS.md describes Panchayat Secretary access as
-- "relevant assigned village work" — i.e. access should follow the actual
-- assignment, not only a static GP scope. This redefines
-- can_access_grievance() so a Panchayat Secretary also has access when
-- they are the assigned_officer_id on any field_enquiries row for that
-- grievance, in addition to the existing GP-scope path. Deliberately not
-- fixed by *restricting* assignment to same-GP officers instead: the
-- product docs (RESEARCH_AND_REAL_WORLD_PROCESS.md section 6) warn against
-- assuming rigid boundaries ("Do not assume that every drain belongs to
-- the Gram Panchayat"), so cross-GP assignment should remain possible.
-- =============================================================================

create or replace function public.can_access_grievance(_grievance_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.grievances g
    where g.id = _grievance_id
      and (
        (public.has_role('mpdo') and g.mandal_id = public.current_user_mandal_id())
        or (public.has_role('departmental_gro')
            and (g.assigned_gro_id = auth.uid() or g.department_id = public.current_user_department_id()))
        or (public.has_role('panchayat_secretary')
            and (
              g.gram_panchayat_id = public.current_user_gram_panchayat_id()
              or exists (
                select 1 from public.field_enquiries fe
                where fe.grievance_id = g.id and fe.assigned_officer_id = auth.uid()
              )
            ))
        or (public.has_role('reviewer')
            and (public.current_user_mandal_id() is null or g.mandal_id = public.current_user_mandal_id()))
      )
  );
$$;

comment on function public.can_access_grievance is
  'Central authorization check reused by every grievance-scoped table. A Panchayat Secretary has access via their default gram panchayat scope OR via being the assigned officer on one of the grievance''s field enquiries.';
