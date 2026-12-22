// RESPONSIBILITY: Validated request DTO for account registration (Rule 3, Rule 37, Rule 46, Rule 116).
// FLOW: HTTP Body -> PublicAuthRegistrationRequestDto -> Controller -> Service

import { ApiProperty } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';

import { PUBLIC_AUTH_REGISTRATION_LIMITS } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';

const trimString = ({ value }: { value: unknown }): unknown => (typeof value === 'string' ? value.trim() : value);

/**
 * Request payload accepted by `POST /auth/signup`.
 * Trims display/contact fields before validation; leaves `password` untouched for exact hashing.
 * `confirmPassword` is client-only and rejected by `forbidNonWhitelisted`.
 */
export class PublicAuthRegistrationRequestDto {
  /** Library owner full name (2–120 characters after trim & sanitization). */
  @ApiProperty({ example: 'Aarav Mehta', minLength: PUBLIC_AUTH_REGISTRATION_LIMITS.OWNER_NAME_MIN, maxLength: PUBLIC_AUTH_REGISTRATION_LIMITS.OWNER_NAME_MAX })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MinLength(PUBLIC_AUTH_REGISTRATION_LIMITS.OWNER_NAME_MIN)
  @MaxLength(PUBLIC_AUTH_REGISTRATION_LIMITS.OWNER_NAME_MAX)
  declare ownerName: string;

  /** Proposed library name for onboarding wizard setup (2–160 characters after trim & sanitization). */
  @ApiProperty({ example: 'Takshila Central Library', minLength: PUBLIC_AUTH_REGISTRATION_LIMITS.LIBRARY_NAME_MIN, maxLength: PUBLIC_AUTH_REGISTRATION_LIMITS.LIBRARY_NAME_MAX })
  @Transform(trimString)
  @IsString()
  @IsNotEmpty()
  @MinLength(PUBLIC_AUTH_REGISTRATION_LIMITS.LIBRARY_NAME_MIN)
  @MaxLength(PUBLIC_AUTH_REGISTRATION_LIMITS.LIBRARY_NAME_MAX)
  declare libraryName: string;

  /** Owner email address normalized to lowercase before uniqueness check and persistence. */
  @ApiProperty({ example: 'owner@takshila.org', maxLength: PUBLIC_AUTH_REGISTRATION_LIMITS.EMAIL_MAX })
  @Transform(trimString)
  @IsEmail()
  @MaxLength(PUBLIC_AUTH_REGISTRATION_LIMITS.EMAIL_MAX)
  declare email: string;

  /** Indian mobile number matching `+91` followed by 10 digits (optional whitespace stripped before storage). */
  @ApiProperty({ example: '+91 9876543210' })
  @Transform(trimString)
  @IsString()
  @Matches(/^\+91\s?\d{10}$/)
  declare phone: string;

  /** Raw account password (8–128 chars, ≥1 uppercase, ≥1 digit); never logged or echoed. */
  @ApiProperty({ example: 'Password123', minLength: PUBLIC_AUTH_REGISTRATION_LIMITS.PASSWORD_MIN, maxLength: PUBLIC_AUTH_REGISTRATION_LIMITS.PASSWORD_MAX })
  @IsString()
  @MinLength(PUBLIC_AUTH_REGISTRATION_LIMITS.PASSWORD_MIN)
  @MaxLength(PUBLIC_AUTH_REGISTRATION_LIMITS.PASSWORD_MAX)
  @Matches(/[A-Z]/)
  @Matches(/[0-9]/)
  declare password: string;
}
