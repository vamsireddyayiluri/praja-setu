import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/config/env";
import type { AppRole } from "@/types/database";

export interface CurrentUser {
  id: string;
  email: string | null;
  fullName: string;
  roles: AppRole[];
  mandalId: string | null;
  gramPanchayatId: string | null;
  departmentId: string | null;
  isActive: boolean;
}

/**
 * Resolves the signed-in officer's identity and profile for use in Server
 * Components, Server Actions and Route Handlers.
 *
 * Uses `getClaims()`, which verifies the JWT signature, rather than
 * `getSession()`/`getUser()` read from an unverified cookie. Returns `null`
 * when nobody is signed in or Supabase has not been configured yet — this
 * never fabricates a signed-in user when auth is not actually wired up.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims?.sub) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", claims.sub)
    .maybeSingle();

  if (!profile) {
    return null;
  }

  return {
    id: profile.id,
    email: claims.email ?? null,
    fullName: profile.full_name,
    roles: profile.roles,
    mandalId: profile.mandal_id,
    gramPanchayatId: profile.gram_panchayat_id,
    departmentId: profile.department_id,
    isActive: profile.is_active,
  };
}

export function hasRole(user: CurrentUser | null, role: AppRole): boolean {
  return Boolean(user?.isActive && user.roles.includes(role));
}

export function hasAnyRole(user: CurrentUser | null, roles: AppRole[]): boolean {
  return roles.some((role) => hasRole(user, role));
}
