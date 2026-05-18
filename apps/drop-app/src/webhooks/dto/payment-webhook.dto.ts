import { IsObject, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class PaymentWebhookDto {
  @IsString() @MinLength(1) @MaxLength(80)
  provider!: string;

  @IsString() @MinLength(1) @MaxLength(200)
  provider_event_id!: string;

  @IsOptional() @IsString() @MaxLength(120)
  event_type?: string;

  @IsObject()
  payload!: Record<string, unknown>;
}
