import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/lib/utils/api-response";
import { mapSupabaseRpcError } from "@/lib/utils/supabase-error";
import { mapAiError } from "@/lib/utils/map-ai-error";
import { draftAtr, summarizePetition } from "@/services/ai.service";
import type { AiFeature, Database } from "@/types/database";

type Client = SupabaseClient<Database>;

async function recordAiGeneration(
  client: Client,
  params: {
    grievanceId: string;
    feature: AiFeature;
    requestedBy: string;
    model: string;
    promptVersion: string;
    inputRefs: Record<string, unknown>;
    output: Record<string, unknown>;
    generationTimeMs: number;
    inputTokens: number | null;
    outputTokens: number | null;
  },
) {
  const { error } = await client.from("ai_generations").insert({
    grievance_id: params.grievanceId,
    feature: params.feature,
    model: params.model,
    prompt_version: params.promptVersion,
    requested_by: params.requestedBy,
    input_refs: params.inputRefs,
    output: params.output,
    validation_passed: true,
  });

  // The officer already has a usable draft even if the trace record fails
  // to save; log it instead of failing the whole request.
  if (error) {
    console.error("Failed to record ai_generations entry:", error);
  }
}

async function loadGrievanceOrThrow(client: Client, grievanceId: string) {
  const { data, error } = await client
    .from("grievances")
    .select("original_complaint_te")
    .eq("id", grievanceId)
    .maybeSingle();

  if (error) {
    throw mapSupabaseRpcError(error);
  }
  if (!data) {
    throw new ApiError("NOT_FOUND", "Grievance not found.");
  }

  return data;
}

export async function generatePetitionSummary(
  client: Client,
  params: { grievanceId: string; requestedBy: string },
) {
  const grievance = await loadGrievanceOrThrow(client, params.grievanceId);

  try {
    const result = await summarizePetition({ originalComplaintTe: grievance.original_complaint_te });

    await recordAiGeneration(client, {
      grievanceId: params.grievanceId,
      feature: "petition_summary",
      requestedBy: params.requestedBy,
      model: result.metadata.model,
      promptVersion: result.metadata.promptVersion,
      inputRefs: { grievance_id: params.grievanceId },
      output: result.output,
      generationTimeMs: result.metadata.generationTimeMs,
      inputTokens: result.metadata.inputTokens,
      outputTokens: result.metadata.outputTokens,
    });

    return result.output;
  } catch (error) {
    throw mapAiError(error);
  }
}

/**
 * Gathers only verified, supplied records — the original petition, field
 * visit observations and action records already saved for this grievance —
 * before asking the AI to draft an ATR. Nothing is invented: if a category
 * of evidence is empty (e.g. no field enquiry occurred), the corresponding
 * array passed to the model is simply empty, consistent with
 * AI_GOVERNANCE_AND_PROMPTS.md section 4.
 */
export async function generateAtrDraft(
  client: Client,
  params: { grievanceId: string; requestedBy: string },
) {
  const grievance = await loadGrievanceOrThrow(client, params.grievanceId);

  const [{ data: fieldEnquiries }, { data: actionRecords }] = await Promise.all([
    client.from("field_enquiries").select("id").eq("grievance_id", params.grievanceId),
    client.from("action_records").select("description_te").eq("grievance_id", params.grievanceId),
  ]);

  const fieldEnquiryIds = (fieldEnquiries ?? []).map((enquiry) => enquiry.id);
  const { data: fieldVisits } =
    fieldEnquiryIds.length > 0
      ? await client
          .from("field_visits")
          .select("observations_te, cause_identified, action_recommended")
          .in("field_enquiry_id", fieldEnquiryIds)
      : { data: [] };

  const fieldFindings = (fieldVisits ?? []).map((visit) =>
    [visit.observations_te, visit.cause_identified, visit.action_recommended].filter(Boolean).join(" | "),
  );
  const actionDescriptions = (actionRecords ?? []).map((record) => record.description_te);

  try {
    const result = await draftAtr({
      originalComplaintTe: grievance.original_complaint_te,
      fieldFindings,
      actionRecords: actionDescriptions,
    });

    await recordAiGeneration(client, {
      grievanceId: params.grievanceId,
      feature: "atr_draft",
      requestedBy: params.requestedBy,
      model: result.metadata.model,
      promptVersion: result.metadata.promptVersion,
      inputRefs: {
        grievance_id: params.grievanceId,
        field_visit_count: fieldFindings.length,
        action_record_count: actionDescriptions.length,
      },
      output: result.output,
      generationTimeMs: result.metadata.generationTimeMs,
      inputTokens: result.metadata.inputTokens,
      outputTokens: result.metadata.outputTokens,
    });

    return result.output;
  } catch (error) {
    throw mapAiError(error);
  }
}
