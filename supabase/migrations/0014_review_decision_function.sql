-- =============================================================================
-- PrajaSetu — 0014: review decision function
-- =============================================================================
-- review_decisions already has direct INSERT support via RLS
-- (review_decisions_insert in 0007_functions_and_rls.sql), and its CHECK
-- constraints (0005_actions_atr_review.sql) already enforce "reason
-- required unless approved" and "destination required for transfer/
-- escalate" at the table level. A function is still needed because
-- recording the decision must be atomic with advancing the grievance's
-- status, which (like every other mutation) requires SECURITY DEFINER
-- since grievances has no direct UPDATE policy.
--
-- Status mapping (see WORKFLOW_AND_STATE_MODEL.md section 6): the
-- grievance_status enum has no distinct "rejected" value — the workflow
-- document's own transition table only models atr_submitted -> closed
-- (approve) and atr_submitted -> returned_for_action (return). Rejecting
-- the proposed closure has the same practical effect as returning it: the
-- GRO must act again. "rejected" and "returned_for_action" review
-- decisions therefore both move the grievance to returned_for_action,
-- distinguished only by the decision type and reason recorded.
--
-- SQLSTATEs, as elsewhere: 42501 not authorized, P0002 not found,
-- P0001 business-rule validation failure.
-- =============================================================================

create or replace function public.record_review_decision(
  p_atr_report_id uuid,
  p_decision public.review_decision_type,
  p_reason text default null,
  p_destination_authority text default null
)
returns public.review_decisions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_atr public.atr_reports;
  v_grievance public.grievances;
  v_review_decision public.review_decisions;
  v_old_status public.grievance_status;
  v_new_status public.grievance_status;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  if not public.has_role('reviewer') then
    raise exception 'Only an authorised reviewer may record a review decision.' using errcode = '42501';
  end if;

  select * into v_atr from public.atr_reports where id = p_atr_report_id for update;
  if not found then
    raise exception 'ATR report % not found.', p_atr_report_id using errcode = 'P0002';
  end if;

  if not public.can_access_grievance(v_atr.grievance_id) then
    raise exception 'Not authorized to access this grievance.' using errcode = '42501';
  end if;

  select * into v_grievance from public.grievances where id = v_atr.grievance_id for update;
  if not found then
    raise exception 'Grievance % not found.', v_atr.grievance_id using errcode = 'P0002';
  end if;

  if v_grievance.status <> 'atr_submitted' then
    raise exception 'A review decision can only be recorded while the grievance is atr_submitted (current status: %).',
      v_grievance.status using errcode = 'P0001';
  end if;

  if p_decision <> 'approved' and btrim(coalesce(p_reason, '')) = '' then
    raise exception 'A reason is required for this decision.' using errcode = 'P0001';
  end if;

  if p_decision in ('transferred', 'escalated') and btrim(coalesce(p_destination_authority, '')) = '' then
    raise exception 'A destination authority is required to transfer or escalate.' using errcode = 'P0001';
  end if;

  v_old_status := v_grievance.status;
  v_new_status := case p_decision
    when 'approved' then 'closed'::public.grievance_status
    when 'transferred' then 'transferred'::public.grievance_status
    when 'escalated' then 'escalated'::public.grievance_status
    else 'returned_for_action'::public.grievance_status
  end;

  insert into public.review_decisions (atr_report_id, grievance_id, reviewer_id, decision, reason, destination_authority)
  values (p_atr_report_id, v_atr.grievance_id, auth.uid(), p_decision, p_reason, p_destination_authority)
  returning * into v_review_decision;

  update public.grievances set status = v_new_status where id = v_grievance.id;

  insert into public.activity_logs (
    grievance_id, actor_id, action_type, previous_status, new_status, description, metadata
  ) values (
    v_grievance.id,
    auth.uid(),
    'review_decision_' || p_decision,
    v_old_status,
    v_new_status,
    p_reason,
    jsonb_build_object(
      'review_decision_id', v_review_decision.id,
      'atr_report_id', p_atr_report_id,
      'destination_authority', p_destination_authority
    )
  );

  return v_review_decision;
end;
$$;

comment on function public.record_review_decision is
  'Atomically records a reviewer decision on a submitted ATR and advances the grievance status accordingly (approved->closed, rejected/returned_for_action->returned_for_action, transferred/escalated->same).';
