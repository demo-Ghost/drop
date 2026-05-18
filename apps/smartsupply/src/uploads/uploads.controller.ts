import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { UploadProcessingService } from './upload-processing.service';
import { MockUploadSchema } from './dto/mock-upload.dto';

@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadProcessingService) {}

  @Post('mock')
  async mock(@Body() body: unknown) {
    const parsed = MockUploadSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException(parsed.error.flatten());
    const doc = await this.uploads.ingestMock(parsed.data);
    return { document: doc };
  }

  @Get(':id/parsed-rows')
  async rows(@Param('id', ParseUUIDPipe) id: string) {
    return { rows: await this.uploads.getParsedRows(id) };
  }

  @Post(':id/generate-suggestions')
  async generate(@Param('id', ParseUUIDPipe) id: string) {
    return { results: await this.uploads.generateSuggestionsForDocument(id) };
  }
}
