import { IsString, IsOptional, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreatePaymentDto {
  @ApiProperty({ description: 'Calculation ID' })
  @IsString()
  calculation_id!: string;

  @ApiProperty({ enum: ['standard', 'premium'], description: 'Payment tier' })
  @IsIn(['standard', 'premium'])
  tier!: 'standard' | 'premium';

  @ApiPropertyOptional({ enum: ['stripe', 'monobank'], description: 'Payment gateway' })
  @IsOptional()
  @IsString()
  gateway?: string;

  @ApiPropertyOptional({ description: 'Locale' })
  @IsOptional()
  @IsString()
  locale?: string;

  @ApiPropertyOptional({ description: 'Success redirect URL' })
  @IsOptional()
  @IsString()
  success_url?: string;

  @ApiPropertyOptional({ description: 'Cancel redirect URL' })
  @IsOptional()
  @IsString()
  cancel_url?: string;
}
