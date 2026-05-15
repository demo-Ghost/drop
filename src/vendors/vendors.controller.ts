import { Body, Controller, Get, Post } from '@nestjs/common';
import { VendorsService } from './vendors.service';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { VendorModel } from '../models/vendor.model';

@Controller('vendors')
export class VendorsController {
  constructor(private readonly vendors: VendorsService) {}

  @Get() list(): Promise<VendorModel[]> { return this.vendors.list(); }

  @Post() create(@Body() dto: CreateVendorDto): Promise<VendorModel> {
    return this.vendors.create(dto);
  }
}
