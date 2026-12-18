import { z } from "zod";
import { uuidSchema } from "@/lib/validations/common";

export const grievanceStatusSchema = z.enum([
  "registered",
  "assigned",
  "under_review",
  "awaiting_clarification",
  "field_enquiry_assigned",
  "action_in_progress",
  "atr_submitted",
  "returned_for_action",
  "transferred",
  "escalated",
  "closed",
]);

export const assignGrievanceRequestSchema = z.object({
  assignedGroId: uuidSchema,
  departmentId: uuidSchema.optional(),
  reason: z.string().trim().min(1).max(2000).optional(),
});
export type AssignGrievanceRequest = z.infer<typeof assignGrievanceRequestSchema>;

export const transitionGrievanceRequestSchema = z.object({
  toStatus: grievanceStatusSchema,
  description: z.string().trim().min(1).max(4000).optional(),
  destination: z.string().trim().min(1).max(500).optional(),
});
export type TransitionGrievanceRequest = z.infer<typeof transitionGrievanceRequestSchema>;
