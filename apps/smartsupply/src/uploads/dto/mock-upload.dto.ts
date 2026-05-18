import { z } from 'zod';

export const MockUploadSchema = z.object({
  type: z.enum(['invoice', 'excel', 'csv', 'supplier_catalog', 'other']),
  merchantId: z.string().uuid().optional(),
  supplierId: z.string().uuid().optional(),
  fileName: z.string().max(300).optional(),
  rows: z
    .array(
      z.object({
        rawName: z.string().min(1).max(400),
        quantity: z.number().nullable().optional(),
        unit: z.string().max(40).nullable().optional(),
      }),
    )
    .min(1)
    .max(500),
});
export type MockUploadDto = z.infer<typeof MockUploadSchema>;
