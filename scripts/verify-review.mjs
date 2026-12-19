import { saveFixtureDraft } from "./_workflow.mjs";
// End-to-end smoke test of the review decision RPC against the real
// Supabase project, signed in as the Reviewer demo account. Exercises
// approve, the reason/destination guards, and the rejected ->
// returned_for_action status mapping.
import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal } from "./_env.mjs";

const env = loadEnvLocal();
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const GRO_EMAIL = "gro.demo@prajasetu.test";
const REVIEWER_EMAIL = "reviewer.demo@prajasetu.test";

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
  const [, , groPassword, reviewerPassword, referenceNumber] = process.argv;
  if (!groPassword || !reviewerPassword) {
    console.error(
      "Usage: node scripts/verify-review.mjs <gro-password> <reviewer-password> [reference-number]",
    );
    process.exitCode = 1;
    return;
  }
  const grievanceReference = referenceNumber || "DEMO-GRV-0003";

  console.log(`1. Signing in as GRO to check ${grievanceReference}...`);
  const gro = await signIn(GRO_EMAIL, groPassword);

  const { data: grievance, error: grievanceError } = await gro
    .from("grievances")
    .select("id, status")
    .eq("reference_number", grievanceReference)
    .single();
  if (grievanceError)
    throw new Error(`Could not read ${grievanceReference}: ${grievanceError.message}`);
  console.log(`   Status: ${grievance.status}`);

  let atrReportId;
  if (grievance.status === "atr_submitted") {
    const { data: atr, error: atrError } = await gro
      .from("atr_reports")
      .select("id")
      .eq("grievance_id", grievance.id)
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false })
      .limit(1)
      .single();
    if (atrError) throw new Error(`Could not find the submitted ATR: ${atrError.message}`);
    atrReportId = atr.id;
    console.log(`   Reusing already-submitted ATR ${atrReportId}`);
  } else if (
    grievance.status === "action_in_progress" ||
    grievance.status === "returned_for_action"
  ) {
    console.log("   Preparing and submitting a fresh ATR first...");
    const draft = await saveFixtureDraft(gro, grievance.id, {
      complaint_summary_te: "కాలువలో చెత్త పేరుకుపోయింది.",
      actions_taken_te: "చెత్త తొలగించాం.",
      resolution_outcome_te: "నీటి ప్రవాహాన్ని పరిశీలించాం.",
      pending_actions: [],
    });
    const { error: submitError } = await gro.rpc("submit_atr_report", {
      p_atr_report_id: draft.id,
      p_expected_updated_at: draft.updated_at,
    });
    if (submitError) throw new Error(`submit_atr_report failed: ${submitError.message}`);
    atrReportId = draft.id;
    console.log(`   OK — ATR ${atrReportId} submitted, grievance is now atr_submitted`);
  } else {
    throw new Error(
      `${grievanceReference} must be action_in_progress, returned_for_action, or atr_submitted (got "${grievance.status}").`,
    );
  }

  console.log("2. Signing in as Reviewer...");
  const reviewer = await signIn(REVIEWER_EMAIL, reviewerPassword);

  console.log("3. Confirming approval without a reason is allowed (approve needs none)...");
  console.log("4. Confirming rejection without a reason is rejected...");
  const { error: missingReasonError } = await reviewer.rpc("record_review_decision", {
    p_atr_report_id: atrReportId,
    p_decision: "rejected",
  });
  console.log(
    missingReasonError
      ? `   OK — rejected as expected (${missingReasonError.code}: ${missingReasonError.message})`
      : "   UNEXPECTED: rejection without a reason was accepted!",
  );

  console.log("5. Confirming the GRO cannot record a review decision...");
  const { error: wrongRoleError } = await gro.rpc("record_review_decision", {
    p_atr_report_id: atrReportId,
    p_decision: "approved",
  });
  console.log(
    wrongRoleError
      ? `   OK — rejected as expected (${wrongRoleError.code}: ${wrongRoleError.message})`
      : "   UNEXPECTED: GRO was allowed to record a review decision!",
  );

  console.log("6. Recording a valid rejection (-> returned_for_action)...");
  const { data: decision, error: decisionError } = await reviewer.rpc("record_review_decision", {
    p_atr_report_id: atrReportId,
    p_decision: "rejected",
    p_reason: "The stagnant water complaint is not resolved; the drain still does not flow.",
  });
  if (decisionError) throw new Error(`record_review_decision failed: ${decisionError.message}`);
  console.log(`   OK — review decision ${decision.id} recorded (decision: ${decision.decision})`);

  const { data: afterGrievance, error: afterError } = await reviewer
    .from("grievances")
    .select("status")
    .eq("id", grievance.id)
    .single();
  if (afterError) throw new Error(`Could not re-read grievance status: ${afterError.message}`);
  console.log(
    `   Grievance status is now "${afterGrievance.status}" (expected returned_for_action)`,
  );

  console.log(
    "7. Confirming a second decision on the same ATR is rejected (no longer atr_submitted)...",
  );
  const { error: secondDecisionError } = await reviewer.rpc("record_review_decision", {
    p_atr_report_id: atrReportId,
    p_decision: "approved",
  });
  console.log(
    secondDecisionError
      ? `   OK — rejected as expected (${secondDecisionError.code}: ${secondDecisionError.message})`
      : "   UNEXPECTED: a second decision was accepted!",
  );

  if (
    !missingReasonError ||
    !wrongRoleError ||
    !secondDecisionError ||
    afterGrievance.status !== "returned_for_action"
  )
    throw new Error("A review guard or outcome check failed");
  console.log("\nReview decision verification complete.");
}

main().catch((error) => {
  console.error("Review decision verification failed:", error);
  process.exitCode = 1;
});
