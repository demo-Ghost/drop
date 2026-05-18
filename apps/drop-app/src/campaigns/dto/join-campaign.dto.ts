import { IsInt, IsUUID, Min } from 'class-validator';

export class JoinCampaignDto {
  @IsUUID() userId!: string;
  @IsInt() @Min(1) quantity!: number;
}
