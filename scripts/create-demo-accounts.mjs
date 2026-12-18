// Creates (or updates) four fictional demo officer accounts and their
// profiles, one per PrajaSetu role, using the Supabase Admin API. Safe to
// re-run: existing users are detected by email and only their profile is
// upserted (passwords are not reset for accounts that already exist).
//
// Requires the reference data from supabase/seed.sql (via apply_all.sql) to
// already exist, since profiles reference mandals/gram_panchayats/departments.
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseServiceClientEnv } from "./_env.mjs";

const { supabaseUrl, serviceRoleKey } = requireSupabaseServiceClientEnv();
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// Ids seeded by supabase/seed.sql.
const MANDAL_ID = "11111111-1111-1111-1111-111111111111";
const GRAM_PANCHAYAT_ID = "22222222-2222-2222-2222-222222222221";
const DEPARTMENT_ID = "33333333-3333-3333-3333-333333333332";

const DEMO_ACCOUNTS = [
  {
    email: "mpdo.demo@prajasetu.test",
    fullName: "Demo MPDO",
    roles: ["mpdo"],
    profileScope: { mandal_id: MANDAL_ID },
  },
  {
    email: "gro.demo@prajasetu.test",
    fullName: "Demo Departmental GRO",
    roles: ["departmental_gro"],
    profileScope: { department_id: DEPARTMENT_ID },
  },
  {
    email: "secretary.demo@prajasetu.test",
    fullName: "Demo Panchayat Secretary",
    roles: ["panchayat_secretary"],
    profileScope: { gram_panchayat_id: GRAM_PANCHAYAT_ID },
  },
  {
    email: "reviewer.demo@prajasetu.test",
    fullName: "Demo Reviewer",
    roles: ["reviewer"],
    profileScope: { mandal_id: MANDAL_ID },
  },
];

function randomPassword() {
  const random = () => Math.random().toString(36).slice(2, 10);
  return `Pj-${random()}-${random()}!1`;
}

async function findUserByEmail(email) {
  // The demo account list is tiny; a single page covers it.
  const { data, error } = await supabase.auth.admin.listUsers({ perPage: 200 });
  if (error) throw error;
  return data.users.find((user) => user.email === email) ?? null;
}

async function main() {
  const summary = [];

  for (const account of DEMO_ACCOUNTS) {
    let user = await findUserByEmail(account.email);
    let password = null;

    if (!user) {
      password = randomPassword();
      const { data, error } = await supabase.auth.admin.createUser({
        email: account.email,
        password,
        email_confirm: true,
      });
      if (error) throw new Error(`Creating ${account.email} failed: ${error.message}`);
      user = data.user;
    }

    const { error: profileError } = await supabase.from("profiles").upsert({
      id: user.id,
      full_name: account.fullName,
      roles: account.roles,
      is_active: true,
      ...account.profileScope,
    });
    if (profileError) {
      throw new Error(`Upserting profile for ${account.email} failed: ${profileError.message}`);
    }

    summary.push({
      email: account.email,
      roles: account.roles.join(", "),
      password: password ?? "(unchanged — account already existed)",
    });
  }

  console.log("\nDemo officer accounts ready (fictional data — do not reuse real credentials):\n");
  for (const row of summary) {
    console.log(`  ${row.roles.padEnd(22)} ${row.email.padEnd(32)} ${row.password}`);
  }
  console.log(
    "\nSave any newly generated passwords now — they are not stored anywhere and cannot be recovered. Sign in at /login.",
  );
}

main().catch((error) => {
  console.error("Failed to create demo accounts:", error);
  process.exitCode = 1;
});
