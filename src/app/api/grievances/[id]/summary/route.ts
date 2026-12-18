import { type NextRequest } from "next/server";
import { z } from "zod";
import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { updateGrievanceSummary } from "@/services/grievance.service";

const updateSummaryRequestSchema = z.object({
  summaryTe: z.string().trim().min(1).max(4000),
  summaryEn: z.string().trim().min(1).max(4000).optional(),
});

/**
 * POST /api/grievances/:id/summary
 *
 * Saves an officer-confirmed petition summary (typically after reviewing
 * an AI-generated draft from POST /api/grievances/:id/ai/summary) separate
 * from the immutable original petition text.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireApiRole(["departmental_gro", "mpdo"]);
    const { id } = await params;

    const body = updateSummaryRequestSchema.parse(await request.json());

    const supabase = await createClient();
    const grievance = await updateGrievanceSummary(supabase, {
      grievanceId: id,
      summaryTe: body.summaryTe,
      summaryEn: body.summaryEn,
    });

    return apiSuccess(grievance);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
