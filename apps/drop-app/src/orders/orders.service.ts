import { Injectable } from '@nestjs/common';
import { OrderModel } from '../models/order.model';

@Injectable()
export class OrdersService {
  list(): Promise<OrderModel[]> {
    return OrderModel.query()
      .withGraphFetched('items')
      .orderBy('created_at', 'desc')
      .limit(100)
      .execute();
  }
}
