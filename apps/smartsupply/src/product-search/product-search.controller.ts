import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { SearchSchema } from './dto/search.dto';
import { ProductSearchService } from './product-search.service';

@Controller('product-search')
export class ProductSearchController {
  constructor(private readonly search: ProductSearchService) {}

  @Post('supplier-products')
  async supplier(@Body() body: unknown) {
    const parsed = SearchSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const hits = await this.search.searchSupplierProducts(
      parsed.data.query,
      parsed.data.filters,
      parsed.data.limit,
    );
    return { hits };
  }

  @Post('canonical-products')
  async canonical(@Body() body: unknown) {
    const parsed = SearchSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const hits = await this.search.searchCanonicalProducts(
      parsed.data.query,
      parsed.data.filters,
      parsed.data.limit,
    );
    return { hits };
  }
}
