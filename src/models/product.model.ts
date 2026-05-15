import { RelationMappings } from 'objection';
import { BaseModel } from '../common/base.model';
import { VendorModel } from './vendor.model';
import { ProductVariantModel } from './product-variant.model';

export class ProductModel extends BaseModel {
  static override tableName = 'products';

  vendor_id!: string;
  name!: string;
  slug!: string;
  description!: string | null;
  status!: 'draft' | 'published' | 'archived';

  vendor?: VendorModel;
  variants?: ProductVariantModel[];

  static override get relationMappings(): RelationMappings {
    return {
      vendor: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: VendorModel,
        join: { from: 'products.vendor_id', to: 'vendors.id' },
      },
      variants: {
        relation: BaseModel.HasManyRelation,
        modelClass: ProductVariantModel,
        join: { from: 'products.id', to: 'product_variants.product_id' },
      },
    };
  }
}
