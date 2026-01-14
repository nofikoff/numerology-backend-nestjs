import { IsEmail, IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendEmailDto {
  @ApiProperty({
    description: 'Secret code of the calculation',
    example: 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4',
    minLength: 32,
    maxLength: 32,
  })
  @IsString()
  @Length(32, 32)
  secret_code: string;

  @ApiProperty({
    description: 'Email address to send the report',
    example: 'user@example.com',
  })
  @IsEmail()
  email: string;
}
