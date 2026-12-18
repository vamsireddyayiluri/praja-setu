import { type NextRequest } from "next/server";
import { apiErrorFromException, apiSuccess } from "@/lib/utils/api-response";
import { requireApiUser } from "@/lib/auth/api-guards";
import { createClient } from "@/lib/supabase/server";
import { createAttachmentRequestSchema } from "@/lib/validations/attachments";
import { recordAttachment } from "@/services/attachment.service";

/**
 * POST /api/attachments
 *
 * Records evidence metadata after the file has already been uploaded to
 * the private `grievance-evidence` storage bucket (the upload itself goes
 * directly from the browser to Supabase Storage using the signed-in
 * user's session, under the bucket's own RLS policies). This endpoint is
 * generic across entity types (field visits now; action records and ATR
 * reports once those features exist) since the authorization rule is the
 * same for all of them: the caller must be able to access the grievance.
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser();
    const body = createAttachmentRequestSchema.parse(await request.json());

    const supabase = await createClient();
    const attachment = await recordAttachment(supabase, {
      entityType: body.entityType,
      entityId: body.entityId,
      grievanceId: body.grievanceId,
      uploadedBy: user.id,
      storagePath: body.storagePath,
      fileName: body.fileName,
      mimeType: body.mimeType,
      fileSizeBytes: body.fileSizeBytes,
    });

    return apiSuccess(attachment);
  } catch (error) {
    return apiErrorFromException(error);
  }
}
