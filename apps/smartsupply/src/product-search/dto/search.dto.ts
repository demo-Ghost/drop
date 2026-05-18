import { z } from 'zod';

export const SearchSchema = z.object({
  query: z.string().min(1).max(400),
  filters: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
  limit: z.number().int().positive().max(50).optional(),
});

export type SearchDto = z.infer<typeof SearchSchema>;
