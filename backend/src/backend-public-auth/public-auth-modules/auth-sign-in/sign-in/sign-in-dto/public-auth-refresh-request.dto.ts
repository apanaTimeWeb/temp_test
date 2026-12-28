// RESPONSIBILITY: Validated request DTOs for refresh-token renewal and best-effort logout (Rule 3, Rule 37, Rule 116).
// FLOW: HTTP Body -> PublicAuthRefreshRequestDto -> PublicAuthSignInCommandController -> PublicAuthSignInService

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

/**
 * Validated refresh-token request payload for `POST /auth/refresh`.
 */
export class PublicAuthRefreshRequestDto {
  /** Signed rotation-tracked refresh token previously issued by login or refresh (optional when HttpOnly cookie is present). */
  @ApiPropertyOptional({ description: 'Signed refresh token previously returned by /auth/login or /auth/refresh (falls back to HttpOnly libos_rt cookie).' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(4096)
  refreshToken?: string;
}

/**
 * Optional logout payload carrying refresh token so `/auth/logout` can revoke DB sessions even after access token expiry.
 */
export class PublicAuthLogoutRequestDto {
  @ApiPropertyOptional({ description: 'Optional refresh token to identify and revoke the current session.' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  @MaxLength(4096)
  refreshToken?: string;
}
