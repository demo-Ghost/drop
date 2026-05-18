import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { CampaignsService, JoinCampaignResult } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { JoinCampaignDto } from './dto/join-campaign.dto';
import { CampaignModel } from '../models/campaign.model';

@Controller('campaigns')
export class CampaignsController {
  constructor(private readonly campaigns: CampaignsService) {}

  @Get() list(): Promise<CampaignModel[]> { return this.campaigns.list(); }

  @Post()
  create(@Body() dto: CreateCampaignDto): Promise<CampaignModel> {
    return this.campaigns.create(dto);
  }

  @Post(':campaignId/join')
  join(
    @Param('campaignId', new ParseUUIDPipe()) campaignId: string,
    @Body() dto: JoinCampaignDto,
  ): Promise<JoinCampaignResult> {
    return this.campaigns.join(campaignId, dto);
  }
}
