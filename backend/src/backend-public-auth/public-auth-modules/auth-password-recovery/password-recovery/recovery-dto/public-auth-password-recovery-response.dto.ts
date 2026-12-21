// RESPONSIBILITY: Response DTO for password recovery (Rule 28, Rule 82, Rule 116).
// FLOW: Mapper -> PublicAuthPasswordRecoveryResponseDto -> ApiSuccess

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Enumeration-safe response payload wrapped in `ApiSuccess<PublicAuthPasswordRecoveryResponseDto>`. */
export class PublicAuthPasswordRecoveryResponseDto {
  /** Always `true` regardless of whether an account matched the submitted identity. */
  @ApiProperty({ example: true })
  declare accepted: boolean;

  /** Echoes the supplied UUIDv4 `Idempotency-Key`, or `null` when omitted. */
  @ApiPropertyOptional({ nullable: true, format: 'uuid' })
  declare idempotencyKey: string | null;
}
