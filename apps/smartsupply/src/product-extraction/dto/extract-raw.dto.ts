import { z } from 'zod';

export const ExtractRawSchema = z.object({
  rawName: z.string().min(1).max(400),
});

export type ExtractRawDto = z.infer<typeof ExtractRawSchema>;
