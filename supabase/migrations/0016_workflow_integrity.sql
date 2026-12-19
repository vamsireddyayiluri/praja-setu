-- Kenpath workflow integrity. Forward-only; no production database was changed.
-- Preflight: duplicate active drafts/storage paths must be reviewed before applying.
begin;
create or replace function public.set_updated_at() returns trigger language plpgsql set search_path=public as $$
begin new.updated_at=clock_timestamp(); return new; end; $$;
create or replace function public.can_work_grievance(p_id uuid, p_role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
 select public.has_role(p_role) and exists (
 select 1 from public.grievances g where g.id=p_id and case p_role
 when 'mpdo' then g.mandal_id=public.current_user_mandal_id()
 when 'departmental_gro' then g.assigned_gro_id=auth.uid() or g.department_id=public.current_user_department_id()
 when 'reviewer' then public.current_user_mandal_id() is null or g.mandal_id=public.current_user_mandal_id()
 else false end);
$$;

-- Reads remain RLS controlled. Only validated owner-executed functions may write.
revoke insert, update, delete on public.grievances, public.grievance_assignments, public.field_enquiries,
 public.field_visits, public.action_records, public.atr_reports, public.review_decisions,
 public.activity_logs, public.attachments from authenticated, anon;
create unique index atr_one_active_draft on public.atr_reports(grievance_id) where status='draft';
create unique index attachment_one_storage_path on public.attachments(storage_path);

create or replace function public.append_work_event() returns trigger
language plpgsql security definer set search_path=public as $$
declare event_name text; event_description text;
begin
 if tg_table_name='action_records' then event_name:=new.action_type::text; event_description:=new.description_te;
 elsif tg_table_name='attachments' then event_name:='evidence_uploaded'; event_description:=new.file_name;
 else event_name:='atr_created'; event_description:=null;
 end if;
 insert into public.activity_logs(grievance_id,actor_id,action_type,description,metadata)
 values(new.grievance_id, auth.uid(), event_name, event_description, jsonb_build_object('record_id',new.id));
 return new;
end; $$;
create trigger action_record_history after insert on public.action_records for each row execute function public.append_work_event();
create trigger attachment_history after insert on public.attachments for each row execute function public.append_work_event();
create trigger atr_creation_history after insert on public.atr_reports for each row execute function public.append_work_event();

create or replace function public.record_department_action(p_grievance_id uuid,p_content jsonb)
returns public.action_records language plpgsql security definer set search_path=public as $$
declare g public.grievances; r public.action_records;
begin
 select * into g from public.grievances where id=p_grievance_id for update;
 if not found or not public.can_work_grievance(p_grievance_id,'departmental_gro') then
 raise exception 'Forbidden' using errcode='42501'; end if;
 if g.status not in ('action_in_progress','returned_for_action') then raise exception 'Invalid action stage' using errcode='P0001'; end if;
 if btrim(coalesce(p_content->>'description_te',''))='' or length(p_content->>'description_te')>4000 then raise exception 'Action description required' using errcode='P0001'; end if;
 insert into public.action_records(grievance_id,recorded_by,action_type,description_te,description_en,outstanding_dependency)
 values(p_grievance_id,auth.uid(),(p_content->>'action_type')::public.action_record_type,p_content->>'description_te',p_content->>'description_en',p_content->>'outstanding_dependency') returning * into r;
 return r;
end; $$;

create or replace function public.save_atr_draft(p_grievance_id uuid,p_content jsonb,p_expected_updated_at timestamptz default null)
returns public.atr_reports language plpgsql security definer set search_path=public as $$
declare g public.grievances; r public.atr_reports;
begin
 select * into g from public.grievances where id=p_grievance_id for update;
 if not found or not public.can_work_grievance(p_grievance_id,'departmental_gro') then raise exception 'Forbidden' using errcode='42501'; end if;
 if g.status not in ('action_in_progress','returned_for_action') then raise exception 'Invalid ATR stage' using errcode='P0001'; end if;
 if length(coalesce(p_content->>'complaint_summary_te',''))>4000 or length(coalesce(p_content->>'enquiry_findings_te',''))>4000
 or length(coalesce(p_content->>'actions_taken_te',''))>4000 or length(coalesce(p_content->>'resolution_outcome_te',''))>4000
 or jsonb_typeof(coalesce(p_content->'pending_actions','[]'))<>'array' or jsonb_typeof(coalesce(p_content->'evidence_references','[]'))<>'array'
 then raise exception 'Invalid draft content' using errcode='P0001'; end if;
 if jsonb_array_length(coalesce(p_content->'pending_actions','[]'))>20 or jsonb_array_length(coalesce(p_content->'evidence_references','[]'))>20 then raise exception 'Too many draft entries' using errcode='P0001'; end if;
 if exists(select 1 from jsonb_array_elements_text(coalesce(p_content->'evidence_references','[]')) x where not exists(select 1 from public.attachments a where a.id::text=x and a.grievance_id=p_grievance_id)) then raise exception 'Unknown evidence reference' using errcode='P0001'; end if;
 select * into r from public.atr_reports where grievance_id=p_grievance_id and status='draft' for update;
 if found then
  if r.prepared_by<>auth.uid() then raise exception 'Another officer owns this draft' using errcode='42501'; end if;
  if p_expected_updated_at is null or r.updated_at<>p_expected_updated_at then raise exception 'Draft changed; reload' using errcode='40001'; end if;
 elsif p_expected_updated_at is not null then raise exception 'Draft no longer current' using errcode='40001';
 else
  insert into public.atr_reports(grievance_id,prepared_by) values(p_grievance_id,auth.uid()) returning * into r;
 end if;
 update public.atr_reports set
 complaint_summary_te=coalesce(p_content->>'complaint_summary_te',''),
 enquiry_findings_te=coalesce(p_content->>'enquiry_findings_te',''),
 actions_taken_te=coalesce(p_content->>'actions_taken_te',''),
 resolution_outcome_te=coalesce(p_content->>'resolution_outcome_te',''),
 pending_actions=array(select jsonb_array_elements_text(coalesce(p_content->'pending_actions','[]'))),
 evidence_references=array(select jsonb_array_elements_text(coalesce(p_content->'evidence_references','[]')))
 where id=r.id returning * into r;
 return r;
end; $$;

create or replace function public.record_evidence(p_content jsonb)
returns public.attachments language plpgsql security definer set search_path=public as $$
declare gid uuid:=(p_content->>'grievance_id')::uuid; eid uuid:=(p_content->>'entity_id')::uuid;
 typ public.attachment_entity_type:=(p_content->>'entity_type')::public.attachment_entity_type;
 path text:=p_content->>'storage_path'; r public.attachments; obj jsonb;
begin
 if auth.uid() is null or not public.can_access_grievance(gid) then raise exception 'Forbidden' using errcode='42501'; end if;
 -- Serialize metadata retries for this grievance and keep parent data consistent.
 perform 1 from public.grievances where id=gid for update;
 if not public.can_access_grievance(gid) then raise exception 'Evidence scope changed' using errcode='42501'; end if;
 if split_part(path,'/',1)<>gid::text then raise exception 'Evidence path mismatch' using errcode='P0001'; end if;
 if not (case typ
 when 'field_visit' then exists(select 1 from public.field_visits v join public.field_enquiries e on e.id=v.field_enquiry_id where v.id=eid and e.grievance_id=gid and v.visited_by=auth.uid() and public.has_role('panchayat_secretary'))
 when 'action_record' then exists(select 1 from public.action_records a where a.id=eid and a.grievance_id=gid and a.recorded_by=auth.uid() and public.can_work_grievance(gid,'departmental_gro'))
 when 'atr_report' then exists(select 1 from public.atr_reports a where a.id=eid and a.grievance_id=gid and a.prepared_by=auth.uid() and public.can_work_grievance(gid,'departmental_gro'))
 else eid=gid and public.can_work_grievance(gid,'mpdo') end) then raise exception 'Evidence parent mismatch' using errcode='42501'; end if;
 select to_jsonb(o) into obj from storage.objects o where bucket_id='grievance-evidence' and name=path;
 if not found or coalesce(obj->>'owner_id',obj->>'owner') is distinct from auth.uid()::text then raise exception 'Uploaded object unavailable' using errcode='P0001'; end if;
 if (obj->'metadata'->>'size')::bigint is distinct from (p_content->>'file_size_bytes')::bigint
 or obj->'metadata'->>'mimetype' is distinct from p_content->>'mime_type' then raise exception 'Stored file metadata mismatch' using errcode='P0001'; end if;
 select * into r from public.attachments where storage_path=path;
 if found then
 if r.grievance_id<>gid or r.entity_type<>typ or r.entity_id<>eid or r.uploaded_by<>auth.uid() then raise exception 'Evidence already linked elsewhere' using errcode='P0001'; end if;
 return r;
 end if;
 insert into public.attachments(entity_type,entity_id,grievance_id,uploaded_by,storage_path,file_name,mime_type,file_size_bytes)
 values(typ,eid,gid,auth.uid(),path,p_content->>'file_name',p_content->>'mime_type',(p_content->>'file_size_bytes')::bigint) returning * into r;
 return r;
end; $$;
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

  if not (public.can_work_grievance(p_grievance_id,'departmental_gro') or public.can_work_grievance(p_grievance_id,'mpdo')) then
    raise exception 'Only a GRO or MPDO may assign a field enquiry.' using errcode = '42501';
  end if;

  if not public.can_access_grievance(p_grievance_id) then
    raise exception 'Not authorized to access this grievance.' using errcode = '42501';
  end if;

  select * into v_grievance from public.grievances where id = p_grievance_id for update;
  if not found then
    raise exception 'Grievance % not found.', p_grievance_id using errcode = 'P0002';
  end if;

  if not (public.can_work_grievance(p_grievance_id,'departmental_gro') or public.can_work_grievance(p_grievance_id,'mpdo')) then
    raise exception 'Assignment scope changed' using errcode='42501';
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

  if v_field_enquiry.status = 'submitted' then
    select * into v_field_visit from public.field_visits where field_enquiry_id=p_field_enquiry_id
      and visited_by=auth.uid() and visit_date=p_visit_date and observations_te=p_observations_te
      and observations_en is not distinct from p_observations_en
      and citizen_participation is not distinct from p_citizen_participation
      and cause_identified is not distinct from p_cause_identified
      and action_recommended is not distinct from p_action_recommended
      and follow_up_required=p_follow_up_required order by created_at desc limit 1;
    if found then return v_field_visit; end if;
  end if;
  if p_visit_date > (now() at time zone 'Asia/Kolkata')::date then raise exception 'Invalid visit date' using errcode='P0001'; end if;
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
-- Draft editing now uses save_atr_draft; direct ATR writes are revoked above.
-- =============================================================================

drop function public.submit_atr_report(uuid);
create or replace function public.submit_atr_report(p_atr_report_id uuid, p_expected_updated_at timestamptz default null)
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

  select * into v_atr from public.atr_reports where id = p_atr_report_id;
  if found then
    perform 1 from public.grievances where id=v_atr.grievance_id for update;
    select * into v_atr from public.atr_reports where id=p_atr_report_id for update;
  end if;
  if not found then
    raise exception 'ATR report % not found.', p_atr_report_id using errcode = 'P0002';
  end if;

  if not public.can_work_grievance(v_atr.grievance_id,'departmental_gro') or v_atr.prepared_by <> auth.uid() then
    raise exception 'You did not prepare this ATR.' using errcode = '42501';
  end if;

  if p_expected_updated_at is null or v_atr.updated_at <> p_expected_updated_at then
    raise exception 'Draft changed; reload' using errcode='40001';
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
    set status = 'submitted', submitted_at = clock_timestamp()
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

comment on function public.submit_atr_report(uuid,timestamptz) is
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

  if not (public.can_work_grievance(p_grievance_id,'departmental_gro') or public.can_work_grievance(p_grievance_id,'mpdo')) then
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
-- =============================================================================
-- PrajaSetu — 0014: review decision function
-- =============================================================================
-- Direct review writes are revoked above; this RPC owns decision, status and history.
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

  select * into v_atr from public.atr_reports where id=p_atr_report_id;
  if found then
    perform 1 from public.grievances where id=v_atr.grievance_id for update;
    select * into v_atr from public.atr_reports where id=p_atr_report_id for update;
  end if;
  if not found then
    raise exception 'ATR report % not found.', p_atr_report_id using errcode = 'P0002';
  end if;

  if not public.can_work_grievance(v_atr.grievance_id,'reviewer') then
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

  if v_atr.status <> 'submitted' or v_atr.id is distinct from
    (select id from public.atr_reports where grievance_id=v_grievance.id and status='submitted' order by submitted_at desc,id desc limit 1)
    or exists(select 1 from public.review_decisions where atr_report_id=v_atr.id) then
    raise exception 'ATR is not the current unreviewed submission' using errcode='P0001';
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

-- security_invoker is essential: both base records and related records retain officer RLS.
create view public.grievance_queue with (security_invoker=true) as
 select g.id,g.reference_number,g.issue_category,g.status,g.registered_at,g.due_at,g.assigned_gro_id,g.updated_at,
 (select p.name from public.gram_panchayats p where p.id=g.gram_panchayat_id) as village_name,
 (select p.name_te from public.gram_panchayats p where p.id=g.gram_panchayat_id) as village_name_te,
 (select p.full_name from public.profiles p where p.id=g.assigned_gro_id) as assigned_name,
 (select max(a.submitted_at) from public.atr_reports a where a.grievance_id=g.id and a.status='submitted') as review_submitted_at,
 (select max(r.created_at) from public.review_decisions r where r.grievance_id=g.id) as last_reviewed_at,
 exists(select 1 from public.atr_reports a where a.grievance_id=g.id and a.status='draft' and a.prepared_by=auth.uid()) as has_own_draft
 from public.grievances g;
grant select on public.grievance_queue to authenticated,service_role;
-- 0009's default table privileges also affect newly created views.
revoke insert,update,delete on public.grievance_queue from authenticated,anon;
create function public.workflow_schema_version() returns integer language sql stable set search_path=public as $$ select 16 $$;
revoke execute on all functions in schema public from public, anon;
grant execute on function public.can_work_grievance(uuid,public.app_role), public.record_department_action(uuid,jsonb),
 public.save_atr_draft(uuid,jsonb,timestamptz), public.record_evidence(jsonb), public.submit_atr_report(uuid,timestamptz), public.workflow_schema_version() to authenticated,service_role;
revoke execute on function public.append_work_event() from authenticated;
commit;
