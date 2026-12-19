import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getServerLocale } from "@/i18n/get-server-locale";
import { errorLabel } from "@/i18n/labels";

/**
 * Consistent API response envelope, matching
 * prajasetu-project-docs/docs/TECHNICAL_ARCHITECTURE.md section 10.
 */

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INVALID_WORKFLOW_TRANSITION"
  | "VALIDATION_FAILED"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

const HTTP_STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  BAD_REQUEST: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INVALID_WORKFLOW_TRANSITION: 409,
  VALIDATION_FAILED: 422,
  SERVICE_UNAVAILABLE: 503,
  INTERNAL_ERROR: 500,
};

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly details?: unknown;

  constructor(code: ApiErrorCode, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.details = details;
  }
}

export function apiSuccess<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ success: true as const, data }, init);
}

export function apiError(code: ApiErrorCode, message: string, details?: unknown) {
  return NextResponse.json(
    {
      success: false as const,
      error: { code, message, ...(details !== undefined ? { details } : {}) },
    },
    { status: HTTP_STATUS_BY_CODE[code] },
  );
}

/**
 * Converts a caught error into a consistent error response. Never leaks
 * database internals, stack traces or secrets to the client; unexpected
 * errors are logged server-side and returned as a generic INTERNAL_ERROR.
 */
export async function apiErrorFromException(error: unknown) {
  const locale = await getServerLocale().catch(() => "te" as const);
  if (error instanceof ApiError) {
    return apiError(error.code, errorLabel(error.code, locale));
  }

  if (error instanceof ZodError) {
    return apiError("VALIDATION_FAILED", errorLabel("VALIDATION_FAILED", locale));
  }

  console.error("Unhandled API error:", error);
  return apiError("INTERNAL_ERROR", errorLabel("INTERNAL_ERROR", locale));
}
