import type { SupabaseClient } from "@supabase/supabase-js";
import { mapSupabaseRpcError } from "@/lib/utils/supabase-error";
import type { AttachmentEntityType, Database } from "@/types/database";

type Client = SupabaseClient<Database>;

/**
 * Records evidence metadata after the file itself has already been
 * uploaded to the private `grievance-evidence` storage bucket. A direct
 * table insert (rather than an RPC) is sufficient here: no grievance status
 * change is involved, and the existing `attachments_insert` RLS policy
 * (can_access_grievance + uploaded_by = auth.uid()) is the complete
 * authorization rule.
 */
export async function recordAttachment(
  client: Client,
  params: {
    entityType: AttachmentEntityType;
    entityId: string;
    grievanceId: string;
    uploadedBy: string;
    storagePath: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: number;
  },
) {
  const { data, error } = await client
    .from("attachments")
    .insert({
      entity_type: params.entityType,
      entity_id: params.entityId,
      grievance_id: params.grievanceId,
      uploaded_by: params.uploadedBy,
      storage_path: params.storagePath,
      file_name: params.fileName,
      mime_type: params.mimeType,
      file_size_bytes: params.fileSizeBytes,
    })
    .select()
    .single();

  if (error) {
    throw mapSupabaseRpcError(error);
  }

  return data;
}
