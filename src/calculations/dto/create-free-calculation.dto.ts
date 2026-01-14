import { IsDateString, IsOptional, IsIn } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBeforeToday } from '../../common';

export class CreateFreeCalculationDto {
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

  @ApiPropertyOptional({
    description: 'Locale for the calculation',
    enum: ['en', 'ru', 'uk'],
    default: 'en',
  })
  @IsOptional()
  @IsIn(['en', 'ru', 'uk'])
  locale?: string;
}
