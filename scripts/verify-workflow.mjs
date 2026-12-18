// End-to-end smoke test of the assignment + status-transition RPCs against
// the real Supabase project, signed in as the actual demo officer accounts
// (not the service role), so RLS and the auth.uid()-based checks in
// public.assign_grievance() / public.update_grievance_status() are
// genuinely exercised. Read/write; safe to re-run (uses the existing demo
// data and only moves DEMO-GRV-0001 forward through states it can reach).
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
  const [, , mpdoPassword, groPassword] = process.argv;
  if (!mpdoPassword || !groPassword) {
    console.error(
      "Usage: node scripts/verify-workflow.mjs <mpdo-password> <gro-password>\n" +
        "(the passwords printed by `npm run demo:accounts`)",
    );
    process.exitCode = 1;
    return;
  }

  console.log("1. Signing in as MPDO...");
  const mpdo = await signIn(MPDO_EMAIL, mpdoPassword);

  const { data: grievance, error: grievanceError } = await mpdo
    .from("grievances")
    .select("id, status, assigned_gro_id")
    .eq("reference_number", "DEMO-GRV-0001")
    .single();
  if (grievanceError) throw new Error(`Could not read DEMO-GRV-0001: ${grievanceError.message}`);
  console.log(`   Found DEMO-GRV-0001 (status: ${grievance.status})`);

  const { data: groProfile, error: groError } = await mpdo
    .from("profiles")
    .select("id, full_name")
    .eq("full_name", "Demo Departmental GRO")
    .single();
  if (groError) throw new Error(`Could not find the GRO profile: ${groError.message}`);

  console.log("2. Assigning DEMO-GRV-0001 to the GRO demo account...");
  const { data: assigned, error: assignError } = await mpdo.rpc("assign_grievance", {
    p_grievance_id: grievance.id,
    p_assigned_to: groProfile.id,
    p_reason: grievance.assigned_gro_id ? "Workflow verification re-run." : null,
  });
  if (assignError) throw new Error(`assign_grievance failed: ${assignError.message}`);
  console.log(`   OK — status is now "${assigned.status}", assigned_gro_id=${assigned.assigned_gro_id}`);

  console.log("3. Signing in as the GRO...");
  const gro = await signIn(GRO_EMAIL, groPassword);

  console.log("4. Transitioning assigned -> under_review...");
  const { data: underReview, error: reviewError } = await gro.rpc("update_grievance_status", {
    p_grievance_id: grievance.id,
    p_new_status: "under_review",
    p_description: "GRO started reviewing the complaint.",
  });
  if (reviewError) throw new Error(`update_grievance_status (under_review) failed: ${reviewError.message}`);
  console.log(`   OK — status is now "${underReview.status}"`);

  console.log("5. Transitioning under_review -> awaiting_clarification...");
  const { data: clarification, error: clarificationError } = await gro.rpc("update_grievance_status", {
    p_grievance_id: grievance.id,
    p_new_status: "awaiting_clarification",
    p_description: "Requested the exact drain location from the petitioner.",
  });
  if (clarificationError) {
    throw new Error(`update_grievance_status (awaiting_clarification) failed: ${clarificationError.message}`);
  }
  console.log(`   OK — status is now "${clarification.status}"`);

  console.log("6. Transitioning awaiting_clarification -> under_review...");
  const { data: backToReview, error: backError } = await gro.rpc("update_grievance_status", {
    p_grievance_id: grievance.id,
    p_new_status: "under_review",
    p_description: "Petitioner confirmed the location.",
  });
  if (backError) throw new Error(`update_grievance_status (under_review again) failed: ${backError.message}`);
  console.log(`   OK — status is now "${backToReview.status}"`);

  console.log("7. Confirming a no-op transition is rejected...");
  const { error: noopError } = await gro.rpc("update_grievance_status", {
    p_grievance_id: grievance.id,
    p_new_status: "under_review",
  });
  console.log(
    noopError
      ? `   OK — rejected as expected (${noopError.code}: ${noopError.message})`
      : "   UNEXPECTED: no-op transition was accepted!",
  );

  console.log("8. Confirming the Panchayat Secretary cannot assign grievances...");
  const { error: wrongRoleError } = await gro.rpc("assign_grievance", {
    p_grievance_id: grievance.id,
    p_assigned_to: groProfile.id,
  });
  console.log(
    wrongRoleError
      ? `   OK — rejected as expected (${wrongRoleError.code}: ${wrongRoleError.message})`
      : "   UNEXPECTED: GRO was allowed to assign a grievance!",
  );

  console.log("\nWorkflow verification complete.");
}

main().catch((error) => {
  console.error("Workflow verification failed:", error);
  process.exitCode = 1;
});
