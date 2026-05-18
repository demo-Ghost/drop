import { Controller, Get } from '@nestjs/common';

@Controller('payments')
export class PaymentsController {
  @Get('health') health(): { ok: boolean } { return { ok: true }; }
}
