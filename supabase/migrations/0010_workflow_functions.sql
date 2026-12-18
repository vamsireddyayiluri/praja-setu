-- =============================================================================
-- PrajaSetu — 0010: workflow functions (fix + assignment RPC)
-- =============================================================================
-- Fix: public.update_grievance_status() was declared SECURITY INVOKER, but
-- `grievances` intentionally has no direct UPDATE policy for ordinary users
-- (all mutations are meant to go through vetted functions, not raw table
-- UPDATE — see 0003_grievances.sql). Run as the invoking user, its UPDATE
-- therefore matched zero rows and silently did nothing while still logging
-- an activity_logs entry, which would have hidden real failures. It is
-- redefined here as SECURITY DEFINER, keeping its existing manual
-- authorization check as the real gatekeeper, with `search_path` pinned for
-- safety and specific SQLSTATEs so API code can map errors precisely:
--   42501 (insufficient_privilege) -> not authorized
--   P0002 (no_data_found)          -> grievance not found
--   P0001 (raise_exception)        -> business-rule validation failure
--
-- Two light guards are added at the database layer (no-op transitions and
-- leaving the terminal `closed` status are rejected) as defense in depth.
-- The full per-transition role/required-field matrix in
-- WORKFLOW_AND_STATE_MODEL.md is enforced in the application layer
-- (src/lib/workflow/transitions.ts), which every API route funnels through.
--
-- Also adds public.assign_grievance(), the transaction-safe counterpart for
-- assignment/reassignment: it writes the grievance_assignments history row,
-- updates the grievance's assigned_gro_id/department_id (and advances
-- status from `registered` to `assigned` on first assignment only), and
-- appends one activity_logs entry — all in a single transaction.
-- =============================================================================

create or replace function public.update_grievance_status(
  p_grievance_id uuid,
  p_new_status public.grievance_status,
  p_description text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns public.grievances
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grievance public.grievances;
  v_previous_status public.grievance_status;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not public.can_access_grievance(p_grievance_id) then
    raise exception 'Not authorized to update this grievance.' using errcode = '42501';
  end if;

  select * into v_grievance from public.grievances where id = p_grievance_id for update;
  if not found then
    raise exception 'Grievance % not found.', p_grievance_id using errcode = 'P0002';
  end if;

  v_previous_status := v_grievance.status;

  if v_previous_status = p_new_status then
    raise exception 'Grievance is already in status %.', p_new_status using errcode = 'P0001';
  end if;

  if v_previous_status = 'closed' then
    raise exception 'Reopening a closed grievance requires a separate, explicit operation.'
      using errcode = 'P0001';
  end if;

  update public.grievances
    set status = p_new_status
    where id = p_grievance_id
    returning * into v_grievance;

  insert into public.activity_logs (
    grievance_id, actor_id, action_type, previous_status, new_status, description, metadata
  ) values (
    p_grievance_id, auth.uid(), 'status_change', v_previous_status, p_new_status, p_description, p_metadata
  );

  return v_grievance;
end;
$$;

comment on function public.update_grievance_status is
  'Atomically updates a grievance status and appends the corresponding activity_logs entry. SECURITY DEFINER: grievances has no direct UPDATE policy, so mutation is only possible through vetted functions like this one.';

-- =============================================================================
-- Assignment / reassignment
-- =============================================================================
create or replace function public.assign_grievance(
  p_grievance_id uuid,
  p_assigned_to uuid,
  p_department_id uuid default null,
  p_reason text default null
)
returns public.grievances
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grievance public.grievances;
  v_old_status public.grievance_status;
  v_old_department_id uuid;
  v_new_status public.grievance_status;
  v_is_reassignment boolean;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not public.has_role('mpdo') then
    raise exception 'Only an MPDO may assign or reassign a grievance.' using errcode = '42501';
  end if;

  if not public.can_access_grievance(p_grievance_id) then
    raise exception 'Not authorized to access this grievance.' using errcode = '42501';
  end if;

  select * into v_grievance from public.grievances where id = p_grievance_id for update;
  if not found then
    raise exception 'Grievance % not found.', p_grievance_id using errcode = 'P0002';
  end if;

  if v_grievance.mandal_id is distinct from public.current_user_mandal_id() then
    raise exception 'Not authorized to assign grievances outside your mandal.' using errcode = '42501';
  end if;

  if v_grievance.status in ('closed', 'transferred', 'escalated') then
    raise exception 'Cannot assign a grievance in status %.', v_grievance.status using errcode = 'P0001';
  end if;

  if not exists (
    select 1 from public.profiles
    where id = p_assigned_to and is_active and 'departmental_gro' = any(roles)
  ) then
    raise exception 'The assigned officer must be an active Departmental GRO.' using errcode = 'P0001';
  end if;

  v_old_status := v_grievance.status;
  v_old_department_id := v_grievance.department_id;
  v_is_reassignment := v_grievance.assigned_gro_id is not null;

  if v_is_reassignment and (p_reason is null or btrim(p_reason) = '') then
    raise exception 'A reason is required when reassigning a grievance.' using errcode = 'P0001';
  end if;

  insert into public.grievance_assignments (grievance_id, assigned_by, assigned_to, department_id, reason)
  values (p_grievance_id, auth.uid(), p_assigned_to, coalesce(p_department_id, v_old_department_id), p_reason);

  v_new_status := case when v_old_status = 'registered' then 'assigned'::public.grievance_status else v_old_status end;

  update public.grievances
    set assigned_gro_id = p_assigned_to,
        department_id = coalesce(p_department_id, v_old_department_id)
    where id = p_grievance_id;

  if v_new_status is distinct from v_old_status then
    update public.grievances set status = v_new_status where id = p_grievance_id;
  end if;

  select * into v_grievance from public.grievances where id = p_grievance_id;

  insert into public.activity_logs (
    grievance_id, actor_id, action_type, previous_status, new_status, description, metadata
  ) values (
    p_grievance_id,
    auth.uid(),
    case when v_is_reassignment then 'reassigned' else 'assigned' end,
    v_old_status,
    v_new_status,
    p_reason,
    jsonb_build_object(
      'assigned_to', p_assigned_to,
      'department_id', coalesce(p_department_id, v_old_department_id)
    )
  );

  return v_grievance;
end;
$$;

comment on function public.assign_grievance is
  'Atomically assigns/reassigns a grievance to a Departmental GRO, recording grievance_assignments + activity_logs, and advances status from registered to assigned on first assignment.';
