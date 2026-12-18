import { z } from "zod";

export const actionRecordTypeSchema = z.enum(["action_taken", "interim_reply"]);

export const createActionRecordRequestSchema = z.object({
  actionType: actionRecordTypeSchema,
  descriptionTe: z.string().trim().min(1).max(4000),
  descriptionEn: z.string().trim().min(1).max(4000).optional(),
  outstandingDependency: z.string().trim().min(1).max(1000).optional(),
});
export type CreateActionRecordRequest = z.infer<typeof createActionRecordRequestSchema>;
