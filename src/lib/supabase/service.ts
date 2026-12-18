import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabaseServiceRoleKey, isSupabaseServiceRoleConfigured } from "@/config/env";
import type { Database } from "@/types/database";

/**
 * Service-role Supabase client. Bypasses Row Level Security entirely —
 * use only for trusted, server-only administrative operations (e.g. demo
 * account/profile provisioning scripts). Never import this module from
 * a Client Component or expose its output to the browser.
 */
export function createServiceRoleClient() {
  if (!isSupabaseServiceRoleConfigured()) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not configured. This client must only be used for trusted server-side administrative tasks.",
    );
  }

  return createSupabaseClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    getSupabaseServiceRoleKey(),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
