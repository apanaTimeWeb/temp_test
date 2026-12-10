// RESPONSIBILITY: Validated request DTO for password recovery (Rule 3, Rule 37, Rule 116).
// FLOW: HTTP Body -> PublicAuthPasswordRecoveryRequestDto -> Controller -> Service

import { ApiProperty } from '@nestjs/swagger';

import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class PublicAuthPasswordRecoveryRequestDto {
  /** User email or registered phone identifier. */
  @ApiProperty({ example: 'owner@takshila.org', description: 'Registered email address or phone number.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  declare identity: string;
}
