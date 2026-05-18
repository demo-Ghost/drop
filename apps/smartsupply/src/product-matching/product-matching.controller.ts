import {
  BadRequestException,
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { ProductMatchingService } from './product-matching.service';
import { RawMatchSchema } from './dto/raw-match.dto';

@Controller('product-matching')
export class ProductMatchingController {
  constructor(private readonly matching: ProductMatchingService) {}

  @Post('raw')
  async raw(@Body() body: unknown) {
    const parsed = RawMatchSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    return this.matching.suggestMatchesForRawInput(parsed.data.rawInput, {
      merchantId: parsed.data.merchantId,
    });
  }

  @Post('merchant-product/:id/supplier-suggestions')
  async forMerchantProduct(@Param('id', ParseUUIDPipe) id: string) {
    const suggestions = await this.matching.suggestSupplierMatchesForMerchantProduct(id);
    return { suggestions };
  }

  @Post('supplier-product/:id/canonical-suggestions')
  async forSupplierProduct(@Param('id', ParseUUIDPipe) id: string) {
    const suggestions = await this.matching.suggestCanonicalMatchesForSupplierProduct(id);
    return { suggestions };
  }
}
