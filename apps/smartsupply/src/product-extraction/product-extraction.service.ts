import { Inject, Injectable } from '@nestjs/common';
import {
  AI_PRODUCT_PARSER,
  AiProductParserProvider,
  ExtractedAttributes,
  ParsedRowInput,
} from './ai-product-parser.interface';
import { ProductTextNormalizer } from './product-text.normalizer';

@Injectable()
export class ProductExtractionService {
  constructor(
    @Inject(AI_PRODUCT_PARSER) private readonly parser: AiProductParserProvider,
    private readonly normalizer: ProductTextNormalizer,
  ) {}

  extractFromRawName(rawName: string): Promise<ExtractedAttributes> {
    return this.parser.extractFromRawName(rawName);
  }

  extractFromParsedRow(row: ParsedRowInput): Promise<ExtractedAttributes> {
    return this.parser.extractFromParsedRow(row);
  }

  normalizeUnits(input: string) {
    return this.normalizer.normalizeUnits(input);
  }

  normalizePackageInfo(input: string) {
    return this.normalizer.normalizePackageInfo(input);
  }
}
