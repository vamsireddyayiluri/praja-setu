import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { generateAtrDraft } from "@/services/ai-assist.service";

/**
 * POST /api/grievances/:id/ai/atr-draft
 *
 * Generates an ATR draft grounded only in the original petition, this
 * grievance's recorded field visits and action records — never invented
 * facts. Returns a draft for the officer to review and edit; it is not
 * saved until the officer submits it via POST /api/grievances/:id/atr.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiRole(["departmental_gro"]);
    const { id } = await params;

    const supabase = await createClient();
    const draft = await generateAtrDraft(supabase, {
      grievanceId: id,
      requestedBy: user.id,
    });

    return apiSuccess(draft);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
