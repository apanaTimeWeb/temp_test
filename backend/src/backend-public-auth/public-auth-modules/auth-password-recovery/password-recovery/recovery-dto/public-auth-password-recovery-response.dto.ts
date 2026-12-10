// RESPONSIBILITY: Response DTO for password recovery (Rule 28, Rule 82, Rule 116).
// FLOW: Mapper -> PublicAuthPasswordRecoveryResponseDto -> ApiSuccess

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PublicAuthPasswordRecoveryResponseDto {
  @ApiProperty({ example: true })
  declare accepted: boolean;

  @ApiPropertyOptional({ nullable: true })
  declare idempotencyKey: string | null;
}
