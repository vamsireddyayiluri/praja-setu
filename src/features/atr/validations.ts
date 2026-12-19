import { z } from "zod";

export const saveAtrDraftRequestSchema = z.object({
  expectedUpdatedAt: z.string().datetime({ offset: true }).nullable().optional(),
  complaintSummaryTe: z.string().trim().max(4000).optional(),
  enquiryFindingsTe: z.string().trim().max(4000).optional(),
  actionsTakenTe: z.string().trim().max(4000).optional(),
  resolutionOutcomeTe: z.string().trim().max(4000).optional(),
  pendingActions: z.array(z.string().trim().min(1)).max(20).optional(),
  evidenceReferences: z.array(z.string().uuid()).max(20).optional(),
});
export type SaveAtrDraftRequest = z.infer<typeof saveAtrDraftRequestSchema>;
