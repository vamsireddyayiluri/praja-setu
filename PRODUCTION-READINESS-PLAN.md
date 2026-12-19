# Production readiness remediation plan

## Hosted demo verification

The existing fictional demo data is sufficient to verify real Auth and baseline PostgREST reads. Those checks passed for the four configured roles. The hosted API uses the older ATR signature and lacks 0016’s workflow functions. The next gate is a read-only database inventory and migration history check on the identified demo project, followed by confirmation of the exact pending migrations. Version 16 and fictional reference data are prerequisites for the two expanded browser journeys. The [hosted guide](./KENPATH-HOSTED-INTEGRATION.md) records the target review and pending coverage.

## Phase 2 status

| Work | Current status |
| --- | --- |
| Infrastructure inventory | Next.js plus Supabase Gateway, PostgreSQL, Auth, PostgREST and Storage. RabbitMQ is outside this application. |
| Migration 0016 and seed rehearsal | Passed in fresh standalone PostgreSQL with Supabase stand-ins, 847 role/status combinations and integrity assertions. |
| Reproducible local stack | The CLI configuration and a fresh-project preparation script are available. Docker’s Linux engine is blocked by WSL distribution enumeration. |
| Real Auth, RLS, end-to-end workflow and Storage | Blocked. Both authenticated Playwright projects are defined and await the isolated stack. |
| Build and public smoke | Passed locally, including eight desktop/mobile browser checks. |

Resume with a working Windows WSL/Docker engine and the [isolated integration runbook](./KENPATH-LOCAL-INTEGRATION.md). First check engine and service health, then confirm local migration/seed parity and run both browser projects. The original remediation plan below is preserved as a historical checkpoint.

## Initial remediation plan

Statuses describe work in this checkout; no database migration has been deployed.

| Finding / phase | Severity | Status | Work and remaining verification |
| --- | --- | --- | --- |
| Direct status RPC bypass | Critical | In progress | Draft 0015 passed an isolated PostgreSQL role/status matrix with simulated Supabase claims; real Supabase Auth/PostgREST, signed JWTs and independent security review remain unverified. Do not deploy. |
| Direct table writes and forged audit events | Critical | Not started | Inventory grants and policy effects; replace unsafe writes without breaking legitimate operations. |
| Evidence ownership, recovery and idempotency | High | Not started | Requires coordinated storage and database design and isolated integration tests. |
| ATR stale submission | High | In progress | `atr-draft-form.tsx` blocks dirty submission and overlapping requests; two interaction tests pass. Concurrent edits across sessions still need database version checks and tests. |
| Role-specific dashboards, queues and workspaces | High | Not started | Preserve role combination, scope and workflow. |
| Localization and accessibility | Medium | In progress | Locale changes now refresh server components. Complete translations, native review, responsive and assistive technology testing remain. |
| AI incomplete context and auditability | High | In progress | `ai-assist.service.ts` fails on source read or trace write errors and records token/timing metadata; isolated/provider privacy verification remains. |
| Real-role integration and E2E tests | Critical | Blocked | No isolated Supabase project is configured; never target an unknown or production project. |
| Infrastructure and operations | Critical | Blocked | Administrator verification of configuration, monitoring, backups, restore, retention and rollback is required. |

The 0015 change intentionally denies direct RPC transitions outside the existing application matrix, including direct closure. Approval remains in the dedicated review function. Deploy only after isolated testing and review; historical records are not rewritten.

## 0015 checkpoint: 19 December 2026

PostgreSQL 18 was started in a newly initialized local cluster on port 55441. All migrations 0001–0015 were applied after `tests/database/postgres-supabase-stubs.sql`; `tests/database/status-transitions.sql` passed 847 status/role combinations, nine required-field cases, combined-role matching scope and missing-subject cases, and a synthetic assignment → review → enquiry → visit → ATR → approval flow. The transaction rolled back. The server was stopped and the cluster removed.

