import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/lib/utils/api-response";
import { mapSupabaseRpcError } from "@/lib/utils/supabase-error";
import type { Database, ReviewDecisionType } from "@/types/database";

type Client = SupabaseClient<Database>;

export async function recordReviewDecision(
  client: Client,
  params: {
    atrReportId: string;
    decision: ReviewDecisionType;
    reason?: string;
    destinationAuthority?: string;
  },
) {
  const { data, error } = await client.rpc("record_review_decision", {
    p_atr_report_id: params.atrReportId,
    p_decision: params.decision,
    p_reason: params.reason ?? null,
    p_destination_authority: params.destinationAuthority ?? null,
  });

  if (error) {
    throw mapSupabaseRpcError(error);
  }
  if (!data) {
    throw new ApiError("NOT_FOUND", "ATR report not found.");
  }

  return data;
}
