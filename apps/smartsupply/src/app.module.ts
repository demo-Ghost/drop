import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';
import { DatabaseModule } from './database/database.module';
import { ProductExtractionModule } from './product-extraction/product-extraction.module';
import { ProductSearchModule } from './product-search/product-search.module';
import { ProductMatchingModule } from './product-matching/product-matching.module';
import { ProductNormalizationModule } from './product-normalization/product-normalization.module';
import { UploadsModule } from './uploads/uploads.module';
import { AdminReviewModule } from './admin-review/admin-review.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    DatabaseModule,
    ProductExtractionModule,
    ProductSearchModule,
    ProductMatchingModule,
    ProductNormalizationModule,
    UploadsModule,
    AdminReviewModule,
  ],
})
export class AppModule {}
