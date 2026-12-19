import { createClient } from "@/lib/supabase/client";

/**
 * Uploads a file directly from the browser to the private
 * `grievance-evidence` bucket, under the signed-in user's own session (the
 * bucket's RLS policies, not this function, are what actually authorize
 * it — see supabase/migrations/0008_storage.sql). The path is
 * `<grievanceId>/<entityId>/<content-digest>.<ext>` so retries address the same object and storage RLS scopes access using the
 * same public.can_access_grievance() check used everywhere else.
 *
 * This only uploads the file; call POST /api/attachments afterwards to
 * record its metadata (entity type/id, size, mime type) in the database.
 */
export async function uploadEvidenceFile(params: {
  grievanceId: string;
  entityId: string;
  file: File;
}): Promise<{ storagePath: string }> {
  const supabase = createClient();
  const digest = await crypto.subtle.digest("SHA-256", await params.file.arrayBuffer());
  const fingerprint = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  const extension =
    params.file.type === "application/pdf"
      ? "pdf"
      : params.file.type === "image/png"
        ? "png"
        : "jpg";
  const storagePath = `${params.grievanceId}/${params.entityId}/${fingerprint}.${extension}`;

  const bucket = supabase.storage.from("grievance-evidence");
  const { error } = await bucket.upload(storagePath, params.file, {
    contentType: params.file.type,
  });

  if (error) {
    // Duplicate/ambiguous responses vary between Storage versions. Verify the
    // addressed object instead of assuming an HTTP error-code shape. The link
    // RPC still independently verifies owner, parent and stored metadata.
    const existing = await bucket.info(storagePath);
    if (existing.error || !existing.data) throw error;
  }

  return { storagePath };
}
