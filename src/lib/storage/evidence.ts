import { createClient } from "@/lib/supabase/client";

/**
 * Uploads a file directly from the browser to the private
 * `grievance-evidence` bucket, under the signed-in user's own session (the
 * bucket's RLS policies, not this function, are what actually authorize
 * it — see supabase/migrations/0008_storage.sql). The path is
 * `<grievanceId>/<random>.<ext>` so storage RLS can scope access using the
 * same public.can_access_grievance() check used everywhere else.
 *
 * This only uploads the file; call POST /api/attachments afterwards to
 * record its metadata (entity type/id, size, mime type) in the database.
 */
export async function uploadEvidenceFile(params: {
  grievanceId: string;
  file: File;
}): Promise<{ storagePath: string }> {
  const supabase = createClient();
  const extension = params.file.name.includes(".") ? params.file.name.split(".").pop() : undefined;
  const storagePath = `${params.grievanceId}/${crypto.randomUUID()}${extension ? `.${extension}` : ""}`;

  const { error } = await supabase.storage.from("grievance-evidence").upload(storagePath, params.file, {
    contentType: params.file.type,
  });

  if (error) {
    throw error;
  }

  return { storagePath };
}
