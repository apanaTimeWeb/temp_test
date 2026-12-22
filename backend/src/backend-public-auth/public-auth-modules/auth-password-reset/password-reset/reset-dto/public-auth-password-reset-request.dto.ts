// RESPONSIBILITY: Validated request DTO for password reset (Rule 3, Rule 37, Rule 46, Rule 116).
// FLOW: HTTP Body -> PublicAuthPasswordResetRequestDto -> Controller -> Service

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsOptional, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

const trimString = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);

/**
 * Request body accepted by `POST /auth/reset-password`.
 * `confirmPassword` is client-only and rejected by `forbidNonWhitelisted`.
 */
export class PublicAuthPasswordResetRequestDto {
  /** Optional email or phone identity bound to the OTP challenge. */
  @ApiPropertyOptional({ example: 'owner@takshila.org', maxLength: 254, description: 'Email or phone identity bound to the OTP challenge.' })
  @Transform(trimString)
  @IsOptional()
  @IsString()
  @MaxLength(254)
  declare identity?: string;

  /** Exactly 6 ASCII digits matching the issued recovery OTP. */
  @ApiProperty({ example: '123456', minLength: 6, maxLength: 6 })
  @IsString()
  @Length(6, 6)
  @Matches(/^\d{6}$/)
  declare otp: string;

  /** New account password (8–128 chars, ≥1 uppercase, ≥1 digit); never logged or echoed. */
  @ApiProperty({ example: 'NewSecret123', minLength: 8, maxLength: 128 })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  @Matches(/[A-Z]/)
  @Matches(/[0-9]/)
  declare newPassword: string;
}
