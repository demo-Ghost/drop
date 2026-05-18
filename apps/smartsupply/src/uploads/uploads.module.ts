import { Module } from '@nestjs/common';
import { ProductExtractionModule } from '../product-extraction/product-extraction.module';
import { ProductMatchingModule } from '../product-matching/product-matching.module';
import { UploadProcessingService } from './upload-processing.service';
import { UploadsController } from './uploads.controller';

@Module({
  imports: [ProductExtractionModule, ProductMatchingModule],
  controllers: [UploadsController],
  providers: [UploadProcessingService],
  exports: [UploadProcessingService],
})
export class UploadsModule {}
