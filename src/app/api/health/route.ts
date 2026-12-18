import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { isOpenAiConfigured, isSupabaseConfigured } from "@/config/env";

/**
 * GET /api/health
 *
 * Reports whether the app is running and whether its external
 * integrations are configured — never the credential values themselves.
 */
export async function GET() {
  try {
    return apiSuccess({
      status: "ok" as const,
      timestamp: new Date().toISOString(),
      integrations: {
        supabaseConfigured: isSupabaseConfigured(),
        openAiConfigured: isOpenAiConfigured(),
      },
    });
  } catch (error) {
    return apiErrorFromException(error);
  }
}
