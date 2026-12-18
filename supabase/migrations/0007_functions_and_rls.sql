-- =============================================================================
-- PrajaSetu — 0007: role helper functions and Row Level Security policies
-- =============================================================================
-- All tables are scoped by role + administrative scope, not merely by
-- hiding UI controls. Helper functions are SECURITY DEFINER so that reading
-- the caller's own `profiles` row inside a policy does not recurse into RLS
-- on `profiles` itself.
-- =============================================================================

create or replace function public.current_user_roles()
returns public.app_role[]
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(roles, '{}'::public.app_role[])
  from public.profiles
  where id = auth.uid() and is_active;
$$;

create or replace function public.has_role(_role public.app_role)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active and _role = any(roles)
  );
$$;

create or replace function public.current_user_mandal_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select mandal_id from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_department_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select department_id from public.profiles where id = auth.uid();
$$;

create or replace function public.current_user_gram_panchayat_id()
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select gram_panchayat_id from public.profiles where id = auth.uid();
$$;

-- Central authorization check reused by every grievance-scoped child table,
-- so access rules are defined once. A reviewer with no mandal assigned is
-- treated as having monitoring-wide scope (e.g. district level).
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
            and g.gram_panchayat_id = public.current_user_gram_panchayat_id())
        or (public.has_role('reviewer')
            and (public.current_user_mandal_id() is null or g.mandal_id = public.current_user_mandal_id()))
      )
  );
$$;

-- =============================================================================
-- Enable Row Level Security everywhere
-- =============================================================================
alter table public.mandals enable row level security;
alter table public.gram_panchayats enable row level security;
alter table public.departments enable row level security;
alter table public.profiles enable row level security;
alter table public.grievances enable row level security;
alter table public.grievance_assignments enable row level security;
alter table public.field_enquiries enable row level security;
alter table public.field_visits enable row level security;
alter table public.action_records enable row level security;
alter table public.atr_reports enable row level security;
alter table public.review_decisions enable row level security;
alter table public.attachments enable row level security;
alter table public.activity_logs enable row level security;
alter table public.ai_generations enable row level security;

-- ---------------------------------------------------------------------------
-- Reference data: readable by every authenticated officer, writable only by
-- an administrator (service role bypasses RLS; no insert/update/delete
-- policy exists for the authenticated role).
-- ---------------------------------------------------------------------------
create policy mandals_select on public.mandals for select to authenticated using (true);
create policy gram_panchayats_select on public.gram_panchayats for select to authenticated using (true);
create policy departments_select on public.departments for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
-- Everyone signed in can see the officer directory (needed for assignment
-- pickers and activity history display). There is no public signup, so
-- there is intentionally no insert policy for the authenticated role.
create policy profiles_select on public.profiles for select to authenticated using (true);

-- Officers may update their own row; the trigger in 0002_profiles.sql blocks
-- role/scope changes unless performed by the service role.
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- grievances
-- ---------------------------------------------------------------------------
create policy grievances_select on public.grievances for select to authenticated
  using (public.can_access_grievance(id));

-- Only the MPDO may register/import a grievance, and only within their own
-- mandal. Status changes go through public.update_grievance_status (below)
-- rather than a direct update policy, so each change is paired with an
-- activity_logs entry in one transaction.
create policy grievances_insert_mpdo on public.grievances for insert to authenticated
  with check (public.has_role('mpdo') and mandal_id = public.current_user_mandal_id());

-- ---------------------------------------------------------------------------
-- grievance_assignments (append-only)
-- ---------------------------------------------------------------------------
create policy grievance_assignments_select on public.grievance_assignments for select to authenticated
  using (public.can_access_grievance(grievance_id));

create policy grievance_assignments_insert on public.grievance_assignments for insert to authenticated
  with check (
    public.can_access_grievance(grievance_id)
    and (public.has_role('mpdo') or public.has_role('departmental_gro'))
    and assigned_by = auth.uid()
  );

-- ---------------------------------------------------------------------------
-- field_enquiries
-- ---------------------------------------------------------------------------
create policy field_enquiries_select on public.field_enquiries for select to authenticated
  using (public.can_access_grievance(grievance_id));

create policy field_enquiries_insert on public.field_enquiries for insert to authenticated
  with check (
    public.can_access_grievance(grievance_id)
    and (public.has_role('departmental_gro') or public.has_role('mpdo'))
    and assigned_by = auth.uid()
  );

create policy field_enquiries_update on public.field_enquiries for update to authenticated
  using (public.can_access_grievance(grievance_id))
  with check (public.can_access_grievance(grievance_id));

-- ---------------------------------------------------------------------------
-- field_visits (append-only)
-- ---------------------------------------------------------------------------
create policy field_visits_select on public.field_visits for select to authenticated
  using (
    exists (
      select 1 from public.field_enquiries fe
      where fe.id = field_enquiry_id and public.can_access_grievance(fe.grievance_id)
    )
  );

