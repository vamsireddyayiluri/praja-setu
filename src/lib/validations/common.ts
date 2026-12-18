import { z } from "zod";

/**
 * Small, reusable validation building blocks shared across feature
 * validation schemas (e.g. src/features/{feature}/validations.ts, added as
 * each feature's API routes are implemented).
 */

export const uuidSchema = z.string().uuid({ message: "Must be a valid UUID." });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
