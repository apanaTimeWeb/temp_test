// RESPONSIBILITY: Validated request DTO for password reset (Rule 3, Rule 37, Rule 116).
// FLOW: HTTP Body -> PublicAuthPasswordResetRequestDto -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { IsOptional, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

export class PublicAuthPasswordResetRequestDto {
  @ApiPropertyOptional({ example: 'owner@takshila.org', description: 'Email or phone identity bound to the OTP challenge (recommended).' })
  @IsOptional()
  @IsString()
  @MaxLength(254)
  declare identity?: string;

  @ApiProperty({ example: '123456', minLength: 6, maxLength: 6 })
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  declare otp: string;

  @ApiProperty({ example: 'NewSecret123', minLength: 8 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/[A-Z]/)
  @Matches(/[0-9]/)
  declare newPassword: string;
}
