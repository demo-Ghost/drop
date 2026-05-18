import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AI_PRODUCT_PARSER } from './ai-product-parser.interface';
import { MockAiProductParser } from './mock-ai-product.parser';
import { ProductExtractionService } from './product-extraction.service';
import { ProductExtractionController } from './product-extraction.controller';
import { ProductTextNormalizer } from './product-text.normalizer';
import type { AppConfig } from '../config/configuration';

@Module({
  controllers: [ProductExtractionController],
  providers: [
    ProductTextNormalizer,
    MockAiProductParser,
    {
      provide: AI_PRODUCT_PARSER,
      inject: [ConfigService, MockAiProductParser],
      useFactory: (
        config: ConfigService<AppConfig, true>,
        mock: MockAiProductParser,
      ) => {
        const provider = config.get('aiParserProvider', { infer: true });
        // Only mock is implemented today. Add OpenAI/Anthropic providers here later.
        if (provider !== 'mock') {
          // eslint-disable-next-line no-console
          console.warn(
            `AI_PARSER_PROVIDER="${provider}" requested but not implemented; falling back to mock.`,
          );
        }
        return mock;
      },
    },
    ProductExtractionService,
  ],
  exports: [ProductExtractionService, AI_PRODUCT_PARSER, ProductTextNormalizer],
})
export class ProductExtractionModule {}
