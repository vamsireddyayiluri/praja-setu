import { z } from "zod";
import { uuidSchema } from "@/lib/validations/common";

export const createFieldEnquiryRequestSchema = z.object({
  assignedOfficerId: uuidSchema,
  instructions: z.string().trim().min(1).max(2000).optional(),
});
export type CreateFieldEnquiryRequest = z.infer<typeof createFieldEnquiryRequestSchema>;

export const submitFieldVisitRequestSchema = z.object({
  visitDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const parsed = new Date(`${value}T00:00:00Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    }, "Invalid calendar date."),
  observationsTe: z.string().trim().min(1).max(4000),
  observationsEn: z.string().trim().min(1).max(4000).optional(),
  citizenParticipation: z.string().trim().min(1).max(1000).optional(),
  causeIdentified: z.string().trim().min(1).max(1000).optional(),
  actionRecommended: z.string().trim().min(1).max(1000).optional(),
  followUpRequired: z.boolean().optional().default(false),
});
export type SubmitFieldVisitRequest = z.infer<typeof submitFieldVisitRequestSchema>;
