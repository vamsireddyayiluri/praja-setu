import "server-only";
import { APIConnectionTimeoutError, APIError, RateLimitError } from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import type { z } from "zod";
import { isOpenAiConfigured, getOpenAiConfig } from "@/config/env";
import { getOpenAIClient } from "@/lib/openai/client";
import { PROMPT_VERSIONS, toStructuredOutputSchemaName } from "@/lib/openai/config";
import {
  buildAtrDraftPrompt,
  buildClassificationSupportPrompt,
  buildFieldNoteStructuringPrompt,
  buildPetitionSummaryPrompt,
  buildReviewCompletenessCheckPrompt,
} from "@/lib/openai/prompts";
import {
  AiServiceError,
  atrDraftSchema,
  classificationSupportSchema,
  fieldNoteStructuringSchema,
  petitionSummarySchema,
  reviewCompletenessCheckSchema,
  type AiGenerationResult,
  type AtrDraftOutput,
  type ClassificationSupportOutput,
  type FieldNoteStructuringOutput,
  type PetitionSummaryOutput,
  type ReviewCompletenessCheckOutput,
} from "@/lib/openai/types";

/**
 * Server-side AI service abstraction for PrajaSetu's five documentation
 * assistance features. Every method:
 *  1. Sends only the data explicitly passed in by the caller (the caller is
 *     responsible for fetching verified records and minimising personal data
 *     — see AI_GOVERNANCE_AND_PROMPTS.md sections 3-4).
 *  2. Requests a Structured Output constrained to the feature's Zod schema.
 *  3. Re-validates the parsed result with the same Zod schema before
 *     returning, so malformed model output is rejected rather than saved.
 *  4. Returns the draft plus generation metadata (model, prompt version,
 *     timing, token usage) for the caller to persist into `ai_generations`.
 *
 * None of these methods change grievance status, assign officers, or submit
 * anything — callers must treat every result as an editable draft requiring
 * human confirmation (WORKFLOW_AND_STATE_MODEL.md section 5: "AI cannot
 * execute workflow transitions.").
 */

async function runStructuredCompletion<TSchema extends z.ZodTypeAny>({
  schema,
  promptVersion,
  systemPrompt,
  userContent,
}: {
  schema: TSchema;
  promptVersion: string;
  systemPrompt: string;
  userContent: string;
}): Promise<AiGenerationResult<z.infer<TSchema>>> {
  if (!isOpenAiConfigured()) {
    throw new AiServiceError(
      "NOT_CONFIGURED",
      "OPENAI_API_KEY is not configured. AI assistance is unavailable; continue the workflow manually.",
    );
  }

  const { model } = getOpenAiConfig();
  const client = getOpenAIClient();
  const startedAt = Date.now();

  try {
    const completion = await client.chat.completions.parse({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      response_format: zodResponseFormat(schema, toStructuredOutputSchemaName(promptVersion)),
    });

    const choice = completion.choices[0];
    const parsed = choice?.message.parsed;

    if (!parsed) {
      throw new AiServiceError(
        "INVALID_RESPONSE",
        "The AI response did not include a parsed structured result.",
      );
    }

    // Defense-in-depth: re-validate explicitly, independent of the SDK's
    // own structured-output parsing, per the "Validate structured responses
    // using Zod" requirement.
    const validation = schema.safeParse(parsed);
    if (!validation.success) {
      throw new AiServiceError(
        "INVALID_RESPONSE",
        `AI output failed schema validation: ${validation.error.message}`,
      );
    }

    return {
      output: validation.data,
      metadata: {
        model,
        promptVersion,
        generationTimeMs: Date.now() - startedAt,
        inputTokens: completion.usage?.prompt_tokens ?? null,
        outputTokens: completion.usage?.completion_tokens ?? null,
      },
    };
  } catch (error) {
    if (error instanceof AiServiceError) {
      throw error;
    }
    if (error instanceof RateLimitError) {
      throw new AiServiceError("RATE_LIMITED", "The AI provider rate-limited this request.", {
        cause: error,
      });
    }
    if (error instanceof APIConnectionTimeoutError) {
      throw new AiServiceError("TIMEOUT", "The AI request timed out.", { cause: error });
    }
    if (error instanceof APIError) {
      throw new AiServiceError("UNAVAILABLE", "The AI provider returned an error.", {
        cause: error,
      });
    }
    throw new AiServiceError("UNAVAILABLE", "AI assistance is temporarily unavailable.", {
      cause: error,
    });
  }
}

export async function summarizePetition(input: {
  originalComplaintTe: string;
}): Promise<AiGenerationResult<PetitionSummaryOutput>> {
  return runStructuredCompletion({
    schema: petitionSummarySchema,
    promptVersion: PROMPT_VERSIONS.petitionSummary,
    systemPrompt: buildPetitionSummaryPrompt(),
    userContent: JSON.stringify({ original_complaint_te: input.originalComplaintTe }),
  });
}

export async function suggestClassification(input: {
  originalComplaintTe: string;
  knownLocation?: string;
}): Promise<AiGenerationResult<ClassificationSupportOutput>> {
  return runStructuredCompletion({
    schema: classificationSupportSchema,
    promptVersion: PROMPT_VERSIONS.classificationSupport,
    systemPrompt: buildClassificationSupportPrompt(),
    userContent: JSON.stringify({
      original_complaint_te: input.originalComplaintTe,
      known_location: input.knownLocation ?? null,
    }),
  });
}

export async function structureFieldNotes(input: {
  officerNotes: string;
}): Promise<AiGenerationResult<FieldNoteStructuringOutput>> {
  return runStructuredCompletion({
    schema: fieldNoteStructuringSchema,
    promptVersion: PROMPT_VERSIONS.fieldNoteStructuring,
    systemPrompt: buildFieldNoteStructuringPrompt(),
    userContent: JSON.stringify({ officer_notes: input.officerNotes }),
  });
}

export async function draftAtr(input: {
  originalComplaintTe: string;
  fieldFindings: string[];
  actionRecords: string[];
  evidenceReferences?: string[];
}): Promise<AiGenerationResult<AtrDraftOutput>> {
  return runStructuredCompletion({
    schema: atrDraftSchema,
    promptVersion: PROMPT_VERSIONS.atrDraft,
    systemPrompt: buildAtrDraftPrompt(),
    userContent: JSON.stringify({
      original_complaint_te: input.originalComplaintTe,
      field_findings: input.fieldFindings,
      action_records: input.actionRecords,
      evidence_references: input.evidenceReferences ?? [],
    }),
  });
}

export async function checkAtrCompleteness(input: {
  originalComplaintTe: string;
  fieldFindings: string[];
  atrDraftText: string;
  actionRecords?: string[];
  evidenceReferences?: string[];
  limitations?: string[];
}): Promise<AiGenerationResult<ReviewCompletenessCheckOutput>> {
  return runStructuredCompletion({
    schema: reviewCompletenessCheckSchema,
    promptVersion: PROMPT_VERSIONS.reviewCompletenessCheck,
    systemPrompt: buildReviewCompletenessCheckPrompt(),
    userContent: JSON.stringify({
      original_complaint_te: input.originalComplaintTe,
      field_findings: input.fieldFindings,
      atr_draft: input.atrDraftText,
      action_records: input.actionRecords ?? [],
      evidence_references: input.evidenceReferences ?? [],
      limitations: input.limitations ?? [],
    }),
  });
}
