// RESPONSIBILITY: Response DTO for password reset (Rule 28, Rule 82, Rule 116).
// FLOW: Mapper -> PublicAuthPasswordResetResponseDto -> ApiSuccess

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PublicAuthPasswordResetResponseDto {
  @ApiProperty({ format: 'uuid' })
  declare userId: string;

  @ApiProperty({ example: true })
  declare sessionsRevoked: boolean;

  @ApiPropertyOptional({ nullable: true })
  declare idempotencyKey: string | null;
}
