import { RelationMappings } from 'objection';
import { BaseModel } from '../common/base.model';
import { CampaignModel } from './campaign.model';
import { UserModel } from './user.model';

export class CampaignParticipantModel extends BaseModel {
  static override tableName = 'campaign_participants';

  campaign_id!: string;
  user_id!: string;
  quantity!: number;
  status!: 'joined' | 'cancelled';

  campaign?: CampaignModel;
  user?: UserModel;

  static override get relationMappings(): RelationMappings {
    return {
      campaign: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: CampaignModel,
        join: { from: 'campaign_participants.campaign_id', to: 'campaigns.id' },
      },
      user: {
        relation: BaseModel.BelongsToOneRelation,
        modelClass: UserModel,
        join: { from: 'campaign_participants.user_id', to: 'users.id' },
      },
    };
  }
}
