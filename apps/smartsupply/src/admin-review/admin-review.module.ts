import { Module } from '@nestjs/common';
import { ProductNormalizationModule } from '../product-normalization/product-normalization.module';
import { AdminReviewController } from './admin-review.controller';

@Module({
  imports: [ProductNormalizationModule],
  controllers: [AdminReviewController],
})
export class AdminReviewModule {}
