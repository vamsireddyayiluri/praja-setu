# Production readiness remediation report

## Status

**Not production ready.** This is a partial remediation on `ui-ux-upgrade`. No migrations have been applied and no deployment has been performed. The critical RPC bypass has a proposed forward-only fix, but it has not been tested against an isolated Supabase instance. Direct table-write bypasses and evidence integrity remain open.

## Changes in this remediation

- `supabase/migrations/0015_authorize_status_transitions.sql` implements the existing generic transition matrix in the locked database transaction, including actor role, role-specific grievance scope, required descriptions and destinations. Generic direct closure is rejected; the existing review RPC remains the closure path. This migration changes the behavior of callers that relied on bypassing the application rules. It is **unverified and must not be deployed without isolated testing**. No historical data is modified by the migration itself.
- The ATR form blocks submission until visible edits are saved and prevents overlapping save/submit actions. Interaction tests cover edited content and failed saves. Concurrent changes across sessions still require server-side optimistic versioning or equivalent transactional guarantees; this change does not establish that the latest saved version cannot be changed by another session.
- AI generation now fails if required field enquiry, visit or action reads fail, and fails closed if generation trace storage fails. Timing and token metadata are included in trace inserts. Manual work remains available. Actual provider privacy, retention and production database behavior need verification.
- Language changes request a server component refresh after setting the language cookie. Complete translation and native Telugu review remain outstanding.

The working tree also includes the earlier uncommitted UI work. It has been preserved and is included in the patch and ZIP; the deliverables are not a clean-room diff of this remediation alone.

## Open critical and high risks

1. Unsafe direct writes to field enquiries, field visits, review decisions, assignments and audit logs remain possible under existing grants/policies. Multi-role scoping across all other RPCs also requires review.
2. Attachment ownership, storage validation, deduplication and durable upload recovery are not implemented. Avoid real evidence until fixed and verified.
3. The proposed SQL migration has not been executed against actual database roles or JWT claims. It cannot be treated as a confirmed vulnerability fix.
4. Cross-session ATR concurrency, complete journeys, role-based dashboards and queues, grievance filtering and review workspace, accessible device QA and comprehensive bilingual coverage remain incomplete.
5. Production Supabase policies/grants, backups, recovery, monitoring, retention, rate limits, credentials, privacy agreements and operational ownership have not been independently verified.

## Verification and next database steps

See `PRODUCTION-READINESS-PLAN.md` for the preliminary permission matrix and phase status. Full lint, TypeScript typecheck, production build, and the Vitest suite (33 tests across eight files) passed. After the final ATR interaction adjustment, its two tests and lint were rerun successfully, and the production build passed again. Existing automated integration coverage does not exercise a real database or complete officer journeys. End-to-end, database authorization, storage recovery, accessibility and native Telugu checks were not performed.

Docker is inaccessible from this sandbox; no local Supabase project is configured. A temporary local PostgreSQL cluster initialized successfully but could not start because the sandbox could not create its restricted server token. The temporary cluster was removed. No existing database was contacted or modified.

For an isolated verification environment, a maintainer should use a separate disposable checkout and independently installed Supabase CLI and Docker. Run `supabase init` there if needed, then `supabase start` and `supabase db reset --local` only after confirming it targets that disposable local instance. Apply all migrations including 0015 to the isolated instance, populate fictional role/scope fixtures, and test authenticated direct RPC calls for allowed and denied transitions, missing fields, closure, reopening, multi-role cross-scope behavior and inactive users. Also test all direct table writes identified in the plan. These are required tests, not a claim that an executable complete test suite already exists. Never use production credentials or run resets against production.

Only after those tests pass should a new migration address table-write policies; then repeat the real-role tests before designing evidence changes. Deploy migrations in numeric order only after database backup, review, staging verification and an approved rollout/rollback procedure.
