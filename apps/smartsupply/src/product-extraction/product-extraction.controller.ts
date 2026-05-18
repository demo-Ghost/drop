import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { ExtractRawSchema } from './dto/extract-raw.dto';
import { ProductExtractionService } from './product-extraction.service';

@Controller('product-extraction')
export class ProductExtractionController {
  constructor(private readonly extraction: ProductExtractionService) {}

  @Post('raw')
  async extractRaw(@Body() body: unknown) {
    const parsed = ExtractRawSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const attrs = await this.extraction.extractFromRawName(parsed.data.rawName);
    return { rawName: parsed.data.rawName, attributes: attrs };
  }
}
