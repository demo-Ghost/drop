import { Injectable } from '@nestjs/common';
import { VendorModel } from '../models/vendor.model';
import { CreateVendorDto } from './dto/create-vendor.dto';

@Injectable()
export class VendorsService {
  list(): Promise<VendorModel[]> {
    return VendorModel.query().orderBy('created_at', 'desc').limit(100).execute();
  }

  create(dto: CreateVendorDto): Promise<VendorModel> {
    return VendorModel.query().insertAndFetch({ ...dto, status: 'active' }).execute();
  }
}
