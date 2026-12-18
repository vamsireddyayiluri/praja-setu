-- =============================================================================
-- PrajaSetu — 0013: ATR submission + grievance summary update functions
-- =============================================================================
-- Following the established pattern: SECURITY DEFINER with explicit checks
-- (grievances has no direct UPDATE policy), paired activity_logs entry in
-- the same transaction, and deliberate SQLSTATEs:
--   42501 (insufficient_privilege) -> not authorized
--   P0002 (no_data_found)          -> referenced row not found
--   P0001 (raise_exception)        -> business-rule validation failure
--
-- Creating and editing a *draft* ATR does not need a function: the existing
-- atr_reports_insert / atr_reports_update RLS policies are sufficient
-- (see 0007_functions_and_rls.sql) since no grievance status change is
-- involved until submission. Submitting is the one action that must be
-- atomic with advancing the grievance to `atr_submitted`.
-- =============================================================================

create or replace function public.submit_atr_report(p_atr_report_id uuid)
returns public.atr_reports
language plpgsql
security definer
set search_path = public
as $$
declare
  v_atr public.atr_reports;
  v_grievance public.grievances;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not public.has_role('departmental_gro') then
    raise exception 'Only a Departmental GRO may submit an ATR.' using errcode = '42501';
  end if;

  select * into v_atr from public.atr_reports where id = p_atr_report_id for update;
  if not found then
    raise exception 'ATR report % not found.', p_atr_report_id using errcode = 'P0002';
  end if;

  if v_atr.prepared_by <> auth.uid() then
    raise exception 'You did not prepare this ATR.' using errcode = '42501';
  end if;

  if v_atr.status <> 'draft' then
    raise exception 'This ATR has already been submitted.' using errcode = 'P0001';
  end if;

  if btrim(coalesce(v_atr.actions_taken_te, '')) = '' or btrim(coalesce(v_atr.resolution_outcome_te, '')) = '' then
    raise exception 'The ATR must describe the actions taken and the resolution outcome before submission.'
      using errcode = 'P0001';
  end if;

  select * into v_grievance from public.grievances where id = v_atr.grievance_id for update;
  if not found then
    raise exception 'Grievance % not found.', v_atr.grievance_id using errcode = 'P0002';
  end if;

  if v_grievance.status not in ('action_in_progress', 'returned_for_action') then
    raise exception 'An ATR can only be submitted while a grievance is action_in_progress or returned_for_action (current status: %).',
      v_grievance.status using errcode = 'P0001';
  end if;

  update public.atr_reports
    set status = 'submitted', submitted_at = now()
    where id = p_atr_report_id
    returning * into v_atr;

  update public.grievances set status = 'atr_submitted' where id = v_grievance.id;

  insert into public.activity_logs (
    grievance_id, actor_id, action_type, previous_status, new_status, description, metadata
  ) values (
    v_grievance.id,
    auth.uid(),
    'atr_submitted',
    v_grievance.status,
    'atr_submitted',
    v_atr.resolution_outcome_te,
    jsonb_build_object('atr_report_id', v_atr.id)
  );

  return v_atr;
end;
$$;

comment on function public.submit_atr_report is
  'Atomically marks a draft ATR as submitted and advances its grievance to atr_submitted.';

-- =============================================================================
create or replace function public.update_grievance_summary(
  p_grievance_id uuid,
  p_summary_te text,
  p_summary_en text default null
)
returns public.grievances
language plpgsql
security definer
set search_path = public
as $$
declare
  v_grievance public.grievances;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not (public.has_role('departmental_gro') or public.has_role('mpdo')) then
    raise exception 'Only a GRO or MPDO may update the grievance summary.' using errcode = '42501';
  end if;

  if not public.can_access_grievance(p_grievance_id) then
    raise exception 'Not authorized to access this grievance.' using errcode = '42501';
  end if;

  update public.grievances
    set summary_te = p_summary_te, summary_en = p_summary_en
    where id = p_grievance_id
    returning * into v_grievance;

  if not found then
    raise exception 'Grievance % not found.', p_grievance_id using errcode = 'P0002';
  end if;

  insert into public.activity_logs (grievance_id, actor_id, action_type, description)
  values (p_grievance_id, auth.uid(), 'summary_updated', p_summary_en);

  return v_grievance;
end;
$$;

comment on function public.update_grievance_summary is
  'Saves an officer-reviewed petition summary (e.g. an AI draft the officer confirmed) separately from the immutable original complaint text.';
