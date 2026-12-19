-- Enforce the existing application transition matrix at the database boundary.
-- Assignment, enquiry, ATR submission and review remain in their dedicated RPCs.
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
  v_gro_transition boolean;
  v_mpdo_transition boolean;
begin
  if auth.uid() is null or not public.can_access_grievance(p_grievance_id) then
    raise exception 'Not authorized to update this grievance.' using errcode = '42501';
  end if;

  select * into v_grievance from public.grievances where id = p_grievance_id for update;
  if not found then
    raise exception 'Grievance not found.' using errcode = 'P0002';
  end if;
  v_previous_status := v_grievance.status;

  v_gro_transition := (v_previous_status = 'assigned' and p_new_status = 'under_review')
    or (v_previous_status = 'under_review' and p_new_status in ('awaiting_clarification', 'action_in_progress'))
    or (v_previous_status = 'awaiting_clarification' and p_new_status = 'under_review')
    or (v_previous_status = 'returned_for_action' and p_new_status = 'action_in_progress');
  v_mpdo_transition := v_previous_status not in ('closed', 'transferred', 'escalated')
    and p_new_status in ('transferred', 'escalated');

  if not v_gro_transition and not v_mpdo_transition then
    raise exception 'Invalid grievance status transition.' using errcode = 'P0001';
  end if;
  -- Access via a different role must not confer this role's powers on an
  -- otherwise out-of-scope grievance (for example, secretary + GRO).
  if (v_gro_transition and not coalesce((public.has_role('departmental_gro') and
       (v_grievance.assigned_gro_id = auth.uid() or
        v_grievance.department_id = public.current_user_department_id())), false))
     or (v_mpdo_transition and not coalesce((public.has_role('mpdo') and
       v_grievance.mandal_id = public.current_user_mandal_id()), false)) then
    raise exception 'Not authorized for this transition.' using errcode = '42501';
  end if;
  if (p_new_status = 'awaiting_clarification'
      or v_previous_status = 'awaiting_clarification'
      or v_mpdo_transition) and btrim(coalesce(p_description, '')) = '' then
    raise exception 'A description is required.' using errcode = 'P0001';
  end if;
  if v_mpdo_transition and btrim(coalesce(p_metadata->>'destination', '')) = '' then
    raise exception 'A destination authority is required.' using errcode = 'P0001';
  end if;

  update public.grievances set status = p_new_status where id = p_grievance_id
    returning * into v_grievance;
  insert into public.activity_logs (grievance_id, actor_id, action_type, previous_status, new_status, description, metadata)
    values (p_grievance_id, auth.uid(), 'status_change', v_previous_status, p_new_status,
            p_description, coalesce(p_metadata, '{}'::jsonb));
  return v_grievance;
end;
$$;

revoke execute on function public.update_grievance_status(uuid, public.grievance_status, text, jsonb) from public, anon;
grant execute on function public.update_grievance_status(uuid, public.grievance_status, text, jsonb) to authenticated, service_role;