The test uses real PostgreSQL roles and the checked-in RLS/functions but simulated auth and storage schemas. It does not verify Supabase Auth, PostgREST, signed JWTs, production policies, concurrent requests or all possible cross-role combinations. `0015` is not verified or complete. Docker's daemon was reachable with elevated execution but its disposable `prajasetu-0015-isolated-audit` container remained in `Created`; removal was attempted but the daemon did not respond. The container has no published port and was requested with networking disabled. Check and remove it when Docker is responsive.

Static review: generic status pairs and required fields correspond to `src/lib/workflow/transitions.ts`. Unlike the current UI guard, 0015 restricts each transition to the acting role's own scope; a combined-role user whose grievance access comes only from another role may see an action that the database will reject. Confirm this intentional restriction against product requirements and align UI permission messaging before deploying. Assignment, field enquiry, ATR submission and reviewer approval use separate functions; a synthetic happy path passed, but complete live integration remains outstanding. `record_review_decision` in 0014 does not explicitly verify that its selected ATR is submitted, and its general `can_access_grievance` check should be reviewed for multi-role scope; neither issue is resolved by 0015.

See `tests/database/README.md` for reproduction and the remaining isolated Supabase validation. Do not start table-write or RLS migration work until the remaining checks and independent review succeed.

## Preliminary permission matrix

This is an inventory and desired direction, not evidence that deployed grants match these migrations. Migration 0009 grants table privileges broadly; RLS still controls rows. Effective grants must be checked in the isolated and deployed databases.

| Object | Existing authenticated write / execute path | Intended allowed actor and reason | Status / concern |
| --- | --- | --- | --- |
| `update_grievance_status` | RPC execute; currently accepts any transition by a user with grievance access | In-scope GRO or MPDO for the existing transition matrix | 0015 proposed; real-role tests blocked |
| `assign_grievance` | RPC execute | In-scope MPDO assigns; RPC checks role and scope | Existing; independent role/scope audit needed |
| `field_enquiries` | Direct insert/update policy plus creation RPC | In-scope GRO/MPDO creates via RPC; assigned secretary submits via visit RPC | Direct update policy too broad |
| `field_visits` | Assigned secretary direct insert plus submit RPC | Assigned secretary submits via RPC so enquiry, grievance and history remain consistent | Direct insert bypasses status and history changes |
| `review_decisions` | Reviewer direct insert plus review RPC | In-scope reviewer uses review RPC for decision and status atomically | Direct insert bypasses workflow |
| `activity_logs` | Direct insert for any user with access; update/delete lack policies | Trusted workflow functions append authenticated actor and generated event | Arbitrary inserts and actor spoofing possible |
| `grievance_assignments` | In-scope MPDO/GRO direct insert plus assignment RPC | In-scope MPDO uses RPC to keep assignment and history consistent | Direct insert bypasses grievance update |
| `action_records` | In-scope GRO direct insert | GRO records action; verify stage, actor and scope requirements | Existing path must be preserved or replaced transactionally |
| `atr_reports` | GRO direct draft insert/update plus submission RPC | Authorized GRO edits own draft; submit via RPC | Draft update policy and concurrent edits require review |
| `attachments` / storage objects | Accessible-grievance user direct insert / upload | Authorized actor uploads and links verified object to a related entity | Ownership, path, existence and retry integrity not enforced |
| `grievances` | MPDO direct insert; mutation through RPC | In-scope MPDO imports; workflows change status through authorized RPCs | Validate import fields and role-specific scope |
| `profiles` | Self update subject to privilege guard | Active officer updates own allowed profile fields | Verify inactive users and role/scope guard in live environment |
| `ai_generations` | Requesting user inserts when grievance accessible | AI service records its own request with reliable trace metadata | Direct event authenticity and retention policy require review |
| Reference tables | No authenticated write policies found | Administrative maintenance only | Verify effective grants and policies |

SECURITY DEFINER inventory: `current_user_roles`, `has_role`, `current_user_mandal_id`, `current_user_department_id`, `current_user_gram_panchayat_id`, `can_access_grievance`, `update_grievance_status`, `assign_grievance`, `create_field_enquiry`, `submit_field_visit`, `submit_atr_report`, `update_grievance_summary`, and `record_review_decision`. Each definition sets `search_path = public`; the existing blanket function grants and role-specific scope across combined roles need independent review for every entry point.
