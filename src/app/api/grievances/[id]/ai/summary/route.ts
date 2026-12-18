import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { generatePetitionSummary } from "@/services/ai-assist.service";

/**
 * POST /api/grievances/:id/ai/summary
 *
 * Generates a Telugu/English petition summary draft. This is always a
 * draft for the officer to review — nothing here saves it automatically;
 * see public.update_grievance_summary() for the explicit save step.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiRole(["departmental_gro", "mpdo"]);
    const { id } = await params;

    const supabase = await createClient();
    const summary = await generatePetitionSummary(supabase, {
      grievanceId: id,
      requestedBy: user.id,
    });

    return apiSuccess(summary);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
