import { type NextRequest } from "next/server";
import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { recordReviewDecisionRequestSchema } from "@/features/reviews/validations";
import { recordReviewDecision } from "@/services/review.service";

/**
 * POST /api/atr-reports/:id/review
 *
 * Records a reviewer decision (approve/reject/return/transfer/escalate) on
 * a submitted ATR and atomically advances the grievance status
 * (public.record_review_decision()). Only an authorised reviewer may call
 * this, and only while the grievance is `atr_submitted`.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireApiRole(["reviewer"]);
    const { id } = await params;

    const body = recordReviewDecisionRequestSchema.parse(await request.json());

    const supabase = await createClient();
    const decision = await recordReviewDecision(supabase, {
      atrReportId: id,
      decision: body.decision,
      reason: body.reason,
      destinationAuthority: body.destinationAuthority,
    });

    return apiSuccess(decision);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
