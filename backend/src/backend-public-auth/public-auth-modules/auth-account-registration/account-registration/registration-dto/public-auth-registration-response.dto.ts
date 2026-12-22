// RESPONSIBILITY: Response DTO for account registration (Rule 28, Rule 82, Rule 82A, Rule 116).
// FLOW: PublicAuthRegistrationMapper -> PublicAuthRegistrationResponseDto -> ApiSuccess

import { ApiProperty } from '@nestjs/swagger';

import { PublicAuthRegistrationStatus } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';

/** Canonical success payload wrapped in `ApiSuccess<PublicAuthRegistrationResponseDto>`. */
export class PublicAuthRegistrationResponseDto {
  /** UUID of the created `public_auth_registrations` row. */
  @ApiProperty({ format: 'uuid' })
  declare registrationId: string;

  /** UUID of the provisioned `public.users` owner account. */
  @ApiProperty({ format: 'uuid' })
  declare userId: string;

  /** Sanitized owner full name. */
  @ApiProperty({ example: 'Aarav Mehta' })
  declare ownerName: string;

  /** Sanitized library name. */
  @ApiProperty({ example: 'Takshila Central Library' })
  declare libraryName: string;

  /** Lowercase normalized owner email address. */
  @ApiProperty({ example: 'owner@takshila.org' })
  declare email: string;

  /** Whitespace-normalized phone number (`+91XXXXXXXXXX`). */
  @ApiProperty({ example: '+919876543210' })
  declare phone: string;

  /** Current registration lifecycle status. */
  @ApiProperty({ enum: PublicAuthRegistrationStatus })
  declare status: `${PublicAuthRegistrationStatus}`;

  /** Idempotency key bound to this registration intent. */
  @ApiProperty()
  declare idempotencyKey: string;

  /** ISO-8601 UTC creation timestamp. */
  @ApiProperty({ format: 'date-time' })
  declare createdAt: string;
}
