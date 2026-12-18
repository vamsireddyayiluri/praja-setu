import "server-only";
import OpenAI from "openai";
import { getOpenAiConfig } from "@/config/env";
import { OPENAI_MAX_RETRIES, OPENAI_REQUEST_TIMEOUT_MS } from "@/lib/openai/config";

let cachedClient: OpenAI | null = null;

/**
 * Returns a process-wide singleton OpenAI client. The API key is read lazily
 * (only when a feature actually calls this), so the app can build and run
 * without OPENAI_API_KEY set — AI features simply stay unavailable, per
 * AI_GOVERNANCE_AND_PROMPTS.md section 9 ("AI failure does not block
 * manual workflow").
 *
 * Server-only: never import this module from a Client Component.
 */
export function getOpenAIClient(): OpenAI {
  if (cachedClient) {
    return cachedClient;
  }

  const { apiKey } = getOpenAiConfig();

  cachedClient = new OpenAI({
    apiKey,
    timeout: OPENAI_REQUEST_TIMEOUT_MS,
    maxRetries: OPENAI_MAX_RETRIES,
  });

  return cachedClient;
}
