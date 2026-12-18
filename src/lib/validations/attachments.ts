import { z } from "zod";
import { uuidSchema } from "@/lib/validations/common";

/**
 * Mirrors the storage bucket configuration in
 * supabase/migrations/0008_storage.sql and the `attachments` table's
 * mime_type check constraint — kept in one place so client and server
 * agree on what is accepted before a file is even uploaded.
 */
export const ALLOWED_ATTACHMENT_MIME_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;
export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export const attachmentEntityTypeSchema = z.enum([
  "grievance",
  "field_visit",
  "action_record",
  "atr_report",
]);

export const createAttachmentRequestSchema = z.object({
  entityType: attachmentEntityTypeSchema,
  entityId: uuidSchema,
  grievanceId: uuidSchema,
  storagePath: z.string().trim().min(1).max(1000),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.enum(ALLOWED_ATTACHMENT_MIME_TYPES),
  fileSizeBytes: z.number().int().positive().max(MAX_ATTACHMENT_SIZE_BYTES),
});
export type CreateAttachmentRequest = z.infer<typeof createAttachmentRequestSchema>;
