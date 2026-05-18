import { Inject, Injectable, Logger } from '@nestjs/common';
import { Knex } from 'knex';
import { transaction } from 'objection';
import { KNEX_CONNECTION } from '../database/knex.token';
import { WebhookEventModel } from '../models/webhook-event.model';
import { PaymentsService } from '../payments/payments.service';
import { PaymentWebhookDto } from './dto/payment-webhook.dto';

export interface WebhookResult {
  status: 'accepted' | 'duplicate';
  webhookEventId: string;
  alreadyProcessedAt: string | null;
}

@Injectable()
export class WebhooksService {
  private readonly logger = new Logger(WebhooksService.name);

  constructor(
    @Inject(KNEX_CONNECTION) private readonly knex: Knex,
    private readonly payments: PaymentsService,
  ) {}

  /**
   * Idempotent webhook ingestion.
   *  - UNIQUE(provider, provider_event_id) prevents duplicate rows.
   *  - On duplicate we return the original record without re-processing.
   */
  async ingestPayment(dto: PaymentWebhookDto): Promise<WebhookResult> {
    return transaction(this.knex, async (trx) => {
      const existing = await WebhookEventModel.query(trx).findOne({
        provider: dto.provider,
        provider_event_id: dto.provider_event_id,
      });
      if (existing) {
        return {
          status: 'duplicate',
          webhookEventId: existing.id,
          alreadyProcessedAt: existing.processed_at,
        };
      }

      let inserted: WebhookEventModel;
      try {
        inserted = await WebhookEventModel.query(trx).insertAndFetch({
          provider: dto.provider,
          provider_event_id: dto.provider_event_id,
          event_type: dto.event_type ?? null,
          status: 'received',
          payload: dto.payload,
          processed_at: null,
          error: null,
        });
      } catch (err: unknown) {
        if ((err as { code?: string }).code === '23505') {
          // Lost the race; treat as duplicate.
          const row = await WebhookEventModel.query(trx).findOne({
            provider: dto.provider,
            provider_event_id: dto.provider_event_id,
          });
          if (row) {
            return {
              status: 'duplicate',
              webhookEventId: row.id,
              alreadyProcessedAt: row.processed_at,
            };
          }
        }
        throw err;
      }

      // Record an idempotent payment_event keyed off the webhook id.
      // (Simplified: real provider-specific handling would dispatch by event_type.)
      await this.payments.record({
        order_id: null,
        provider: dto.provider,
        provider_event_id: dto.provider_event_id,
        idempotency_key: `webhook:${dto.provider}:${dto.provider_event_id}`,
        type: dto.event_type ?? 'unknown',
        amount_cents: null,
        currency: null,
        payload: dto.payload,
      });

      const processed = await WebhookEventModel.query(trx).patchAndFetchById(
        inserted.id,
        { status: 'processed', processed_at: new Date().toISOString() },
      );

      this.logger.log(
        `Processed webhook ${dto.provider}:${dto.provider_event_id} (${processed.id})`,
      );

      return {
        status: 'accepted',
        webhookEventId: processed.id,
        alreadyProcessedAt: processed.processed_at,
      };
    });
  }
}
