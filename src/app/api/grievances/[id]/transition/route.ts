import { type NextRequest } from "next/server";
import { ApiError, apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiUser } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { transitionGrievanceRequestSchema } from "@/features/grievances/validations";
import { getGrievanceStatus, transitionGrievanceStatus } from "@/services/grievance.service";
import { validateTransition, type TransitionValidationResult } from "@/lib/workflow/transitions";

function transitionErrorToApiError(
  result: Extract<TransitionValidationResult, { ok: false }>,
): ApiError {
  switch (result.reason) {
    case "UNKNOWN_TRANSITION":
      return new ApiError("INVALID_WORKFLOW_TRANSITION", result.message);
    case "FORBIDDEN":
      return new ApiError("FORBIDDEN", result.message);
    case "MISSING_DESCRIPTION":
    case "MISSING_DESTINATION":
      return new ApiError("VALIDATION_FAILED", result.message);
  }
}

/**
 * POST /api/grievances/:id/transition
 *
 * Generic status-transition endpoint. Validates the requested transition
 * against src/lib/workflow/transitions.ts (role + required-field rules)
 * before calling public.update_grievance_status(), which performs the
 * actual atomic status change + activity_logs entry.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    const { id } = await params;

    const body = transitionGrievanceRequestSchema.parse(await request.json());

    const supabase = await createClient();
    const current = await getGrievanceStatus(supabase, id);
    if (!current) {
      throw new ApiError("NOT_FOUND", "Grievance not found.");
    }

    const validation = validateTransition(current.status, body.toStatus, user.roles, {
      description: body.description,
      destination: body.destination,
    });

    if (!validation.ok) {
      throw transitionErrorToApiError(validation);
    }

    const grievance = await transitionGrievanceStatus(supabase, {
      grievanceId: id,
      toStatus: body.toStatus,
      description: body.description,
      metadata: body.destination ? { destination: body.destination } : undefined,
    });

    return apiSuccess(grievance);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
