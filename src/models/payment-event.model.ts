import { BaseModel } from '../common/base.model';

/**
 * Records every payment-side mutation we apply.
 * `idempotency_key` ensures we never apply the same logical operation twice.
 */
export class PaymentEventModel extends BaseModel {
  static override tableName = 'payment_events';

  order_id!: string | null;
  provider!: string;
  provider_event_id!: string | null;
  idempotency_key!: string;
  type!: string;
  amount_cents!: number | null;
  currency!: string | null;
  payload!: Record<string, unknown>;
}
