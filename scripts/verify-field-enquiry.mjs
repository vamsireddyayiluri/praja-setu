// End-to-end smoke test of the field enquiry assignment + visit submission
// RPCs against the real Supabase project, signed in as the actual demo
// officer accounts. Extends scripts/verify-workflow.mjs's coverage.
//
// Prerequisite: DEMO-GRV-0002 must be `under_review` (run
// verify-workflow.mjs-style transitions first, or adjust manually) since
// public.create_field_enquiry() only allows assignment from that status.
import { createClient } from "@supabase/supabase-js";
import { loadEnvLocal } from "./_env.mjs";

const env = loadEnvLocal();
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !publishableKey) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set.");
}

const MPDO_EMAIL = "mpdo.demo@prajasetu.test";
const GRO_EMAIL = "gro.demo@prajasetu.test";
const SECRETARY_EMAIL = "secretary.demo@prajasetu.test";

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
  const [, , mpdoPassword, groPassword, secretaryPassword, referenceNumber] = process.argv;
  if (!mpdoPassword || !groPassword || !secretaryPassword) {
    console.error(
      "Usage: node scripts/verify-field-enquiry.mjs <mpdo-password> <gro-password> <secretary-password> [reference-number]",
    );
    process.exitCode = 1;
    return;
  }
  const grievanceReference = referenceNumber || "DEMO-GRV-0002";

  console.log("1. Signing in as MPDO to read current state...");
  const mpdo = await signIn(MPDO_EMAIL, mpdoPassword);

  const { data: grievance, error: grievanceError } = await mpdo
    .from("grievances")
    .select("id, status")
    .eq("reference_number", grievanceReference)
    .single();
  if (grievanceError) throw new Error(`Could not read ${grievanceReference}: ${grievanceError.message}`);
  console.log(`   ${grievanceReference} status: ${grievance.status}`);

  const { data: secretaryProfile, error: secretaryError } = await mpdo
    .from("profiles")
    .select("id")
    .eq("full_name", "Demo Panchayat Secretary")
    .single();
  if (secretaryError) throw new Error(`Could not find the Secretary profile: ${secretaryError.message}`);

  console.log("2. Signing in as GRO to assign the field enquiry...");
  const gro = await signIn(GRO_EMAIL, groPassword);

  if (grievance.status === "registered") {
    console.log(`   ${grievanceReference} is still registered — assigning it to the GRO first...`);
    const { data: groProfile, error: groProfileError } = await mpdo
      .from("profiles")
      .select("id")
      .eq("full_name", "Demo Departmental GRO")
      .single();
    if (groProfileError) throw new Error(`Could not find the GRO profile: ${groProfileError.message}`);

    const { error: assignError } = await mpdo.rpc("assign_grievance", {
      p_grievance_id: grievance.id,
      p_assigned_to: groProfile.id,
    });
    if (assignError) throw new Error(`assign_grievance failed: ${assignError.message}`);

    const { error: reviewError } = await gro.rpc("update_grievance_status", {
      p_grievance_id: grievance.id,
      p_new_status: "under_review",
      p_description: "GRO started reviewing the complaint.",
    });
    if (reviewError) throw new Error(`update_grievance_status (under_review) failed: ${reviewError.message}`);
    grievance.status = "under_review";
    console.log(`   ${grievanceReference} is now under_review.`);
  }

  let fieldEnquiryId;
  if (grievance.status === "under_review") {
    const { data: fieldEnquiry, error: feError } = await gro.rpc("create_field_enquiry", {
      p_grievance_id: grievance.id,
      p_assigned_officer_id: secretaryProfile.id,
      p_instructions: "Please inspect the damaged drain wall and note the cause.",
    });
    if (feError) throw new Error(`create_field_enquiry failed: ${feError.message}`);
    fieldEnquiryId = fieldEnquiry.id;
    console.log(`   OK — field enquiry ${fieldEnquiryId} created, grievance status is now "field_enquiry_assigned"`);
  } else {
    const { data: existing, error: existingError } = await gro
      .from("field_enquiries")
      .select("id")
      .eq("grievance_id", grievance.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    if (existingError) throw new Error(`Could not find an existing field enquiry: ${existingError.message}`);
    fieldEnquiryId = existing.id;
    console.log(`   Grievance already past under_review; reusing field enquiry ${fieldEnquiryId}`);
  }

  console.log("3. Confirming the GRO cannot submit the visit themselves...");
  const { error: wrongRoleError } = await gro.rpc("submit_field_visit", {
    p_field_enquiry_id: fieldEnquiryId,
    p_visit_date: new Date().toISOString().slice(0, 10),
    p_observations_te: "test",
  });
  console.log(
    wrongRoleError
      ? `   OK — rejected as expected (${wrongRoleError.code}: ${wrongRoleError.message})`
      : "   UNEXPECTED: GRO was allowed to submit a field visit!",
  );

  console.log("4. Signing in as the Panchayat Secretary to submit the visit...");
  const secretary = await signIn(SECRETARY_EMAIL, secretaryPassword);

  const { data: visit, error: visitError } = await secretary.rpc("submit_field_visit", {
    p_field_enquiry_id: fieldEnquiryId,
    p_visit_date: new Date().toISOString().slice(0, 10),
    p_observations_te: "కాలువ గోడ పగిలిపోయినట్లు నిర్ధారించబడింది. మరమ్మత్తు అవసరం.",
    p_cause_identified: "Structural crack from water pressure.",
    p_action_recommended: "Wall repair by PR&RD engineering team.",
    p_follow_up_required: true,
  });
  if (visitError) throw new Error(`submit_field_visit failed: ${visitError.message}`);
  console.log(`   OK — field visit ${visit.id} recorded`);

  const { data: afterGrievance, error: afterError } = await secretary
    .from("grievances")
    .select("status")
    .eq("id", grievance.id)
    .single();
  if (afterError) throw new Error(`Could not re-read grievance status: ${afterError.message}`);
  console.log(`   Grievance status is now "${afterGrievance.status}" (expected action_in_progress)`);

  console.log("5. Confirming a second submission is rejected...");
  const { error: resubmitError } = await secretary.rpc("submit_field_visit", {
    p_field_enquiry_id: fieldEnquiryId,
    p_visit_date: new Date().toISOString().slice(0, 10),
    p_observations_te: "duplicate attempt",
  });
  console.log(
    resubmitError
      ? `   OK — rejected as expected (${resubmitError.code}: ${resubmitError.message})`
      : "   UNEXPECTED: a second submission was accepted!",
  );

  console.log("\nField enquiry verification complete.");
}

main().catch((error) => {
  console.error("Field enquiry verification failed:", error);
  process.exitCode = 1;
});
