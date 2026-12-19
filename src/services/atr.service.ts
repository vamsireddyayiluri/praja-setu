import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/lib/utils/api-response";
import { mapSupabaseRpcError } from "@/lib/utils/supabase-error";
import type { Database } from "@/types/database";

type Client = SupabaseClient<Database>;

interface AtrDraftContent {
  complaintSummaryTe?: string;
  enquiryFindingsTe?: string;
  actionsTakenTe?: string;
  resolutionOutcomeTe?: string;
  pendingActions?: string[];
  evidenceReferences?: string[];
}

/** Writes use the validated transactional RPCs in migration 0016; actor identity is derived in PostgreSQL. */
export async function saveAtrDraft(
  client: Client,
  params: {
    grievanceId: string;
    preparedBy: string;
    expectedUpdatedAt?: string | null;
    content: AtrDraftContent;
  },
) {
  const { data, error } = await client.rpc("save_atr_draft", {
    p_grievance_id: params.grievanceId,
    p_expected_updated_at: params.expectedUpdatedAt ?? null,
    p_content: {
      complaint_summary_te: params.content.complaintSummaryTe ?? "",
      enquiry_findings_te: params.content.enquiryFindingsTe ?? "",
      actions_taken_te: params.content.actionsTakenTe ?? "",
      resolution_outcome_te: params.content.resolutionOutcomeTe ?? "",
      pending_actions: params.content.pendingActions ?? [],
      evidence_references: params.content.evidenceReferences ?? [],
    },
  });
  if (error) throw mapSupabaseRpcError(error);
  if (!data) throw new ApiError("NOT_FOUND", "ATR unavailable.");
  return data;
}

export async function submitAtrReport(
  client: Client,
  atrReportId: string,
  expectedUpdatedAt?: string,
) {
  const { data, error } = await client.rpc("submit_atr_report", {
    p_atr_report_id: atrReportId,
    p_expected_updated_at: expectedUpdatedAt ?? null,
  });

  if (error) {
    throw mapSupabaseRpcError(error);
  }
  if (!data) {
    throw new ApiError("NOT_FOUND", "ATR report not found.");
  }

  return data;
}
