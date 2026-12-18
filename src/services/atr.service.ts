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

/**
 * Creates or updates the GRO's current draft ATR for a grievance. No RPC is
 * needed: atr_reports_insert / atr_reports_update already allow this
 * directly (see 0007_functions_and_rls.sql), since no grievance status
 * change happens until public.submit_atr_report() is called separately.
 *
 * At most one `draft` ATR per grievance is expected at a time; if one
 * already exists it is updated in place rather than creating a duplicate.
 */
export async function saveAtrDraft(
  client: Client,
  params: { grievanceId: string; preparedBy: string; content: AtrDraftContent },
) {
  const { data: existingDraft, error: lookupError } = await client
    .from("atr_reports")
    .select("id")
    .eq("grievance_id", params.grievanceId)
    .eq("status", "draft")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (lookupError) {
    throw mapSupabaseRpcError(lookupError);
  }

  const content = {
    complaint_summary_te: params.content.complaintSummaryTe,
    enquiry_findings_te: params.content.enquiryFindingsTe,
    actions_taken_te: params.content.actionsTakenTe,
    resolution_outcome_te: params.content.resolutionOutcomeTe,
    pending_actions: params.content.pendingActions,
    evidence_references: params.content.evidenceReferences,
  };

  if (existingDraft) {
    const { data, error } = await client
      .from("atr_reports")
      .update(content)
      .eq("id", existingDraft.id)
      .select()
      .single();
    if (error) {
      throw mapSupabaseRpcError(error);
    }
    return data;
  }

  const { data, error } = await client
    .from("atr_reports")
    .insert({ grievance_id: params.grievanceId, prepared_by: params.preparedBy, ...content })
    .select()
    .single();
  if (error) {
    throw mapSupabaseRpcError(error);
  }
  return data;
}

export async function submitAtrReport(client: Client, atrReportId: string) {
  const { data, error } = await client.rpc("submit_atr_report", { p_atr_report_id: atrReportId });

  if (error) {
    throw mapSupabaseRpcError(error);
  }
  if (!data) {
    throw new ApiError("NOT_FOUND", "ATR report not found.");
  }

  return data;
}
