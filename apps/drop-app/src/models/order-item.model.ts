import { RelationMappings } from 'objection';
import { BaseModel } from '../common/base.model';
import { OrderModel } from './order.model';

export class OrderItemModel extends BaseModel {
  static override tableName = 'order_items';

  order_id!: string;
  /** Vendure ProductVariant ID. */
  vendure_variant_id!: string;
  quantity!: number;
  unit_price_cents!: number;
  currency!: string;

  order?: OrderModel;

  static override get relationMappings(): RelationMappings {
    return {
      order: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: OrderModel,
        join: { from: 'order_items.order_id', to: 'orders.id' },
      },
    };
  }
}
