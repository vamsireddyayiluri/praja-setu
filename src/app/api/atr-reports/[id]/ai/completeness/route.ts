import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { generateReviewCheck } from "@/services/ai-assist.service";
import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { uuidSchema } from "@/lib/validations/common";
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiRole(["reviewer"]);
    const id = uuidSchema.parse((await params).id);
    return apiSuccess(
      await generateReviewCheck(await createClient(), { atrReportId: id, requestedBy: user.id }),
    );
  } catch (error) {
    return apiErrorFromException(error);
  }
}
