import { type NextRequest } from "next/server";
import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { createActionRecordRequestSchema } from "@/features/actions/validations";
import { createActionRecord } from "@/services/action-record.service";

/**
 * POST /api/grievances/:id/actions
 *
 * Records a departmental action taken or an interim reply. Append-only;
 * does not change the grievance status on its own.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiRole(["departmental_gro"]);
    const { id } = await params;

    const body = createActionRecordRequestSchema.parse(await request.json());

    const supabase = await createClient();
    const actionRecord = await createActionRecord(supabase, {
      grievanceId: id,
      recordedBy: user.id,
      actionType: body.actionType,
      descriptionTe: body.descriptionTe,
      descriptionEn: body.descriptionEn,
      outstandingDependency: body.outstandingDependency,
    });

    return apiSuccess(actionRecord);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
