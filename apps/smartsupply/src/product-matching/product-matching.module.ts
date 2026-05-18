import { Module } from '@nestjs/common';
import { ProductExtractionModule } from '../product-extraction/product-extraction.module';
import { ProductSearchModule } from '../product-search/product-search.module';
import { ProductMatchingService } from './product-matching.service';
import { ProductMatchingController } from './product-matching.controller';

@Module({
  imports: [ProductExtractionModule, ProductSearchModule],
  controllers: [ProductMatchingController],
  providers: [ProductMatchingService],
  exports: [ProductMatchingService],
})
export class ProductMatchingModule {}
