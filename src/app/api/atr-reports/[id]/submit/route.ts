import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { submitAtrReport } from "@/services/atr.service";
import { z } from "zod";

/**
 * POST /api/atr-reports/:id/submit
 *
 * Atomically marks a draft ATR as submitted and advances its grievance to
 * `atr_submitted` (public.submit_atr_report()).
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireApiRole(["departmental_gro"]);
    const { id } = await params;

    const supabase = await createClient();
    const body = z
      .object({ expectedUpdatedAt: z.string().datetime({ offset: true }) })
      .parse(await request.json());
    const atrReport = await submitAtrReport(supabase, id, body.expectedUpdatedAt);

    return apiSuccess(atrReport);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
