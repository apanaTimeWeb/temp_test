// RESPONSIBILITY: Validated request DTO for password recovery (Rule 3, Rule 37, Rule 46, Rule 116).
// FLOW: HTTP Body -> PublicAuthPasswordRecoveryRequestDto -> Controller -> Service

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

const trimString = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);

/** Request body accepted by `POST /auth/forgot-password`. */
export class PublicAuthPasswordRecoveryRequestDto {
  /** Registered email address or phone identifier (max 255 characters after trim). */
  @ApiProperty({ example: 'owner@takshila.org', maxLength: 255, description: 'Registered email address or phone number.' })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  declare identity: string;
}
