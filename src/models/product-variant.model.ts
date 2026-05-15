import { RelationMappings } from 'objection';
import { BaseModel } from '../common/base.model';
import { ProductModel } from './product.model';

export class ProductVariantModel extends BaseModel {
  static override tableName = 'product_variants';

  product_id!: string;
  sku!: string;
  name!: string;
  price_cents!: number;
  currency!: string;
  status!: 'active' | 'disabled';

  product?: ProductModel;

  static override get relationMappings(): RelationMappings {
    return {
      product: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: ProductModel,
        join: { from: 'product_variants.product_id', to: 'products.id' },
      },
    };
  }
}
