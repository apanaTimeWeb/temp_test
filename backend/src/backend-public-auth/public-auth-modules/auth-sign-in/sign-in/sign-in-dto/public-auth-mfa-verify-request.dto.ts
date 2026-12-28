// RESPONSIBILITY: Request DTO for completing a TOTP MFA or recovery-code challenge (SEC-01).
// FLOW: POST /auth/mfa/verify -> PublicAuthMfaVerifyRequestDto -> PublicAuthSignInService.verifyMfa

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class PublicAuthMfaVerifyRequestDto {
  @ApiProperty({ description: 'Short-lived MFA challenge JWT returned by /auth/login when mfaRequired is true.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(2048)
  declare mfaChallengeToken: string;

  @ApiProperty({ example: '123456', description: '6-digit TOTP authenticator code or single-use recovery code.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(32)
  declare code: string;

  @ApiPropertyOptional({ description: 'Set true when submitting a recovery code instead of a 6-digit TOTP code.' })
  @IsOptional()
  @IsBoolean()
  isRecoveryCode?: boolean;
}
