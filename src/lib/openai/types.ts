import { z } from "zod";

/**
 * Structured-output schemas for every AI feature described in
 * prajasetu-project-docs/docs/AI_GOVERNANCE_AND_PROMPTS.md section 2 and 5.
 *
 * Every schema includes `missing_information` so the model has an explicit,
 * honest place to report gaps instead of inventing facts (grounding rule in
 * AI_GOVERNANCE_AND_PROMPTS.md section 4).
 */

export const petitionSummarySchema = z.object({
  summary_te: z.string().describe("Neutral Telugu summary of the original petition."),
  summary_en: z.string().describe("English translation of the Telugu summary."),
  reported_problem: z.string().describe("The core problem as described by the petitioner."),
  requested_relief: z.string().describe("What the petitioner is asking to happen."),
  missing_information: z
    .array(z.string())
    .describe("Information needed to act on this petition that is not present in the source text."),
});
export type PetitionSummaryOutput = z.infer<typeof petitionSummarySchema>;

export const classificationSupportSchema = z.object({
  category_suggestion: z.string().describe("Suggested grievance category, to be confirmed by an officer."),
  department_suggestion: z
    .string()
    .nullable()
    .describe("Suggested responsible department, if determinable from the supplied details."),
  clarification_questions: z
    .array(z.string())
    .describe("Questions to ask the petitioner or verify locally before routing, if any."),
  missing_information: z.array(z.string()),
});
export type ClassificationSupportOutput = z.infer<typeof classificationSupportSchema>;

export const fieldNoteStructuringSchema = z.object({
  observations: z
    .array(z.string())
    .describe("Discrete observations drawn only from the officer's submitted notes."),
  cause_identified: z.string().nullable(),
  action_recommended: z.string().nullable(),
  follow_up_required: z.boolean(),
  missing_information: z.array(z.string()),
});
export type FieldNoteStructuringOutput = z.infer<typeof fieldNoteStructuringSchema>;

export const atrDraftSchema = z.object({
  complaint_summary: z.string().describe("Summary based strictly on the original petition."),
  enquiry_findings: z.string().describe("Only verified findings present in submitted field records."),
  actions_taken: z.string().describe("Only actions present in action records."),
  resolution_outcome: z.string().describe("Current documented outcome; not an assumption of success."),
  pending_actions: z.array(z.string()),
  evidence_references: z.array(z.string()).describe("Identifiers of supplied evidence actually used."),
  missing_information: z
    .array(z.string())
    .describe("State explicitly when there is insufficient information for a reliable report."),
});
export type AtrDraftOutput = z.infer<typeof atrDraftSchema>;

export const reviewCompletenessCheckSchema = z.object({
  is_complete: z.boolean(),
  missing_details: z.array(z.string()),
  inconsistencies: z
    .array(z.string())
    .describe("Discrepancies between the original petition, findings and the ATR draft."),
  notes: z.string().nullable(),
});
export type ReviewCompletenessCheckOutput = z.infer<typeof reviewCompletenessCheckSchema>;

/** Metadata persisted with every AI generation for traceability (ai_generations table). */
export interface AiGenerationMetadata {
  model: string;
  promptVersion: string;
  generationTimeMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
}

export interface AiGenerationResult<TOutput> {
  output: TOutput;
  metadata: AiGenerationMetadata;
}

export type AiErrorCode = "NOT_CONFIGURED" | "RATE_LIMITED" | "TIMEOUT" | "INVALID_RESPONSE" | "UNAVAILABLE";

export class AiServiceError extends Error {
  readonly code: AiErrorCode;

  constructor(code: AiErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "AiServiceError";
    this.code = code;
  }
}
