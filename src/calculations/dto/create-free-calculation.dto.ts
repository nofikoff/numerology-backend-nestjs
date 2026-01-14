import { IsDateString, IsOptional, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateFreeCalculationDto {
  @ApiProperty({
    description: 'Birth date of the first person',
    example: '1990-05-15',
  })
  @IsDateString()
  person1_date: string;

  @ApiProperty({
    description: 'Birth date of the second person',
    example: '1992-08-20',
  })
  @IsDateString()
  person2_date: string;

  @ApiPropertyOptional({
    description: 'Locale for the calculation',
    enum: ['en', 'ru', 'uk'],
    default: 'en',
  })
  @IsOptional()
  @IsIn(['en', 'ru', 'uk'])
  locale?: string;
}
