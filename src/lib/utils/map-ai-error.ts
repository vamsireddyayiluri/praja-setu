import { AiServiceError } from "@/lib/openai/types";
import { ApiError } from "@/lib/utils/api-response";

/**
 * Translates an AiServiceError (see src/lib/openai/types.ts) into the
 * matching ApiError, so routes that call src/services/ai.service.ts return
 * a consistent response the UI can distinguish from a hard failure —
 * "AI unavailable" (503) is recoverable by continuing manually, per
 * AI_GOVERNANCE_AND_PROMPTS.md section 9 ("AI failure does not block
 * manual workflow").
 */
export function mapAiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  if (error instanceof AiServiceError) {
    switch (error.code) {
      case "NOT_CONFIGURED":
        return new ApiError("SERVICE_UNAVAILABLE", error.message);
      case "RATE_LIMITED":
        return new ApiError("SERVICE_UNAVAILABLE", error.message);
      case "TIMEOUT":
        return new ApiError("SERVICE_UNAVAILABLE", error.message);
      case "INVALID_RESPONSE":
      case "UNAVAILABLE":
      default:
        return new ApiError("SERVICE_UNAVAILABLE", "AI assistance is temporarily unavailable.");
    }
  }

  console.error("Unexpected AI assist error:", error);
  return new ApiError("SERVICE_UNAVAILABLE", "AI assistance is temporarily unavailable.");
}
