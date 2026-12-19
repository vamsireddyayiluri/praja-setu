// Inserts a couple of fictional sample grievances (via the service role, so
// this bypasses the grievances_insert_mpdo RLS policy intentionally — it is
// a one-off test-data seeding script, not part of the application) so the
// assignment/transition workflow has something real to exercise. Safe to
// re-run: skips any reference_number that already exists.
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseServiceClientEnv } from "./_env.mjs";

const { supabaseUrl, serviceRoleKey } = requireSupabaseServiceClientEnv();
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Ids seeded by supabase/seed.sql.
const MANDAL_ID = "11111111-1111-1111-1111-111111111111";
const GRAM_PANCHAYAT_1 = "22222222-2222-2222-2222-222222222221";
const GRAM_PANCHAYAT_2 = "22222222-2222-2222-2222-222222222222";

const DAY_MS = 24 * 60 * 60 * 1000;

const SAMPLE_GRIEVANCES = [
  {
    reference_number: "DEMO-GRV-0001",
    reference_type: "demo_synthetic",
    registered_at: new Date(Date.now() - 5 * DAY_MS).toISOString(),
    source: "demo_seed",
    applicant_name: "Lakshmi Devi (fictional)",
    applicant_phone: "9000000001",
    original_complaint_te:
      "మా వీధి కాలువలో పూడిక పేరుకుపోయి మురుగు నీరు రోడ్డు మీదకు వస్తోంది. దయచేసి తక్షణమే శుభ్రం చేయించండి.",
    mandal_id: MANDAL_ID,
    gram_panchayat_id: GRAM_PANCHAYAT_1,
    issue_category: "Blocked village drain",
    asset_type: "drain",
  },
  {
    reference_number: "DEMO-GRV-0002",
    reference_type: "demo_synthetic",
    registered_at: new Date(Date.now() - 2 * DAY_MS).toISOString(),
    source: "demo_seed",
    applicant_name: "Ramulu (fictional)",
    applicant_phone: "9000000002",
    original_complaint_te: "మా పంచాయతీ పరిధిలోని కాలువ గోడ పగిలిపోయి, వర్షం వచ్చినప్పుడు నీరు ఇళ్లలోకి వస్తోంది.",
    mandal_id: MANDAL_ID,
    gram_panchayat_id: GRAM_PANCHAYAT_2,
    issue_category: "Damaged drainage infrastructure",
    asset_type: "drain",
  },
];

for (const [index, scenario] of ["SUCCESS", "RETURN", "REJECT"].entries()) {
  SAMPLE_GRIEVANCES.push({
    ...SAMPLE_GRIEVANCES[0],
    reference_number: "DEMO-KP-" + scenario,
    applicant_name: "Fictional Kenpath resident " + (index + 1),
    registered_at: new Date(Date.now() - (index + 1) * DAY_MS).toISOString(),
    due_at: new Date(Date.now() + (index === 1 ? -1 : index + 1) * DAY_MS).toISOString(),
    source: "kenpath_fictional_demo",
  });
}

async function main() {
  for (const grievance of SAMPLE_GRIEVANCES) {
    const { data: existing, error: lookupError } = await supabase
      .from("grievances")
      .select("id")
      .eq("reference_number", grievance.reference_number)
      .maybeSingle();

    if (lookupError) {
      throw new Error(`Checking ${grievance.reference_number} failed: ${lookupError.message}`);
    }
    if (existing) {
      console.log(`Skipping ${grievance.reference_number} (already exists).`);
      continue;
    }

    const { error } = await supabase.from("grievances").insert(grievance);
    if (error) {
      throw new Error(`Inserting ${grievance.reference_number} failed: ${error.message}`);
    }
    console.log(`Inserted ${grievance.reference_number}.`);
  }
}

main().catch((error) => {
  console.error("Failed to seed sample grievances:", error);
  process.exitCode = 1;
});
