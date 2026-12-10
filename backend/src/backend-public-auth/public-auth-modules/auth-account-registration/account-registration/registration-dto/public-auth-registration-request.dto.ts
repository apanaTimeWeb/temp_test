// RESPONSIBILITY: Validated request DTO for account registration (Rule 3, Rule 37, Rule 116).
// FLOW: HTTP Body -> PublicAuthRegistrationRequestDto -> Controller -> Service

import { ApiProperty } from '@nestjs/swagger';

import { IsEmail, IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class PublicAuthRegistrationRequestDto {
  @ApiProperty({ example: 'Aarav Mehta', minLength: 2 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(120)
  declare ownerName: string;

  @ApiProperty({ example: 'Takshila Central Library', minLength: 2 })
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(160)
  declare libraryName: string;

  @ApiProperty({ example: 'owner@takshila.org' })
  @IsEmail()
  @MaxLength(255)
  declare email: string;

  @ApiProperty({ example: '+91 9876543210' })
  @IsString()
  @Matches(/^\+91\s?\d{10}$/)
  declare phone: string;

  @ApiProperty({ example: 'Password123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/[A-Z]/)
  @Matches(/[0-9]/)
  declare password: string;
}
