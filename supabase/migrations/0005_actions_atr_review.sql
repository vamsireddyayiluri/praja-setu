-- =============================================================================
-- PrajaSetu — 0005: departmental actions, ATR drafts and review decisions
-- =============================================================================

create type public.action_record_type as enum (
  'action_taken',
  'interim_reply'
);

-- ---------------------------------------------------------------------------
-- action_records — append-only departmental action / interim reply log
-- ---------------------------------------------------------------------------
create table public.action_records (
  id uuid primary key default gen_random_uuid(),
  grievance_id uuid not null references public.grievances (id) on delete cascade,
  recorded_by uuid not null references public.profiles (id) on delete restrict,
  action_type public.action_record_type not null,
  description_te text not null,
  description_en text,
  outstanding_dependency text,
  created_at timestamptz not null default now()
);

comment on table public.action_records is
  'Append-only departmental action and interim-reply records for a grievance.';

create index action_records_grievance_id_idx on public.action_records (grievance_id);

-- ---------------------------------------------------------------------------
-- atr_reports — Action Taken Report drafts and submissions
-- ---------------------------------------------------------------------------
create type public.atr_status as enum ('draft', 'submitted');

create table public.atr_reports (
  id uuid primary key default gen_random_uuid(),
  grievance_id uuid not null references public.grievances (id) on delete cascade,
  prepared_by uuid not null references public.profiles (id) on delete restrict,
  complaint_summary_te text,
  enquiry_findings_te text,
  actions_taken_te text,
  resolution_outcome_te text,
  pending_actions text[] not null default '{}',
  evidence_references text[] not null default '{}',
  status public.atr_status not null default 'draft',
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint atr_reports_submitted_at_requires_submitted
    check (status <> 'submitted' or submitted_at is not null)
);

comment on table public.atr_reports is
  'Action Taken Report drafts and submissions. AI may draft content; only an officer may submit.';

create index atr_reports_grievance_id_idx on public.atr_reports (grievance_id);

create trigger atr_reports_set_updated_at
  before update on public.atr_reports
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- review_decisions — append-only reviewer outcomes
-- ---------------------------------------------------------------------------
create type public.review_decision_type as enum (
  'approved',
  'rejected',
  'returned_for_action',
  'transferred',
  'escalated'
);

create table public.review_decisions (
  id uuid primary key default gen_random_uuid(),
  atr_report_id uuid references public.atr_reports (id) on delete set null,
  grievance_id uuid not null references public.grievances (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete restrict,
  decision public.review_decision_type not null,
  reason text,
  destination_authority text,
  created_at timestamptz not null default now(),
  constraint review_decisions_reason_required_unless_approved
    check (decision = 'approved' or (reason is not null and btrim(reason) <> '')),
  constraint review_decisions_destination_required_for_transfer
    check (decision not in ('transferred', 'escalated') or destination_authority is not null)
);

comment on table public.review_decisions is
  'Append-only review decisions on a proposed closure: approve, reject, return, transfer or escalate.';

create index review_decisions_grievance_id_idx on public.review_decisions (grievance_id);
create index review_decisions_atr_report_id_idx on public.review_decisions (atr_report_id);
