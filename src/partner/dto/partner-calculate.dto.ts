import { IsDateString, IsOptional, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PartnerCalculateDto {
  @ApiProperty({ description: 'First person birth date', example: '1990-01-15' })
  @IsDateString()
  person1_date!: string;

  @ApiProperty({ description: 'Second person birth date', example: '1992-06-20' })
  @IsDateString()
  person2_date!: string;

  @ApiPropertyOptional({ description: 'Locale', enum: ['en', 'ru', 'uk'], default: 'en' })
  @IsOptional()
  @IsIn(['en', 'ru', 'uk'])
  locale?: string;
}
