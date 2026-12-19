import { z } from "zod";

/**
 * Small, reusable validation building blocks shared across feature
 * validation schemas (e.g. src/features/{feature}/validations.ts, added as
 * each feature's API routes are implemented).
 */

// PostgreSQL accepts canonical UUIDs of any variant, including our fixed seed IDs.
// Strict RFC-variant validation would incorrectly reject the seeded departments.
export const uuidSchema = z
  .string()
  .regex(/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i, "Invalid record identifier.");

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
