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
    console.error("Usage: node scripts/verify-atr.mjs <gro-password> <mpdo-password> [reference-number]");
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
  if (grievanceError) throw new Error(`Could not read ${grievanceReference}: ${grievanceError.message}`);
  console.log(`   Status: ${grievance.status}`);

  if (!["action_in_progress", "returned_for_action"].includes(grievance.status)) {
    throw new Error(
      `${grievanceReference} must be action_in_progress or returned_for_action (got "${grievance.status}"). Run verify-field-enquiry.mjs on it first.`,
    );
  }

  console.log("2. Recording a departmental action...");
  const { data: actionRecord, error: actionError } = await gro
    .from("action_records")
    .insert({
      grievance_id: grievance.id,
      recorded_by: (await gro.auth.getUser()).data.user.id,
      action_type: "action_taken",
      description_te: "పూడిక తొలగించి కాలువను శుభ్రం చేయించాం.",
      description_en: "Desilted and cleaned the drain.",
    })
    .select()
    .single();
  if (actionError) throw new Error(`Recording the action failed: ${actionError.message}`);
  console.log(`   OK — action record ${actionRecord.id} recorded`);

  console.log("3. Confirming the MPDO cannot record an action...");
  const mpdo = await signIn(MPDO_EMAIL, mpdoPassword);
  const { error: wrongRoleError } = await mpdo.from("action_records").insert({
    grievance_id: grievance.id,
    recorded_by: (await mpdo.auth.getUser()).data.user.id,
    action_type: "action_taken",
    description_te: "test",
  });
  console.log(
    wrongRoleError
      ? `   OK — rejected as expected (RLS denied the insert)`
      : "   UNEXPECTED: MPDO was allowed to record an action!",
  );

  console.log("4. Saving an ATR draft...");
  const { data: draft, error: draftError } = await gro
    .from("atr_reports")
    .insert({
      grievance_id: grievance.id,
      prepared_by: (await gro.auth.getUser()).data.user.id,
      complaint_summary_te: "కాలువలో పూడిక పేరుకుపోయిందని ఫిర్యాదు.",
      actions_taken_te: "పూడిక తొలగించి కాలువను శుభ్రం చేయించాం.",
      resolution_outcome_te: "నీటి ప్రవాహం పునరుద్ధరించబడింది.",
      pending_actions: [],
    })
    .select()
    .single();
  if (draftError) throw new Error(`Saving the ATR draft failed: ${draftError.message}`);
  console.log(`   OK — ATR draft ${draft.id} saved (status: ${draft.status})`);

  console.log("5. Confirming an incomplete ATR cannot be submitted...");
  const { data: incompleteDraft, error: incompleteError } = await gro
    .from("atr_reports")
    .insert({
      grievance_id: grievance.id,
      prepared_by: (await gro.auth.getUser()).data.user.id,
    })
    .select()
    .single();
  if (incompleteError) throw new Error(`Saving the incomplete draft failed: ${incompleteError.message}`);
  const { error: incompleteSubmitError } = await gro.rpc("submit_atr_report", {
    p_atr_report_id: incompleteDraft.id,
  });
  console.log(
    incompleteSubmitError
      ? `   OK — rejected as expected (${incompleteSubmitError.code}: ${incompleteSubmitError.message})`
      : "   UNEXPECTED: an incomplete ATR was submitted!",
  );
  await gro.from("atr_reports").delete().eq("id", incompleteDraft.id);

  console.log("6. Submitting the complete ATR...");
  const { data: submitted, error: submitError } = await gro.rpc("submit_atr_report", {
    p_atr_report_id: draft.id,
  });
  if (submitError) throw new Error(`submit_atr_report failed: ${submitError.message}`);
  console.log(`   OK — ATR status is now "${submitted.status}"`);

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
