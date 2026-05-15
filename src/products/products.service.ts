import { Injectable } from '@nestjs/common';
import { ProductModel } from '../models/product.model';
import { ProductVariantModel } from '../models/product-variant.model';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateVariantDto } from './dto/create-variant.dto';

@Injectable()
export class ProductsService {
  list(): Promise<ProductModel[]> {
    return ProductModel.query().withGraphFetched('variants').limit(100);
  }

  create(dto: CreateProductDto): Promise<ProductModel> {
    return ProductModel.query().insertAndFetch({
      vendor_id: dto.vendor_id,
      name: dto.name,
      slug: dto.slug,
      description: dto.description ?? null,
      status: 'draft',
    });
  }

  createVariant(dto: CreateVariantDto): Promise<ProductVariantModel> {
    return ProductVariantModel.query().insertAndFetch({
      ...dto,
      currency: dto.currency.toUpperCase(),
      status: 'active',
    });
  }
}
