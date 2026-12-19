# Isolated workflow verification (migrations 0015–0016)

The scripts in this directory are test fixtures. Never run them against production or an existing project containing data. `postgres-supabase-stubs.sql` is only for a fresh standalone PostgreSQL cluster; do not run it against Supabase. The SQL test uses fixed synthetic IDs, sets roles and claims, and rolls its transaction back.

## Reproduce the standalone PostgreSQL test on Windows

Prerequisites: PostgreSQL 18 binaries; an account permitted to start its own local server; port 55441 free; this repository's unmodified migrations 0001–0016. Commands below are PowerShell, run from the repository root. `trust` is only appropriate for this disposable localhost instance; do not expose it to a network or reuse it. They create a **new** cluster, not a database inside an existing server.

```powershell
$pgBin = 'C:\Program Files\PostgreSQL\18\bin'
if (Test-Path -LiteralPath '.prajasetu-isolated-pg') { throw 'Cluster path already exists; stop.' }
if (Get-NetTCPConnection -LocalPort 55441 -State Listen -ErrorAction SilentlyContinue) { throw 'Port 55441 is in use; stop.' }
& "$pgBin\initdb.exe" -D '.prajasetu-isolated-pg' -U postgres --auth=trust --no-locale --encoding=UTF8
if ($LASTEXITCODE -ne 0) { throw 'initdb failed' }
& "$pgBin\pg_ctl.exe" -D '.prajasetu-isolated-pg' -l '.prajasetu-isolated-pg/server.log' -o '-p 55441 -h 127.0.0.1' start
if ($LASTEXITCODE -ne 0) { throw 'Isolated server did not start; do not connect to another server' }
& "$pgBin\psql.exe" -h 127.0.0.1 -p 55441 -U postgres -d postgres -v ON_ERROR_STOP=1 -f 'tests/database/postgres-supabase-stubs.sql'
if ($LASTEXITCODE -ne 0) { throw 'Test bootstrap failed' }
Get-ChildItem -LiteralPath 'supabase/migrations' -Filter '*.sql' | Sort-Object Name | ForEach-Object {
  & "$pgBin\psql.exe" -h 127.0.0.1 -p 55441 -U postgres -d postgres -v ON_ERROR_STOP=1 -f $_.FullName
  if ($LASTEXITCODE -ne 0) { throw "Migration failed: $($_.Name)" }
}
& "$pgBin\psql.exe" -h 127.0.0.1 -p 55441 -U postgres -d postgres -v ON_ERROR_STOP=1 -f 'tests/database/status-transitions.sql'
if ($LASTEXITCODE -ne 0) { throw 'Transition tests failed' }
& "$pgBin\psql.exe" -h 127.0.0.1 -p 55441 -U postgres -d postgres -v ON_ERROR_STOP=1 -f 'tests/database/workflow-integrity.sql'
if ($LASTEXITCODE -ne 0) { throw 'Integrity tests failed' }
& "$pgBin\pg_ctl.exe" -D '.prajasetu-isolated-pg' -m fast stop
if ($LASTEXITCODE -ne 0) { throw 'Server stop failed; do not remove its files' }
$target = (Resolve-Path -LiteralPath '.prajasetu-isolated-pg').Path
$expected = Join-Path (Get-Location).Path '.prajasetu-isolated-pg'
if ($target -ne $expected) { throw 'Unexpected cleanup target' }
Remove-Item -LiteralPath $target -Recurse -Force
```

If any command fails, stop only the new cluster using the shown `pg_ctl ... stop` command before cleanup. Never redirect these commands to an existing server. Test results: 847 combinations of 11 source statuses × 11 target statuses × seven actor configurations; nine required-field checks; an in-scope multi-role case and missing-subject case; and a synthetic assignment, field enquiry, visit, ATR submission and review approval. Access denial and accepted transitions assert status and audit counts. The tests do not verify actual signed JWTs, HTTP API behavior, simultaneous requests, every field on audit entries, or deployed Supabase policies.

## Required actual Supabase verification

Prerequisites: a **separate disposable checkout**, a working Docker daemon, the Supabase CLI, `psql`, fictional test data, and no production credentials. Ensure the checkout contains migrations 0001–0016 and this test script. In that checkout only:

```powershell
supabase init
supabase start
supabase status
```

Verify `supabase status` identifies only the local instance, including its local DB port, and that it is disposable. After that verification, run `supabase db reset --local` to recreate that local database and apply the migrations. This is destructive to the local instance; do not run it against any linked or remote database. Use the DB connection information from the local status output to run the test below; do not use `postgres-supabase-stubs.sql` on Supabase:

```powershell
psql -h 127.0.0.1 -p 54322 -U postgres -d postgres -v ON_ERROR_STOP=1 -f tests/database/status-transitions.sql
```

The default local Supabase DB port is often 54322; use the port displayed by **that local instance**, and supply its local-only password securely if prompted. A successful SQL harness is necessary but insufficient: it sets claims directly rather than verifying a JWT signature.

Create fictional, local-only users through local Supabase Auth for MPDO, GRO, secretary, reviewer, inactive, out-of-scope and combined-role cases. With their **signed** access tokens, call the local PostgREST `/rest/v1/rpc/update_grievance_status` endpoint directly, not the Next.js route. Use isolated grievance fixtures for each case. Check all source/target pairs and roles, whitespace/missing descriptions and destinations, closed/reopen attempts, cross-mandal/department access, no JWT, invalid JWT, anon role, combined-role matching and mismatching scopes, and concurrent updates. Assert HTTP status, SQLSTATE, actual row state and authenticated audit actor. Exercise the real app/API happy paths for assignment, clarification, field visit, ATR submission and reviewer approval/return, and confirm role-specific UI actions match the stricter scope. Test failures and rollback on every boundary. A comprehensive signed-JWT/PostgREST matrix remains outstanding. An opt-in actual local Supabase officer journey is included in tests/e2e/officer-workflow.spec.ts; see the demo guide.

Only proceed to table-write/RLS remediation after the Supabase checks pass and the SQL/function privileges and scope changes receive independent review. Stop the disposable local stack with `supabase stop` when done. If Docker is responsive, the previously stuck test container may be inspected with `docker ps -a --filter name=prajasetu-0015-isolated-audit` and removed using `docker rm --force prajasetu-0015-isolated-audit` after verifying that exact name.

## Kenpath extension

The new integrity suite exercises direct-write denial, idempotent visit/evidence metadata retries, stale ATR saves/submission, return/rejection/resubmission/approval, current-report checks, history actors/counts, the security-invoker queue view and Storage read policies after closure. Stand-ins include object owner and metadata fields for these tests. They do not reproduce signed Auth JWTs, PostgREST or the real Storage HTTP service. Use KENPATH-DEMO-GUIDE.md for the opt-in actual local Supabase browser test. No real provider generation or hosted migration is performed by these SQL scripts.
