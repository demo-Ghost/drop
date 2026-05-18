import { Controller, Get } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrderModel } from '../models/order.model';

@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get() list(): Promise<OrderModel[]> { return this.orders.list(); }
}
