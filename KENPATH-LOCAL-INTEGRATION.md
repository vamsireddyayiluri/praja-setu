# PrajaSetu local integration

PrajaSetu runs in Next.js and uses the Supabase gateway, PostgreSQL, Auth, PostgREST, and private Storage. Storage keeps the files and PostgreSQL keeps the evidence links. RabbitMQ, Redis, Realtime, Edge Functions, and an SMTP server are outside this workflow. The integration run deliberately leaves the OpenAI key blank to exercise the officers’ manual path.

## Prepare a new test stack

Use Node.js 22, the Supabase CLI 3.7.0, and a responsive Docker Linux engine. On Windows, check `wsl --list --verbose` and `docker --context desktop-linux version` first. Both should return promptly, and Docker should show a server version. Docker Desktop’s host log is under `%LOCALAPPDATA%\Docker\log\host`. [Docker troubleshooting](https://docs.docker.com/desktop/troubleshoot-and-support/troubleshoot/)

From the repository root, prepare an independent CLI project. The command prints its path. Each call uses a new project ID, copies the numbered migrations and reference seed, and leaves the app’s `.env.local` and Supabase link alone. It defaults to API port `55421`, database port `55422`, and shadow port `55420`. Pick another range if any of these ports is occupied.

```powershell
$phase2Project = node scripts/prepare-local-integration.mjs 55421
$env:SUPABASE_TELEMETRY_DISABLED = 'true'
supabase start --workdir "$phase2Project"
if ($LASTEXITCODE -ne 0) { throw 'Local Supabase startup did not succeed.' }
```

Use the CLI’s fresh-start migration and seed process. Verify schema version `16` and one mandal, two panchayats, and two departments. If the fresh stack has initialized its infrastructure but skipped migrations, confirm the new project’s work directory and endpoint, then use `supabase db push --include-seed --skip-vault --workdir "$phase2Project"`. CLI 3.7.0 targets the local project by default. Retain existing Docker volumes and data. [Supabase CLI local development](https://supabase.com/docs/guides/local-development/cli/getting-started)

## Verify the stack and run the officer journeys

Use `supabase status --workdir "$phase2Project" -o json` to obtain the local URL and keys. Load the result into shell memory and verify the port before using the keys. Keep any generated credentials in the ignored project directory.

```powershell
$phase2Status = supabase status --workdir "$phase2Project" -o json | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or !$phase2Status.API_URL) { throw 'Local status unavailable.' }
$phase2Api = [uri]$phase2Status.API_URL
if (!$phase2Api.IsLoopback -or $phase2Api.Port -ne 55421) { throw 'Unexpected test API address.' }
$env:KENPATH_E2E_LOCAL = '1'
$env:KENPATH_TEST_SUPABASE_URL = $phase2Api.GetLeftPart([System.UriPartial]::Authority)
$env:KENPATH_TEST_PUBLISHABLE_KEY = if ($phase2Status.PUBLISHABLE_KEY) { $phase2Status.PUBLISHABLE_KEY } else { $phase2Status.ANON_KEY }
$env:KENPATH_TEST_SERVICE_KEY = if ($phase2Status.SECRET_KEY) { $phase2Status.SECRET_KEY } else { $phase2Status.SERVICE_ROLE_KEY }
$env:PORT = '3112'
$env:PLAYWRIGHT_BASE_URL = 'http://127.0.0.1:3112'
# Optional on Windows when Edge is installed
$env:PLAYWRIGHT_CHANNEL = 'msedge'
```

Check `pg_isready -h 127.0.0.1 -p 55422`, `/auth/v1/health`, `/rest/v1/` with the local publishable key, and `/storage/v1/status`. Then run the commands below. `db:verify` confirms the schema-version RPC. The browser test additionally checks real Auth login, PostgREST row filtering, Storage upload and signing, and the workflow using new fictional records per test.

```powershell
npm run db:verify
npm run demo:accounts | Out-File (Join-Path $phase2Project 'users.txt')
npm run demo:grievances
npm run test:e2e -- --workers=1 --reporter=list
```

The test interrupts metadata linking after uploading evidence, reloads the saved visit, retries the same file twice, and verifies one attachment event. It checks a returned ATR, rejection of a stale review, rejection with a reason, resubmission, approval, and a byte-for-byte evidence download after closure. It also checks that an authenticated officer outside the case scope cannot read it or sign its file and that the ATR and review screens remain usable when AI is unavailable. Both browser projects run the journey when `KENPATH_E2E_LOCAL=1`.

A passing unauthenticated smoke test indicates that the Next.js process and public pages responded. An authenticated journey requires the live local stack and must appear as passed in the Playwright results. Fixture rows remain in the dedicated project for inspection.
