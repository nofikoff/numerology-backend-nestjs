import { IsDateString, IsOptional, IsIn, IsUrl } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBeforeToday } from '../../common';

export class CreatePaidCalculationDto {
  @ApiProperty({
    description: 'Birth date of the first person',
    example: '1990-05-15',
  })
  @IsDateString()
  @IsBeforeToday({ message: 'Birth date must be in the past' })
  person1_date: string;

  @ApiProperty({
    description: 'Birth date of the second person',
    example: '1992-08-20',
  })
  @IsDateString()
  @IsBeforeToday({ message: 'Birth date must be in the past' })
  person2_date: string;

  @ApiProperty({
    description: 'Payment tier',
    enum: ['standard', 'premium'],
    example: 'premium',
  })
  @IsIn(['standard', 'premium'])
  tier: 'standard' | 'premium';

  @ApiPropertyOptional({
    description: 'Locale for the calculation',
    enum: ['en', 'ru', 'uk'],
    default: 'en',
  })
  @IsOptional()
  @IsIn(['en', 'ru', 'uk'])
  locale?: string;

  @ApiPropertyOptional({
    description: 'URL to redirect after successful payment',
    example: 'https://example.com/success',
  })
  @IsOptional()
  @IsUrl()
  success_url?: string;

  @ApiPropertyOptional({
    description: 'URL to redirect if payment is cancelled',
    example: 'https://example.com/cancel',
  })
  @IsOptional()
  @IsUrl()
  cancel_url?: string;
}
