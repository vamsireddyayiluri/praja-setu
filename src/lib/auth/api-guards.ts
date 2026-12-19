import { ApiError } from "@/lib/utils/api-response";
import { getCurrentUser, hasAnyRole, type CurrentUser } from "@/lib/auth/session";
import type { AppRole } from "@/types/database";

/**
 * Auth guards for Route Handlers. Unlike src/lib/auth/guards.ts (which
 * redirects, for use in page Server Components), these throw an ApiError so
 * route handlers can catch it with apiErrorFromException() and return a
 * proper JSON error response with the right HTTP status.
 */
export async function requireApiUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || !user.isActive) {
    throw new ApiError("UNAUTHENTICATED", "Sign in required.");
  }
  return user;
}

export async function requireApiRole(roles: AppRole[]): Promise<CurrentUser> {
  const user = await requireApiUser();
  if (!hasAnyRole(user, roles)) {
    throw new ApiError("FORBIDDEN", "You do not have permission to perform this action.");
  }
  return user;
}
