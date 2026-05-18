import { RelationMappings } from 'objection';
import { BaseModel } from '../common/base.model';
import { UserModel } from './user.model';
import { OrderItemModel } from './order-item.model';

export type OrderStatus =
  | 'pending'
  | 'authorized'
  | 'paid'
  | 'fulfilled'
  | 'cancelled'
  | 'refunded';

export class OrderModel extends BaseModel {
  static override tableName = 'orders';

  user_id!: string;
  campaign_id!: string | null;
  status!: OrderStatus;
  total_cents!: number;
  currency!: string;

  user?: UserModel;
  items?: OrderItemModel[];

  static override get relationMappings(): RelationMappings {
    return {
      user: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: UserModel,
        join: { from: 'orders.user_id', to: 'users.id' },
      },
      items: {
        relation: BaseModel.HasManyRelation,
        modelClass: OrderItemModel,
        join: { from: 'orders.id', to: 'order_items.order_id' },
      },
    };
  }
}
