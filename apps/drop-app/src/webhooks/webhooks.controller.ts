import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { WebhooksService, WebhookResult } from './webhooks.service';
import { PaymentWebhookDto } from './dto/payment-webhook.dto';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooks: WebhooksService) {}

  @Post('payments')
  @HttpCode(200)
  ingestPayment(@Body() dto: PaymentWebhookDto): Promise<WebhookResult> {
    return this.webhooks.ingestPayment(dto);
  }
}
