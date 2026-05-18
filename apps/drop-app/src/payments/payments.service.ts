import { Injectable } from '@nestjs/common';
import { PaymentEventModel } from '../models/payment-event.model';

export interface RecordPaymentEventInput {
  order_id: string | null;
  provider: string;
  provider_event_id: string | null;
  idempotency_key: string;
  type: string;
  amount_cents: number | null;
  currency: string | null;
  payload: Record<string, unknown>;
}

@Injectable()
export class PaymentsService {
  /**
   * Idempotent recording of a payment-side mutation.
   * Returns the existing row if `idempotency_key` already exists.
   */
  async record(input: RecordPaymentEventInput): Promise<PaymentEventModel> {
    const existing = await PaymentEventModel.query()
      .findOne({ idempotency_key: input.idempotency_key });
    if (existing) return existing;

    try {
      return await PaymentEventModel.query().insertAndFetch(input);
    } catch (err: unknown) {
      // Race condition: another request inserted with the same key.
      if (
        typeof err === 'object' &&
        err !== null &&
        (err as { code?: string }).code === '23505'
      ) {
        const row = await PaymentEventModel.query()
          .findOne({ idempotency_key: input.idempotency_key });
        if (row) return row;
      }
      throw err;
    }
  }
}
