# Production readiness remediation report

## Hosted demo checkpoint

The configured project was identified by its owner as the demo. Read-only inventory found four known demo accounts and four grievances marked synthetic. Its private evidence bucket had an empty root listing. All four officer roles passed real Supabase Auth and signed PostgREST reads for the existing cases. The GRO saw three cases, and the MPDO, secretary, and reviewer each saw four, matching their configured scopes. There was no unassigned cross-GP case in the current fixtures.

The hosted API still exposes the original ATR submission signature and lacks the migration 0016 functions needed by this checkout. Read-only database migration history and conflict checks are pending access to the demo database or SQL Editor. No migrations or new fixtures were applied. Cross-GP isolation, Storage upload/retry/download, the full officer workflows, and AI failure fallback remain pending on the migrated demo. The [hosted integration guide](./KENPATH-HOSTED-INTEGRATION.md) lists the verification steps.

## Phase 2 checkpoint

Production readiness remains open. Migration 0016 and the fictional reference seed passed again in a newly initialized PostgreSQL 18 instance with test-only Supabase stand-ins. The SQL version marker, 847 role/status combinations, and workflow/integrity suites passed. ESLint, TypeScript, the production build, 47 unit and handler tests, and eight public browser smoke checks also passed. These are local results.

**Actual Supabase integration is blocked by WSL.** Docker Desktop logged that `wsl.exe -l -v --all` timed out during engine provisioning. The approved shutdown and relaunch could not restore WSL. Windows denied service control for `WslService`, and Supabase CLI returned a Docker HTTP 500 before the new stack became available. No existing volumes or database records were changed. The isolated Supabase migrations, fixture officer accounts and demo cases, Auth/PostgREST, Storage upload and retrieval, real evidence recovery, and the authenticated browser workflow remain unverified. Playwright explicitly skipped the two officer entries.

In the current implementation, 0016 revokes direct writes on workflow tables, uses checked RPCs and optimistic ATR versions, and validates linked Storage metadata. The expanded officer tests are ready for an isolated stack. See the [local integration guide](./KENPATH-LOCAL-INTEGRATION.md) and [implementation status](./KENPATH-IMPLEMENTATION-STATUS.md) for current evidence. The material below records earlier checkpoints and describes the state before 0016.

## Status

**Not production ready.** This is a partial remediation on `ui-ux-upgrade`. Migrations were applied only to a disposable local PostgreSQL test cluster, which was removed; nothing was deployed or applied to a production database. The proposed critical RPC fix has not been tested against an actual Supabase stack. Direct table-write bypasses and evidence integrity remain open.

## Changes in this remediation

- `supabase/migrations/0015_authorize_status_transitions.sql` implements the existing generic transition matrix in the locked database transaction, including actor role, role-specific grievance scope, required descriptions and destinations. Generic direct closure is rejected; the existing review RPC remains the closure path. This migration changes the behavior of callers that relied on bypassing the application rules. It is **unverified and must not be deployed without isolated testing**. No historical data is modified by the migration itself.
- The ATR form blocks submission until visible edits are saved and prevents overlapping save/submit actions. Interaction tests cover edited content and failed saves. Concurrent changes across sessions still require server-side optimistic versioning or equivalent transactional guarantees; this change does not establish that the latest saved version cannot be changed by another session.
- AI generation now fails if required field enquiry, visit or action reads fail, and fails closed if generation trace storage fails. Timing and token metadata are included in trace inserts. Manual work remains available. Actual provider privacy, retention and production database behavior need verification.
- Language changes request a server component refresh after setting the language cookie. Complete translation and native Telugu review remain outstanding.

The working tree also includes the earlier uncommitted UI work. It has been preserved and is included in the patch and ZIP; the deliverables are not a clean-room diff of this remediation alone.

## Open critical and high risks

1. Unsafe direct writes to field enquiries, field visits, review decisions, assignments and audit logs remain possible under existing grants/policies. Multi-role scoping across all other RPCs also requires review.
2. Attachment ownership, storage validation, deduplication and durable upload recovery are not implemented. Avoid real evidence until fixed and verified.
3. The proposed SQL migration passed isolated PostgreSQL role tests with simulated claims; signed JWTs, Supabase API access and independently verified security have not been tested. It cannot be treated as a confirmed vulnerability fix.
4. Cross-session ATR concurrency, complete journeys, role-based dashboards and queues, grievance filtering and review workspace, accessible device QA and comprehensive bilingual coverage remain incomplete.
5. Production Supabase policies/grants, backups, recovery, monitoring, retention, rate limits, credentials, privacy agreements and operational ownership have not been independently verified.

## Verification and next database steps

See `PRODUCTION-READINESS-PLAN.md` for the preliminary permission matrix and phase status. Full lint, TypeScript typecheck, production build, and the Vitest suite (33 tests across eight files) passed. After the final ATR interaction adjustment, its two tests and lint were rerun successfully, and the production build passed again. Existing automated integration coverage does not exercise a real database or complete officer journeys. End-to-end, database authorization, storage recovery, accessibility and native Telugu checks were not performed.

On the subsequent checkpoint, elevated execution allowed an isolated PostgreSQL 18 cluster on localhost port 55441. Migrations 0001–0015 applied against test-only Supabase auth/storage stand-ins. The SQL harness passed 847 role/status combinations, required-field cases, combined-role and missing-subject cases, and an assignment-to-approval happy path; all fixture writes rolled back. The cluster was stopped and removed. This is not actual Supabase JWT/PostgREST testing. No existing database was contacted or modified. Docker was reachable but its disposable `prajasetu-0015-isolated-audit` container stuck in `Created` and an attempted removal did not finish; the container has no published port and was created with networking disabled. An administrator should verify and remove it after Docker recovers.

For reproducible PostgreSQL commands and the remaining Supabase checks, see `tests/database/README.md`. Test-only stand-ins must never be applied to Supabase or production. The SQL harness is not a complete signed-JWT/API or concurrency suite. Never use production credentials or run resets against production.

Only after those tests pass should a new migration address table-write policies; then repeat the real-role tests before designing evidence changes. Deploy migrations in numeric order only after database backup, review, staging verification and an approved rollout/rollback procedure.
