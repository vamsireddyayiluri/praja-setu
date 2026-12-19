import { saveFixtureDraft } from "./_workflow.mjs";
// End-to-end smoke test of action records + ATR draft/submit against the
// real Supabase project, signed in as the GRO demo account. Does not
// exercise the AI-draft generation itself (that lives in application code,
// not the database) — see verify-openai.mjs for a direct OpenAI
// connectivity check, and test the "Generate AI draft" button in the
// browser for the full integrated path.
import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal } from "./_env.mjs";

const env = loadEnvLocal();
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const GRO_EMAIL = "gro.demo@prajasetu.test";
const MPDO_EMAIL = "mpdo.demo@prajasetu.test";

function clientFor() {
  return createClient(supabaseUrl, publishableKey, { auth: { persistSession: false } });
}

async function signIn(email, password) {
  const client = clientFor();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(`Sign-in failed for ${email}: ${error.message}`);
  return client;
}

async function main() {
  const [, , groPassword, mpdoPassword, referenceNumber] = process.argv;
  if (!groPassword || !mpdoPassword) {
    console.error(
      "Usage: node scripts/verify-atr.mjs <gro-password> <mpdo-password> [reference-number]",
    );
    process.exitCode = 1;
    return;
  }
  const grievanceReference = referenceNumber || "DEMO-GRV-0002";

  console.log(`1. Signing in as GRO to read ${grievanceReference}...`);
  const gro = await signIn(GRO_EMAIL, groPassword);

  const { data: grievance, error: grievanceError } = await gro
    .from("grievances")
    .select("id, status")
    .eq("reference_number", grievanceReference)
    .single();
  if (grievanceError)
    throw new Error(`Could not read ${grievanceReference}: ${grievanceError.message}`);
  console.log(`   Status: ${grievance.status}`);

  if (!["action_in_progress", "returned_for_action"].includes(grievance.status)) {
    throw new Error(
      `${grievanceReference} must be action_in_progress or returned_for_action (got "${grievance.status}"). Run verify-field-enquiry.mjs on it first.`,
    );
  }

  console.log("2. Recording a fictional departmental action through the checked RPC...");
  const action = await gro.rpc("record_department_action", {
    p_grievance_id: grievance.id,
    p_content: {
      action_type: "action_taken",
      description_te: "పూడిక తొలగించి కాలువను శుభ్రం చేశాం.",
      description_en: "Fictional desilting completed.",
    },
  });
  if (action.error) throw action.error;
  console.log("3. Confirming MPDO cannot record the departmental action...");
  const mpdo = await signIn(MPDO_EMAIL, mpdoPassword);
  const denied = await mpdo.rpc("record_department_action", {
    p_grievance_id: grievance.id,
    p_content: { action_type: "action_taken", description_te: "test" },
  });
  if (!denied.error) throw new Error("MPDO unexpectedly recorded an action");
  console.log("4. Saving an incomplete fictional draft...");
  let draft = await saveFixtureDraft(gro, grievance.id, {});
  console.log("5. Confirming incomplete submission is rejected...");
  const incomplete = await gro.rpc("submit_atr_report", {
    p_atr_report_id: draft.id,
    p_expected_updated_at: draft.updated_at,
  });
  if (!incomplete.error || incomplete.error.code !== "P0001")
    throw new Error("Incomplete ATR was not rejected by the expected business rule");
  console.log("6. Saving and submitting the complete fictional ATR...");
  draft = await saveFixtureDraft(gro, grievance.id, {
    complaint_summary_te: "కాలువలో పూడిక పేరుకుపోయింది.",
    actions_taken_te: "పూడిక తొలగించాం.",
    resolution_outcome_te: "నీటి ప్రవాహం పునరుద్ధరించాం.",
    pending_actions: [],
  });
  const { data: submitted, error: submitError } = await gro.rpc("submit_atr_report", {
    p_atr_report_id: draft.id,
    p_expected_updated_at: draft.updated_at,
  });
  if (submitError) throw submitError;
  if (submitted.status !== "submitted") throw new Error("ATR was not submitted");
  const { data: afterGrievance, error: afterError } = await gro
    .from("grievances")
    .select("status")
    .eq("id", grievance.id)
    .single();
  if (afterError) throw new Error(`Could not re-read grievance status: ${afterError.message}`);
  console.log(`   Grievance status is now "${afterGrievance.status}" (expected atr_submitted)`);

  console.log("\nATR verification complete.");
}

main().catch((error) => {
  console.error("ATR verification failed:", error);
  process.exitCode = 1;
});
