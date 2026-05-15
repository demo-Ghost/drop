import { Body, Controller, Get, Post } from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { CreateVariantDto } from './dto/create-variant.dto';
import { ProductModel } from '../models/product.model';
import { ProductVariantModel } from '../models/product-variant.model';

@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Get() list(): Promise<ProductModel[]> { return this.products.list(); }

  @Post()
  create(@Body() dto: CreateProductDto): Promise<ProductModel> {
    return this.products.create(dto);
  }

  @Post('variants')
  createVariant(@Body() dto: CreateVariantDto): Promise<ProductVariantModel> {
    return this.products.createVariant(dto);
  }
}
