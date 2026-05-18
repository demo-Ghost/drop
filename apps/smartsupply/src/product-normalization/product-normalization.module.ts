import { Module } from '@nestjs/common';
import { ProductSearchModule } from '../product-search/product-search.module';
import { ProductNormalizationService } from './product-normalization.service';

@Module({
  imports: [ProductSearchModule],
  providers: [ProductNormalizationService],
  exports: [ProductNormalizationService],
})
export class ProductNormalizationModule {}
