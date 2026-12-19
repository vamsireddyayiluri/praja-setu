import { type NextRequest } from "next/server";
import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { saveAtrDraftRequestSchema } from "@/features/atr/validations";
import { saveAtrDraft } from "@/services/atr.service";

/**
 * POST /api/grievances/:id/atr
 *
 * Creates or updates the GRO's current draft ATR for a grievance. This
 * only saves content — see POST /api/atr-reports/:id/submit for the
 * separate, atomic submission step that advances the grievance status.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiRole(["departmental_gro"]);
    const { id } = await params;

    const body = saveAtrDraftRequestSchema.parse(await request.json());

    const supabase = await createClient();
    const atrReport = await saveAtrDraft(supabase, {
      grievanceId: id,
      preparedBy: user.id,
      expectedUpdatedAt: body.expectedUpdatedAt,
      content: {
        complaintSummaryTe: body.complaintSummaryTe,
        enquiryFindingsTe: body.enquiryFindingsTe,
        actionsTakenTe: body.actionsTakenTe,
        resolutionOutcomeTe: body.resolutionOutcomeTe,
        pendingActions: body.pendingActions,
        evidenceReferences: body.evidenceReferences,
      },
    });

    return apiSuccess(atrReport);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
