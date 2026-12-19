import { beforeEach, describe, expect, it, vi } from "vitest";
import { generateAtrDraft, generatePetitionSummary } from "@/services/ai-assist.service";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { draftAtr, summarizePetition } from "@/services/ai.service";
import { loadGrievanceContext } from "@/services/grievance-context.service";
import { ApiError } from "@/lib/utils/api-response";

vi.mock("@/services/ai.service", () => ({
  draftAtr: vi.fn(),
  summarizePetition: vi.fn(),
  structureFieldNotes: vi.fn(),
  checkAtrCompleteness: vi.fn(),
}));
vi.mock("@/services/grievance-context.service", () => ({ loadGrievanceContext: vi.fn() }));

const grievanceQuery = () => ({
  select: () => ({
    eq: () => ({
      maybeSingle: async () => ({ data: { original_complaint_te: "test" }, error: null }),
    }),
  }),
});

describe("AI context and trace reliability", () => {
  beforeEach(() => vi.clearAllMocks());

  it("does not generate a draft when source records fail to load", async () => {
    vi.mocked(loadGrievanceContext).mockRejectedValueOnce(
      new ApiError("SERVICE_UNAVAILABLE", "Source unavailable."),
    );
    const client = {
      from: (table: string) =>
        table === "grievances"
          ? grievanceQuery()
          : {
              select: () => ({
                eq: async () =>
                  table === "field_enquiries"
                    ? { data: null, error: { message: "failed" } }
                    : { data: [], error: null },
              }),
            },
    } as unknown as SupabaseClient<Database>;
    await expect(
      generateAtrDraft(client, { grievanceId: "g", requestedBy: "u" }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
    expect(draftAtr).not.toHaveBeenCalled();
  });

  it("does not return a generated summary if its trace could not be saved", async () => {
    vi.mocked(summarizePetition).mockResolvedValueOnce({
      output: {} as never,
      metadata: {
        model: "test",
        promptVersion: "1",
        generationTimeMs: 1,
        inputTokens: null,
        outputTokens: null,
      },
    });
    const client = {
      from: (table: string) =>
        table === "grievances"
          ? grievanceQuery()
          : { insert: async () => ({ error: { message: "failed" } }) },
    } as unknown as SupabaseClient<Database>;
    await expect(
      generatePetitionSummary(client, { grievanceId: "g", requestedBy: "u" }),
    ).rejects.toMatchObject({ code: "SERVICE_UNAVAILABLE" });
  });
});
