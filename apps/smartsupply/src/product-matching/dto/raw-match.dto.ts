import { z } from 'zod';

export const RawMatchSchema = z.object({
  rawInput: z.string().min(1).max(400),
  merchantId: z.string().uuid().optional(),
});
export type RawMatchDto = z.infer<typeof RawMatchSchema>;
