import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateVendorDto {
  @IsString() @MinLength(1) @MaxLength(200)
  name!: string;

  @IsString() @MinLength(1) @MaxLength(200)
  slug!: string;
}
