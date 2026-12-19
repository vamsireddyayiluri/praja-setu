import type { PostgrestError } from "@supabase/supabase-js";
import { ApiError } from "@/lib/utils/api-response";

/**
 * Translates a Postgres error raised by our RPC functions (see
 * supabase/migrations/0010_workflow_functions.sql) into the matching
 * ApiError, using the SQLSTATE codes those functions raise deliberately:
 *   42501 (insufficient_privilege) -> FORBIDDEN
 *   P0002 (no_data_found)          -> NOT_FOUND
 *   P0001 (raise_exception)        -> business-rule validation failure
 * Anything else is treated as an unexpected internal error so database
 * internals are never leaked to the client.
 */
export function mapSupabaseRpcError(error: PostgrestError): ApiError {
  switch (error.code) {
    case "40001":
    case "23505":
      return new ApiError("CONFLICT", "The record changed. Reload and try again.");
    case "42501":
      return new ApiError("FORBIDDEN", error.message);
    case "P0002":
      return new ApiError("NOT_FOUND", error.message);
    case "P0001":
      return new ApiError("VALIDATION_FAILED", error.message);
    default:
      console.error("Unmapped Supabase RPC error:", error);
      return new ApiError("INTERNAL_ERROR", "An unexpected database error occurred.");
  }
}
