import { type NextRequest } from "next/server";
import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { assignGrievanceRequestSchema } from "@/features/grievances/validations";
import { assignGrievance } from "@/services/grievance.service";

/**
 * POST /api/grievances/:id/assign
 *
 * Assigns (if the grievance is `registered`) or reassigns (otherwise) a
 * grievance to a Departmental GRO. Only an MPDO may call this. See
 * public.assign_grievance() for the transaction-safe database side.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireApiRole(["mpdo"]);
    const { id } = await params;

    const body = assignGrievanceRequestSchema.parse(await request.json());

    const supabase = await createClient();
    const grievance = await assignGrievance(supabase, {
      grievanceId: id,
      assignedGroId: body.assignedGroId,
      departmentId: body.departmentId,
      reason: body.reason,
    });

    return apiSuccess(grievance);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
