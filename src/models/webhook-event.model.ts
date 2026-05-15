import { BaseModel } from '../common/base.model';

export type WebhookProcessingStatus = 'received' | 'processed' | 'failed';

export class WebhookEventModel extends BaseModel {
  static override tableName = 'webhook_events';

  provider!: string;
  provider_event_id!: string;
  event_type!: string | null;
  status!: WebhookProcessingStatus;
  payload!: Record<string, unknown>;
  processed_at!: string | null;
  error!: string | null;
}
