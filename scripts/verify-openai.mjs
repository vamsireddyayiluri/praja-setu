// Direct OpenAI connectivity check: confirms OPENAI_API_KEY/OPENAI_MODEL in
// .env.local actually work and that a structured-output ATR-draft-style
// call returns the expected shape. This makes one real (small, paid) API
// call. It intentionally does not import src/lib/openai or
// src/services/ai.service.ts (those use "@/" path aliases Next.js resolves
// but plain Node cannot) — it re-implements the same call shape directly
// against the `openai` SDK as a standalone confidence check.
import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { loadEnvLocal } from "./_env.mjs";

const env = loadEnvLocal();
const apiKey = env.OPENAI_API_KEY;
const model = env.OPENAI_MODEL || "gpt-4o-mini";

if (!apiKey) {
  throw new Error("OPENAI_API_KEY is not set in .env.local.");
}

const atrDraftSchema = z.object({
  complaint_summary: z.string(),
  enquiry_findings: z.string(),
  actions_taken: z.string(),
  resolution_outcome: z.string(),
  pending_actions: z.array(z.string()),
  evidence_references: z.array(z.string()),
  missing_information: z.array(z.string()),
});

async function main() {
  console.log(`Calling OpenAI (${model}) with a structured ATR-draft-shaped request...`);

  const client = new OpenAI({ apiKey, timeout: 20_000, maxRetries: 2 });

  const completion = await client.chat.completions.parse({
    model,
    messages: [
      {
        role: "system",
        content:
          "You draft Action Taken Reports for PrajaSetu, a grievance workflow prototype. Use only supplied records; never invent facts. Return structured JSON matching the schema.",
      },
      {
        role: "user",
        content: JSON.stringify({
          original_complaint_te: "కాలువలో పూడిక పేరుకుపోయి నీటి ప్రవాహం నిలిచిపోయింది.",
          field_findings: ["పూడిక నిర్ధారించబడింది."],
          action_records: ["పూడిక తొలగించి కాలువను శుభ్రం చేయించాం."],
        }),
      },
    ],
    response_format: zodResponseFormat(atrDraftSchema, "atr_draft"),
  });

  const parsed = completion.choices[0]?.message.parsed;
  if (!parsed) {
    throw new Error("No parsed structured output returned.");
  }

  const validation = atrDraftSchema.safeParse(parsed);
  if (!validation.success) {
    throw new Error(`Schema validation failed: ${validation.error.message}`);
  }

  console.log("\nOK — received a valid structured ATR draft:\n");
  console.log(JSON.stringify(validation.data, null, 2));
  console.log(`\nToken usage: ${JSON.stringify(completion.usage)}`);
}

main().catch((error) => {
  console.error("OpenAI connectivity check failed:", error);
  process.exitCode = 1;
});
