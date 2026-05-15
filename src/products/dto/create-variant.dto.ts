import { IsInt, IsString, IsUUID, MaxLength, Min, MinLength } from 'class-validator';

export class CreateVariantDto {
  @IsUUID() product_id!: string;
  @IsString() @MinLength(1) @MaxLength(120) sku!: string;
  @IsString() @MinLength(1) @MaxLength(200) name!: string;
  @IsInt() @Min(0) price_cents!: number;
  @IsString() @MinLength(3) @MaxLength(3) currency!: string;
}
