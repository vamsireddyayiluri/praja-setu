import { z } from "zod";

export const reviewDecisionTypeSchema = z.enum([
  "approved",
  "rejected",
  "returned_for_action",
  "transferred",
  "escalated",
]);

export const recordReviewDecisionRequestSchema = z.object({
  decision: reviewDecisionTypeSchema,
  reason: z.string().trim().min(1).max(4000).optional(),
  destinationAuthority: z.string().trim().min(1).max(500).optional(),
});
export type RecordReviewDecisionRequest = z.infer<typeof recordReviewDecisionRequestSchema>;
