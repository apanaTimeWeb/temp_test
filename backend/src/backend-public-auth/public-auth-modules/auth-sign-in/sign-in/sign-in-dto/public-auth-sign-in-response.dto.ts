// RESPONSIBILITY: Response DTO for public auth sign-in (Rule 28, Rule 82, Rule 82A, Rule 116).
// FLOW: PublicAuthSignInMapper -> PublicAuthSignInResponseDto -> ApiSuccess<PublicAuthSignInResponseDto>

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { PublicAuthSignInRole, type PublicAuthRole } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';

/**
 * Canonical sign-in session payload returned inside `ApiSuccess<PublicAuthSignInResponseDto>.data`.
 */
export class PublicAuthSignInResponseDto {
  @ApiProperty({ format: 'uuid', description: 'Newly created user session identifier.' })
  declare sessionId: string;

  @ApiProperty({ description: 'Signed bearer access token bound to the newly created session.' })
  declare accessToken: string;

  @ApiProperty({ format: 'uuid', description: 'Authenticated user UUID.' })
  declare userId: string;

  @ApiProperty({ example: 'owner@takshila.org', description: 'Normalized user email address.' })
  declare email: string;

  @ApiProperty({ example: 'Aarav Mehta', description: 'User display name.' })
  declare displayName: string;

  @ApiProperty({ enum: PublicAuthSignInRole, description: 'Verified workspace role.' })
  declare role: PublicAuthRole;

  @ApiProperty({ format: 'date-time', description: 'UTC ISO-8601 session expiration timestamp.' })
  declare expiresAt: string;

  @ApiPropertyOptional({ nullable: true, description: 'Echoed Idempotency-Key header when supplied.' })
  declare idempotencyKey: string | null;

  @ApiPropertyOptional({ description: 'True when user signed in with a Superadmin-issued temporary password and must reset it.' })
  mustChangePassword?: boolean;
}
