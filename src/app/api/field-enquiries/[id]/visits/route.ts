import { type NextRequest } from "next/server";
import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { submitFieldVisitRequestSchema } from "@/features/field-enquiries/validations";
import { submitFieldVisit } from "@/services/field-enquiry.service";

/**
 * POST /api/field-enquiries/:id/visits
 *
 * Submits the field visit report for a field enquiry. Only the assigned
 * Panchayat Secretary may call this (enforced in
 * public.submit_field_visit()); submitting advances the grievance from
 * `field_enquiry_assigned` to `action_in_progress`.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireApiRole(["panchayat_secretary"]);
    const { id } = await params;

    const body = submitFieldVisitRequestSchema.parse(await request.json());

    const supabase = await createClient();
    const fieldVisit = await submitFieldVisit(supabase, {
      fieldEnquiryId: id,
      visitDate: body.visitDate,
      observationsTe: body.observationsTe,
      observationsEn: body.observationsEn,
      citizenParticipation: body.citizenParticipation,
      causeIdentified: body.causeIdentified,
      actionRecommended: body.actionRecommended,
      followUpRequired: body.followUpRequired,
    });

    return apiSuccess(fieldVisit);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
