import { type NextRequest } from "next/server";
import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { createFieldEnquiryRequestSchema } from "@/features/field-enquiries/validations";
import { createFieldEnquiry } from "@/services/field-enquiry.service";

/**
 * POST /api/grievances/:id/field-enquiries
 *
 * Assigns a field enquiry to a Panchayat Secretary and advances the
 * grievance to `field_enquiry_assigned`. Only a GRO or MPDO may call this,
 * and only while the grievance is `under_review` (enforced in
 * public.create_field_enquiry()).
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireApiRole(["departmental_gro", "mpdo"]);
    const { id } = await params;

    const body = createFieldEnquiryRequestSchema.parse(await request.json());

    const supabase = await createClient();
    const fieldEnquiry = await createFieldEnquiry(supabase, {
      grievanceId: id,
      assignedOfficerId: body.assignedOfficerId,
      instructions: body.instructions,
    });

    return apiSuccess(fieldEnquiry);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
