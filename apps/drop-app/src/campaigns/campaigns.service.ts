import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { Knex } from 'knex';
import { transaction } from 'objection';
import { KNEX_CONNECTION } from '../database/knex.token';
import { CampaignModel } from '../models/campaign.model';
import { CampaignParticipantModel } from '../models/campaign-participant.model';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { JoinCampaignDto } from './dto/join-campaign.dto';

export interface JoinCampaignResult {
  campaignId: string;
  participantId: string;
  joinedQuantity: number;
  newCurrentQuantity: number;
  campaignStatus: CampaignModel['status'];
}

@Injectable()
export class CampaignsService {
  constructor(@Inject(KNEX_CONNECTION) private readonly knex: Knex) {}

  list(): Promise<CampaignModel[]> {
    return CampaignModel.query().orderBy('created_at', 'desc').limit(100).execute();
  }

  create(dto: CreateCampaignDto): Promise<CampaignModel> {
    if (new Date(dto.ends_at) <= new Date(dto.starts_at)) {
      throw new BadRequestException('ends_at must be after starts_at');
    }
    return CampaignModel.query().insertAndFetch({
      vendure_variant_id: dto.vendure_variant_id,
      title: dto.title,
      status: 'active',
      min_quantity: dto.min_quantity,
      max_quantity: dto.max_quantity ?? null,
      current_quantity: 0,
      starts_at: dto.starts_at,
      ends_at: dto.ends_at,
    }).execute();
  }

  /**
   * Join a campaign safely:
   *   1. Open a transaction.
   *   2. SELECT ... FOR UPDATE the campaign row to serialize concurrent joins.
   *   3. Validate status / window / capacity.
   *   4. Insert a campaign_participant (DB unique constraint also blocks duplicates).
   *   5. Increment current_quantity.
   *
   * Database constraints back this up:
   *   - UNIQUE(campaign_id, user_id) on campaign_participants
   *   - CHECK(current_quantity >= 0) on campaigns
   */
  async join(campaignId: string, dto: JoinCampaignDto): Promise<JoinCampaignResult> {
    return transaction(this.knex, async (trx) => {
      // Lock the campaign row.
      const locked = await CampaignModel.query(trx)
        .findById(campaignId)
        .forUpdate();

      if (!locked) {
        throw new NotFoundException(`Campaign ${campaignId} not found`);
      }

      if (locked.status !== 'active') {
        throw new BadRequestException(`Campaign is not active (status=${locked.status})`);
      }

      const now = Date.now();
      if (now < new Date(locked.starts_at).getTime()) {
        throw new BadRequestException('Campaign has not started yet');
      }
      if (now > new Date(locked.ends_at).getTime()) {
        throw new BadRequestException('Campaign has ended');
      }

      const newQuantity = locked.current_quantity + dto.quantity;
      if (locked.max_quantity !== null && newQuantity > locked.max_quantity) {
        throw new BadRequestException('Insufficient remaining capacity');
      }

      // Defensive duplicate check; the UNIQUE index is the source of truth.
      const existing = await CampaignParticipantModel.query(trx)
        .where({ campaign_id: campaignId, user_id: dto.userId })
        .first();
      if (existing) {
        throw new ConflictException('User has already joined this campaign');
      }

      let participant: CampaignParticipantModel;
      try {
        participant = await CampaignParticipantModel.query(trx).insertAndFetch({
          campaign_id: campaignId,
          user_id: dto.userId,
          quantity: dto.quantity,
          status: 'joined',
        });
      } catch (err: unknown) {
        // Postgres unique violation = 23505.
        if (isPgUniqueViolation(err)) {
          throw new ConflictException('User has already joined this campaign');
        }
        throw err;
      }

      const updated = await CampaignModel.query(trx)
        .patchAndFetchById(campaignId, {
          current_quantity: newQuantity,
        });

      return {
        campaignId: updated.id,
        participantId: participant.id,
        joinedQuantity: dto.quantity,
        newCurrentQuantity: updated.current_quantity,
        campaignStatus: updated.status,
      };
    });
  }
}

function isPgUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === '23505'
  );
}
