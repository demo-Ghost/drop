import { RelationMappings } from 'objection';
import { BaseModel } from '../common/base.model';
import { ProductVariantModel } from './product-variant.model';
import { CampaignParticipantModel } from './campaign-participant.model';

export type CampaignStatus = 'draft' | 'active' | 'succeeded' | 'failed' | 'cancelled';

export class CampaignModel extends BaseModel {
  static override tableName = 'campaigns';

  product_variant_id!: string;
  title!: string;
  status!: CampaignStatus;
  min_quantity!: number;
  max_quantity!: number | null;
  current_quantity!: number;
  starts_at!: string;
  ends_at!: string;

  variant?: ProductVariantModel;
  participants?: CampaignParticipantModel[];

  static override get relationMappings(): RelationMappings {
    return {
      variant: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: ProductVariantModel,
        join: { from: 'campaigns.product_variant_id', to: 'product_variants.id' },
      },
      participants: {
        relation: BaseModel.HasManyRelation,
        modelClass: CampaignParticipantModel,
        join: { from: 'campaigns.id', to: 'campaign_participants.campaign_id' },
      },
    };
  }

  static override jsonSchema = {
    type: 'object',
    required: ['product_variant_id', 'title', 'min_quantity', 'starts_at', 'ends_at'],
    properties: {
      title: { type: 'string', minLength: 1, maxLength: 200 },
      status: { type: 'string', enum: ['draft', 'active', 'succeeded', 'failed', 'cancelled'] },
      min_quantity: { type: 'integer', minimum: 1 },
      max_quantity: { type: ['integer', 'null'], minimum: 1 },
      current_quantity: { type: 'integer', minimum: 0 },
    },
  };
}
