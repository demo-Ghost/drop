import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { z } from 'zod';
import { ProductMatchSuggestionModel, SuggestionStatus } from '../models/product-match-suggestion.model';
import { ProductNormalizationService } from '../product-normalization/product-normalization.service';

const ListQuerySchema = z.object({
  status: z.enum(['pending', 'accepted', 'rejected']).optional(),
  minConfidence: z.coerce.number().min(0).max(1).optional(),
  maxConfidence: z.coerce.number().min(0).max(1).optional(),
  merchantProductId: z.string().uuid().optional(),
  supplierProductId: z.string().uuid().optional(),
  limit: z.coerce.number().int().positive().max(200).optional(),
});

const AcceptSchema = z.object({ userId: z.string().uuid().optional() });

@Controller('admin/product-match-suggestions')
export class AdminReviewController {
  constructor(private readonly normalization: ProductNormalizationService) {}

  @Get()
  async list(@Query() query: unknown) {
    const parsed = ListQuerySchema.safeParse(query);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const q = ProductMatchSuggestionModel.query();
    if (parsed.data.status) q.where('status', parsed.data.status as SuggestionStatus);
    if (parsed.data.minConfidence != null)
      q.where('confidence', '>=', parsed.data.minConfidence);
    if (parsed.data.maxConfidence != null)
      q.where('confidence', '<=', parsed.data.maxConfidence);
    if (parsed.data.merchantProductId)
      q.where('merchant_product_id', parsed.data.merchantProductId);
    if (parsed.data.supplierProductId)
      q.where('supplier_product_id', parsed.data.supplierProductId);
    const items = await q
      .orderBy('confidence', 'desc')
      .limit(parsed.data.limit ?? 50)
      .execute();
    return { items };
  }

  @Patch(':id/accept')
  async accept(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown) {
    const parsed = AcceptSchema.safeParse(body ?? {});
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const confirmed = await this.normalization.acceptSuggestion(id, parsed.data.userId);
    return { confirmed };
  }

  @Patch(':id/reject')
  async reject(@Param('id', ParseUUIDPipe) id: string) {
    await this.normalization.rejectSuggestion(id);
    return { ok: true };
  }
}
