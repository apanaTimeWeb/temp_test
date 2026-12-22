// RESPONSIBILITY: Response DTO for password reset (Rule 28, Rule 82, Rule 116).
// FLOW: Mapper -> PublicAuthPasswordResetResponseDto -> ApiSuccess

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Canonical success payload wrapped in `ApiSuccess<PublicAuthPasswordResetResponseDto>`. */
export class PublicAuthPasswordResetResponseDto {
  /** UUID of the account whose password was updated. */
  @ApiProperty({ format: 'uuid' })
  declare userId: string;

  /** Confirms all active sessions for the account were revoked atomically. */
  @ApiProperty({ example: true })
  declare sessionsRevoked: boolean;

  /** Echoes the supplied UUIDv4 `Idempotency-Key`, or `null` when omitted. */
  @ApiPropertyOptional({ nullable: true, format: 'uuid' })
  declare idempotencyKey: string | null;
}
