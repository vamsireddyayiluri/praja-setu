# Production readiness remediation plan

Statuses describe work in this checkout; no database migration has been deployed.

| Finding / phase | Severity | Status | Work and remaining verification |
| --- | --- | --- | --- |
| Direct status RPC bypass | Critical | Implemented | `0015_authorize_status_transitions.sql` adds transactional matrix and role checks. Test with real Supabase roles, claims and the complete migration set before deployment. |
| Direct table writes and forged audit events | Critical | Not started | Inventory grants and policy effects; replace unsafe writes without breaking legitimate operations. |
| Evidence ownership, recovery and idempotency | High | Not started | Requires coordinated storage and database design and isolated integration tests. |
| ATR stale submission | High | In progress | `atr-draft-form.tsx` blocks dirty submission and overlapping requests; two interaction tests pass. Concurrent edits across sessions still need database version checks and tests. |
| Role-specific dashboards, queues and workspaces | High | Not started | Preserve role combination, scope and workflow. |
| Localization and accessibility | Medium | In progress | Locale changes now refresh server components. Complete translations, native review, responsive and assistive technology testing remain. |
| AI incomplete context and auditability | High | In progress | `ai-assist.service.ts` fails on source read or trace write errors and records token/timing metadata; isolated/provider privacy verification remains. |
| Real-role integration and E2E tests | Critical | Blocked | No isolated Supabase project is configured; never target an unknown or production project. |
| Infrastructure and operations | Critical | Blocked | Administrator verification of configuration, monitoring, backups, restore, retention and rollback is required. |

The 0015 change intentionally denies direct RPC transitions outside the existing application matrix, including direct closure. Approval remains in the dedicated review function. Deploy only after isolated testing and review; historical records are not rewritten.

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