create policy field_visits_insert on public.field_visits for insert to authenticated
  with check (
    visited_by = auth.uid()
    and exists (
      select 1 from public.field_enquiries fe
      where fe.id = field_enquiry_id
        and fe.assigned_officer_id = auth.uid()
        and public.has_role('panchayat_secretary')
    )
  );

-- ---------------------------------------------------------------------------
-- action_records (append-only)
-- ---------------------------------------------------------------------------
create policy action_records_select on public.action_records for select to authenticated
  using (public.can_access_grievance(grievance_id));

create policy action_records_insert on public.action_records for insert to authenticated
  with check (
    public.can_access_grievance(grievance_id)
    and public.has_role('departmental_gro')
    and recorded_by = auth.uid()
  );

-- ---------------------------------------------------------------------------
-- atr_reports
-- ---------------------------------------------------------------------------
create policy atr_reports_select on public.atr_reports for select to authenticated
  using (public.can_access_grievance(grievance_id));

create policy atr_reports_insert on public.atr_reports for insert to authenticated
  with check (
    public.can_access_grievance(grievance_id)
    and public.has_role('departmental_gro')
    and prepared_by = auth.uid()
  );

create policy atr_reports_update on public.atr_reports for update to authenticated
  using (public.has_role('departmental_gro') and prepared_by = auth.uid() and status = 'draft')
  with check (public.has_role('departmental_gro') and prepared_by = auth.uid());

-- ---------------------------------------------------------------------------
-- review_decisions (append-only)
-- ---------------------------------------------------------------------------
create policy review_decisions_select on public.review_decisions for select to authenticated
  using (public.can_access_grievance(grievance_id));

create policy review_decisions_insert on public.review_decisions for insert to authenticated
  with check (
    public.can_access_grievance(grievance_id)
    and public.has_role('reviewer')
    and reviewer_id = auth.uid()
  );

-- ---------------------------------------------------------------------------
-- attachments
-- ---------------------------------------------------------------------------
create policy attachments_select on public.attachments for select to authenticated
  using (public.can_access_grievance(grievance_id));

create policy attachments_insert on public.attachments for insert to authenticated
  with check (public.can_access_grievance(grievance_id) and uploaded_by = auth.uid());

-- ---------------------------------------------------------------------------
-- activity_logs (append-only; see also the REVOKE statements in 0006)
-- ---------------------------------------------------------------------------
create policy activity_logs_select on public.activity_logs for select to authenticated
  using (public.can_access_grievance(grievance_id));

create policy activity_logs_insert on public.activity_logs for insert to authenticated
  with check (public.can_access_grievance(grievance_id));

-- ---------------------------------------------------------------------------
-- ai_generations
-- ---------------------------------------------------------------------------
create policy ai_generations_select on public.ai_generations for select to authenticated
  using (grievance_id is null or public.can_access_grievance(grievance_id));

create policy ai_generations_insert on public.ai_generations for insert to authenticated
  with check (
    (grievance_id is null or public.can_access_grievance(grievance_id))
    and requested_by = auth.uid()
  );

-- =============================================================================
-- Transaction-safe status update
-- =============================================================================
-- Status changes and their activity-log entry must be written atomically.
-- A PL/pgSQL function body always executes as a single transaction, so
-- pairing the UPDATE and the activity_logs INSERT here guarantees the two
-- never diverge, even under concurrent requests.
--
-- This is an initial, intentionally narrow implementation (the caller must
-- already have access to the grievance, and must be its assigned GRO, an
-- MPDO for its mandal, or a reviewer in scope). The full transition matrix
-- in WORKFLOW_AND_STATE_MODEL.md — including per-transition required data
-- such as clarification text or a mandatory return reason — will be
-- implemented as the grievance workflow feature is built.
-- =============================================================================
create or replace function public.update_grievance_status(
  p_grievance_id uuid,
  p_new_status public.grievance_status,
  p_description text default null,
  p_metadata jsonb default '{}'::jsonb
)
returns public.grievances
language plpgsql
security invoker
as $$
declare
  v_grievance public.grievances;
  v_previous_status public.grievance_status;
begin
  if auth.uid() is null then
    raise exception 'Authentication required.';
  end if;

  if not public.can_access_grievance(p_grievance_id) then
    raise exception 'Not authorized to update this grievance.';
  end if;

  select * into v_grievance from public.grievances where id = p_grievance_id for update;
  if not found then
    raise exception 'Grievance % not found.', p_grievance_id;
  end if;

  v_previous_status := v_grievance.status;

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
  'Atomically updates a grievance status and appends the corresponding activity_logs entry.';
