import { IsDateString, IsInt, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';

export class CreateCampaignDto {
  @IsUUID() product_variant_id!: string;
  @IsString() @MaxLength(200) title!: string;
  @IsInt() @Min(1) min_quantity!: number;
  @IsOptional() @IsInt() @Min(1) max_quantity?: number;
  @IsDateString() starts_at!: string;
  @IsDateString() ends_at!: string;
}
