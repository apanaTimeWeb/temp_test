// RESPONSIBILITY: Response DTO for account registration (Rule 28, Rule 82, Rule 82A, Rule 116).
// FLOW: PublicAuthRegistrationMapper -> PublicAuthRegistrationResponseDto -> ApiSuccess

import { ApiProperty } from '@nestjs/swagger';

import { PublicAuthRegistrationStatus } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';

export class PublicAuthRegistrationResponseDto {
  @ApiProperty({ format: 'uuid' })
  declare registrationId: string;

  @ApiProperty({ format: 'uuid' })
  declare userId: string;

  @ApiProperty({ example: 'Aarav Mehta' })
  declare ownerName: string;

  @ApiProperty({ example: 'Takshila Central Library' })
  declare libraryName: string;

  @ApiProperty({ example: 'owner@takshila.org' })
  declare email: string;

  @ApiProperty({ example: '+919876543210' })
  declare phone: string;

  @ApiProperty({ enum: PublicAuthRegistrationStatus })
  declare status: `${PublicAuthRegistrationStatus}`;

  @ApiProperty()
  declare idempotencyKey: string;

  @ApiProperty({ format: 'date-time' })
  declare createdAt: string;
}
