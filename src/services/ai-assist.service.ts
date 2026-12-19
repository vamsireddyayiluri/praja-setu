import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/lib/utils/api-response";
import { mapSupabaseRpcError } from "@/lib/utils/supabase-error";
import { mapAiError } from "@/lib/utils/map-ai-error";
import {
  draftAtr,
  summarizePetition,
  structureFieldNotes,
  checkAtrCompleteness,
} from "@/services/ai.service";
import { loadGrievanceContext } from "@/services/grievance-context.service";
import type { AiFeature, Database } from "@/types/database";

type Client = SupabaseClient<Database>;

export async function generateFieldNotes(
  client: Client,
  params: { fieldEnquiryId: string; requestedBy: string; notes: string },
) {
  const { data: enquiry, error } = await client
    .from("field_enquiries")
    .select("id, grievance_id, assigned_officer_id, status")
    .eq("id", params.fieldEnquiryId)
    .maybeSingle();
  if (error) throw new ApiError("SERVICE_UNAVAILABLE", "Source unavailable.");
  if (!enquiry || enquiry.assigned_officer_id !== params.requestedBy)
    throw new ApiError("NOT_FOUND", "Assignment unavailable.");
  if (!["assigned", "in_progress"].includes(enquiry.status))
    throw new ApiError("CONFLICT", "Enquiry is already submitted.");
  try {
    const result = await structureFieldNotes({ officerNotes: params.notes });
    await recordAiGeneration(client, {
      grievanceId: enquiry.grievance_id,
      feature: "field_note_structuring",
      requestedBy: params.requestedBy,
      model: result.metadata.model,
      promptVersion: result.metadata.promptVersion,
      inputRefs: { field_enquiry_id: enquiry.id, officer_notes: params.notes },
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

export async function generateReviewCheck(
  client: Client,
  params: { atrReportId: string; requestedBy: string },
) {
  const report = await client
    .from("atr_reports")
    .select("grievance_id")
    .eq("id", params.atrReportId)
    .maybeSingle();
  if (report.error) throw new ApiError("SERVICE_UNAVAILABLE", "Source unavailable.");
  if (!report.data) throw new ApiError("NOT_FOUND", "ATR unavailable.");
  const scope = await client.rpc("can_work_grievance", {
    p_id: report.data.grievance_id,
    p_role: "reviewer",
  });
  if (scope.error || !scope.data) throw new ApiError("FORBIDDEN", "Review unavailable.");
  const context = await loadGrievanceContext(client, report.data.grievance_id);
  const current = context.reports
    .filter((r) => r.status === "submitted")
    .sort(
      (a, b) =>
        (b.submitted_at ?? "").localeCompare(a.submitted_at ?? "") || b.id.localeCompare(a.id),
    )[0];
  if (
    context.grievance.status !== "atr_submitted" ||
    current?.id !== params.atrReportId ||
    context.reviews.some((r) => r.atr_report_id === current.id)
  )
    throw new ApiError("CONFLICT", "ATR is no longer awaiting review.");
  const limitations = [
    "Evidence metadata only; photographs and documents have not been inspected by AI.",
    ...(!context.visits.length ? ["No saved field observations; field enquiry is optional."] : []),
    ...(!context.attachments.length ? ["No linked evidence."] : []),
    ...(!context.actions.length ? ["No saved action records."] : []),
  ];
  try {
    const result = await checkAtrCompleteness({
      originalComplaintTe: context.grievance.original_complaint_te,
      fieldFindings: context.visits.map((v) =>
        [v.observations_te, v.cause_identified, v.action_recommended].filter(Boolean).join(" | "),
      ),
      atrDraftText: JSON.stringify(current),
      actionRecords: context.actions.map((a) => a.description_te),
      evidenceReferences: context.attachments.map((a) => a.id),
      limitations,
    });
    await recordAiGeneration(client, {
      grievanceId: context.grievance.id,
      feature: "review_completeness_check",
      requestedBy: params.requestedBy,
      model: result.metadata.model,
      promptVersion: result.metadata.promptVersion,
      inputRefs: {
        atr_report_id: current.id,
        atr_updated_at: current.updated_at,
        field_visit_ids: context.visits.map((v) => v.id),
        action_record_ids: context.actions.map((a) => a.id),
        attachment_ids: context.attachments.map((a) => a.id),
        limitations,
      },
      output: result.output,
      generationTimeMs: result.metadata.generationTimeMs,
      inputTokens: result.metadata.inputTokens,
      outputTokens: result.metadata.outputTokens,
    });
    return {
      ...result.output,
      sourceAtrId: current.id,
      fieldVisitCount: context.visits.length,
      actionCount: context.actions.length,
      evidenceCount: context.attachments.length,
    };
  } catch (error) {
    throw mapAiError(error);
  }
}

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
    generation_time_ms: params.generationTimeMs,
    input_tokens: params.inputTokens,
    output_tokens: params.outputTokens,
  });

  if (error) {
    throw new ApiError(
      "SERVICE_UNAVAILABLE",
      "AI output could not be recorded. Please try again or continue manually.",
    );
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
    const result = await summarizePetition({
      originalComplaintTe: grievance.original_complaint_te,
    });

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
  const context = await loadGrievanceContext(client, params.grievanceId);
  try {
    const result = await draftAtr({
      originalComplaintTe: context.grievance.original_complaint_te,
      fieldFindings: context.visits.map((v) =>
        [v.observations_te, v.cause_identified, v.action_recommended].filter(Boolean).join(" | "),
      ),
      actionRecords: context.actions.map((a) => a.description_te),
      evidenceReferences: context.attachments.map((a) => a.id),
    });
    if (
      result.output.evidence_references.some(
        (id) => !context.attachments.some((attachment) => attachment.id === id),
      )
    )
      throw new ApiError("SERVICE_UNAVAILABLE", "AI evidence references could not be verified.");
    await recordAiGeneration(client, {
      grievanceId: params.grievanceId,
      feature: "atr_draft",
      requestedBy: params.requestedBy,
      model: result.metadata.model,
      promptVersion: result.metadata.promptVersion,
      inputRefs: {
        grievance_id: params.grievanceId,
        field_visit_ids: context.visits.map((v) => v.id),
        action_record_ids: context.actions.map((a) => a.id),
        attachment_ids: context.attachments.map((a) => a.id),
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
