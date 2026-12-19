import type { SupabaseClient } from "@supabase/supabase-js";
import { mapSupabaseRpcError } from "@/lib/utils/supabase-error";
import type { AttachmentEntityType, Database } from "@/types/database";

type Client = SupabaseClient<Database>;

/** Writes use the validated transactional RPCs in migration 0016; actor identity is derived in PostgreSQL. */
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
  const { data, error } = await client.rpc("record_evidence", {
    p_content: {
      entity_type: params.entityType,
      entity_id: params.entityId,
      grievance_id: params.grievanceId,
      uploaded_by: params.uploadedBy,
      storage_path: params.storagePath,
      file_name: params.fileName,
      mime_type: params.mimeType,
      file_size_bytes: params.fileSizeBytes,
    },
  });

  if (error) {
    throw mapSupabaseRpcError(error);
  }

  return data;
}
