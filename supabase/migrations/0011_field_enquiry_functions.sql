-- =============================================================================
-- PrajaSetu — 0011: field enquiry assignment + field visit submission
-- =============================================================================
-- Following the pattern established in 0010_workflow_functions.sql: both
-- functions are SECURITY DEFINER (grievances/field_enquiries have no direct
-- UPDATE policy broad enough for this), perform their own authorization
-- checks, and pair every mutation with the matching activity_logs entry in
-- one transaction. SQLSTATEs are set deliberately so API code can map them:
--   42501 (insufficient_privilege) -> not authorized
--   P0002 (no_data_found)          -> referenced row not found
--   P0001 (raise_exception)        -> business-rule validation failure
--
-- Creating a field enquiry is the one way `under_review -> field_enquiry_
-- assigned` happens (see src/lib/workflow/transitions.ts, which
-- deliberately excludes it from the generic transition endpoint because it
-- always requires a real field_enquiries row, not a bare status change).
-- Submitting the field visit is likewise the one way `field_enquiry_
-- assigned -> action_in_progress` happens.
-- =============================================================================

create or replace function public.create_field_enquiry(
  p_grievance_id uuid,
  p_assigned_officer_id uuid,
  p_instructions text default null
)
returns public.field_enquiries
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grievance public.grievances;
  v_field_enquiry public.field_enquiries;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not (public.has_role('departmental_gro') or public.has_role('mpdo')) then
    raise exception 'Only a GRO or MPDO may assign a field enquiry.' using errcode = '42501';
  end if;

  if not public.can_access_grievance(p_grievance_id) then
    raise exception 'Not authorized to access this grievance.' using errcode = '42501';
  end if;

  select * into v_grievance from public.grievances where id = p_grievance_id for update;
  if not found then
    raise exception 'Grievance % not found.', p_grievance_id using errcode = 'P0002';
  end if;

  if v_grievance.status <> 'under_review' then
    raise exception 'A field enquiry can only be assigned while a grievance is under review (current status: %).',
      v_grievance.status using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = p_assigned_officer_id and is_active and 'panchayat_secretary' = any(roles)
  ) then
    raise exception 'The assigned officer must be an active Panchayat Secretary.' using errcode = 'P0001';
  end if;

  insert into public.field_enquiries (grievance_id, assigned_officer_id, assigned_by, instructions)
  values (p_grievance_id, p_assigned_officer_id, auth.uid(), p_instructions)
  returning * into v_field_enquiry;

  update public.grievances set status = 'field_enquiry_assigned' where id = p_grievance_id;

  insert into public.activity_logs (
    grievance_id, actor_id, action_type, previous_status, new_status, description, metadata
  ) values (
    p_grievance_id,
    auth.uid(),
    'field_enquiry_assigned',
    'under_review',
    'field_enquiry_assigned',
    p_instructions,
    jsonb_build_object('assigned_officer_id', p_assigned_officer_id, 'field_enquiry_id', v_field_enquiry.id)
  );

  return v_field_enquiry;
end;
$$;

comment on function public.create_field_enquiry is
  'Atomically assigns a field enquiry to a Panchayat Secretary and advances the grievance to field_enquiry_assigned.';

-- =============================================================================
create or replace function public.submit_field_visit(
  p_field_enquiry_id uuid,
  p_visit_date date,
  p_observations_te text,
  p_observations_en text default null,
  p_citizen_participation text default null,
  p_cause_identified text default null,
  p_action_recommended text default null,
  p_follow_up_required boolean default false
)
returns public.field_visits
language plpgsql
security definer
set search_path = public
as $$
declare
  v_field_enquiry public.field_enquiries;
  v_grievance public.grievances;
  v_field_visit public.field_visits;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not public.has_role('panchayat_secretary') then
    raise exception 'Only a Panchayat Secretary may submit a field visit.' using errcode = '42501';
  end if;

  select * into v_field_enquiry from public.field_enquiries where id = p_field_enquiry_id for update;
  if not found then
    raise exception 'Field enquiry % not found.', p_field_enquiry_id using errcode = 'P0002';
  end if;

  if v_field_enquiry.assigned_officer_id <> auth.uid() then
    raise exception 'You are not the officer assigned to this field enquiry.' using errcode = '42501';
  end if;

  if v_field_enquiry.status not in ('assigned', 'in_progress') then
    raise exception 'This field enquiry is already %.', v_field_enquiry.status using errcode = 'P0001';
  end if;

  if btrim(coalesce(p_observations_te, '')) = '' then
    raise exception 'Observations are required.' using errcode = 'P0001';
  end if;

  insert into public.field_visits (
    field_enquiry_id, visited_by, visit_date, observations_te, observations_en,
    citizen_participation, cause_identified, action_recommended, follow_up_required
  ) values (
    p_field_enquiry_id, auth.uid(), p_visit_date, p_observations_te, p_observations_en,
    p_citizen_participation, p_cause_identified, p_action_recommended, p_follow_up_required
  )
  returning * into v_field_visit;

  update public.field_enquiries set status = 'submitted' where id = p_field_enquiry_id;

  select * into v_grievance from public.grievances where id = v_field_enquiry.grievance_id for update;

  if v_grievance.status = 'field_enquiry_assigned' then
    update public.grievances set status = 'action_in_progress' where id = v_grievance.id;
  end if;

  insert into public.activity_logs (
    grievance_id, actor_id, action_type, previous_status, new_status, description, metadata
  ) values (
    v_field_enquiry.grievance_id,
    auth.uid(),
    'field_visit_submitted',
    v_grievance.status,
    case when v_grievance.status = 'field_enquiry_assigned' then 'action_in_progress' else v_grievance.status end,
    p_observations_te,
    jsonb_build_object('field_enquiry_id', p_field_enquiry_id, 'field_visit_id', v_field_visit.id)
  );

  return v_field_visit;
end;
$$;

comment on function public.submit_field_visit is
  'Atomically records a field visit, marks its field enquiry submitted, and advances the grievance from field_enquiry_assigned to action_in_progress.';
