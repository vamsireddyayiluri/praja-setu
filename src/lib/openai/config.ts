/**
 * Centralised OpenAI configuration: model defaults, timeouts and the
 * prompt-version tags recorded with every AI generation (see
 * src/types/database.ts -> ai_generations.prompt_version).
 */

export const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";

/** Network timeout for a single OpenAI request. */
export const OPENAI_REQUEST_TIMEOUT_MS = 20_000;

/** Number of automatic retries the SDK performs on transient failures. */
export const OPENAI_MAX_RETRIES = 2;

/**
 * Bump the relevant constant whenever a feature's prompt wording or
 * output schema changes, so stored `ai_generations` rows stay traceable
 * to the exact prompt version that produced them.
 */
export const PROMPT_VERSIONS = {
  petitionSummary: "petition-summary.v1",
  classificationSupport: "classification-support.v1",
  fieldNoteStructuring: "field-note-structuring.v1",
  atrDraft: "atr-draft.v1",
  reviewCompletenessCheck: "review-completeness-check.v1",
} as const;

export function toStructuredOutputSchemaName(promptVersion: string): string {
  return promptVersion.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 64);
}
