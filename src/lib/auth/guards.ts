import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser, hasAnyRole, type CurrentUser } from "@/lib/auth/session";
import type { AppRole } from "@/types/database";

/**
 * Redirects to /login if nobody is signed in. Use at the top of a protected
 * Server Component page. This is a convenience on top of src/proxy.ts (which
 * already redirects unauthenticated requests) — defense-in-depth, not the
 * only check, per TECHNICAL_ARCHITECTURE.md section 8: "Hiding a button is
 * not authorization."
 */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !user.isActive) {
    redirect("/login");
  }
  return user;
}

/**
 * Redirects to /login if nobody is signed in, or to /dashboard if the
 * signed-in officer does not hold one of the required roles.
 */
export async function requireRole(roles: AppRole[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!hasAnyRole(user, roles)) {
    redirect("/dashboard?error=forbidden");
  }
  return user;
}
