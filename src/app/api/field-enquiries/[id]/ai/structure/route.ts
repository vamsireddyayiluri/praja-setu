import { z } from "zod";
import { requireApiRole } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { generateFieldNotes } from "@/services/ai-assist.service";
import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { uuidSchema } from "@/lib/validations/common";
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiRole(["panchayat_secretary"]);
    const id = uuidSchema.parse((await params).id);
    const body = z
      .object({ notes: z.string().trim().min(1).max(4000) })
      .parse(await request.json());
    return apiSuccess(
      await generateFieldNotes(await createClient(), {
        fieldEnquiryId: id,
        requestedBy: user.id,
        notes: body.notes,
      }),
    );
  } catch (error) {
    return apiErrorFromException(error);
  }
}
