import { IsDateString, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';

export class CreateCampaignDto {
  /** Vendure ProductVariant ID (string — Vendure may use numeric or UUID). */
  @IsString() @MinLength(1) @MaxLength(120) vendure_variant_id!: string;
  @IsString() @MaxLength(200) title!: string;
  @IsInt() @Min(1) min_quantity!: number;
  @IsOptional() @IsInt() @Min(1) max_quantity?: number;
  @IsDateString() starts_at!: string;
  @IsDateString() ends_at!: string;
}
