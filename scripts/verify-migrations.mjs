// Verifies that supabase/apply_all.sql has been applied successfully by
// checking that the seeded reference data and a representative set of
// tables/functions exist. Safe to re-run; it is read-only.
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseServiceClientEnv } from "./_env.mjs";

const { supabaseUrl, serviceRoleKey } = requireSupabaseServiceClientEnv();
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const TABLES_TO_CHECK = [
  "mandals",
  "gram_panchayats",
  "departments",
  "profiles",
  "grievances",
  "grievance_assignments",
  "field_enquiries",
  "field_visits",
  "action_records",
  "atr_reports",
  "review_decisions",
  "attachments",
  "activity_logs",
  "ai_generations",
];

async function checkTable(table) {
  const { count, error } = await supabase.from(table).select("*", { count: "exact", head: true });
  if (error) {
    return { table, ok: false, detail: error.message };
  }
  return { table, ok: true, detail: `${count ?? 0} row(s)` };
}

async function main() {
  console.log("Checking PrajaSetu schema against your Supabase project...\n");

  const results = await Promise.all(TABLES_TO_CHECK.map(checkTable));
  let allOk = true;

  for (const result of results) {
    const icon = result.ok ? "OK  " : "FAIL";
    console.log(`  [${icon}] ${result.table.padEnd(24)} ${result.detail}`);
    if (!result.ok) allOk = false;
  }

  const mandals = results.find((r) => r.table === "mandals");
  if (mandals?.ok && mandals.detail.startsWith("0 row")) {
    console.log(
      "\nTables exist but mandals is empty — did supabase/apply_all.sql's seed section run?",
    );
  }

  const version = await supabase.rpc("workflow_schema_version");
  if (version.error || version.data !== 16) {
    allOk = false;
    console.error(
      "Workflow schema 0016 is not confirmed. Apply and verify the numbered migrations in an isolated environment first.",
    );
  }
  if (allOk) {
    console.log(
      "\nAll expected tables are reachable and schema version 16 is reported. This does not independently audit effective grants or RLS policies.",
    );
    console.log("Next: run `npm run demo:accounts` to create demo officer accounts.");
  } else {
    console.log(
      "\nSome tables are missing or inaccessible. Re-check that supabase/apply_all.sql ran without errors in the SQL Editor.",
    );
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Verification failed:", error);
  process.exitCode = 1;
});
