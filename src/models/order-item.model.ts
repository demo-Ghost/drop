import { RelationMappings } from 'objection';
import { BaseModel } from '../common/base.model';
import { OrderModel } from './order.model';
import { ProductVariantModel } from './product-variant.model';

export class OrderItemModel extends BaseModel {
  static override tableName = 'order_items';

  order_id!: string;
  product_variant_id!: string;
  quantity!: number;
  unit_price_cents!: number;
  currency!: string;

  order?: OrderModel;
  variant?: ProductVariantModel;

  static override get relationMappings(): RelationMappings {
    return {
      order: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: OrderModel,
        join: { from: 'order_items.order_id', to: 'orders.id' },
      },
      variant: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: ProductVariantModel,
        join: { from: 'order_items.product_variant_id', to: 'product_variants.id' },
      },
    };
  }
}
