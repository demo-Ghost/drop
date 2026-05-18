import { RelationMappings } from 'objection';
import { BaseModel } from '../common/base.model';
import { CampaignParticipantModel } from './campaign-participant.model';

export type CampaignStatus = 'draft' | 'active' | 'succeeded' | 'failed' | 'cancelled';

export class CampaignModel extends BaseModel {
  static override tableName = 'campaigns';

  /** ID of the Vendure ProductVariant this campaign sells. */
  vendure_variant_id!: string;
  title!: string;
  status!: CampaignStatus;
  min_quantity!: number;
  max_quantity!: number | null;
  current_quantity!: number;
  starts_at!: string;
  ends_at!: string;

  participants?: CampaignParticipantModel[];

  static override get relationMappings(): RelationMappings {
    return {
      participants: {
        relation: BaseModel.HasManyRelation,
        modelClass: CampaignParticipantModel,
        join: { from: 'campaigns.id', to: 'campaign_participants.campaign_id' },
      },
    };
  }

  static override jsonSchema = {
    type: 'object',
    required: ['vendure_variant_id', 'title', 'min_quantity', 'starts_at', 'ends_at'],
    properties: {
      vendure_variant_id: { type: 'string', minLength: 1 },
      title: { type: 'string', minLength: 1, maxLength: 200 },
      status: { type: 'string', enum: ['draft', 'active', 'succeeded', 'failed', 'cancelled'] },
      min_quantity: { type: 'integer', minimum: 1 },
      max_quantity: { type: ['integer', 'null'], minimum: 1 },
      current_quantity: { type: 'integer', minimum: 0 },
    },
  };
}
