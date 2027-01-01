// RESPONSIBILITY: Validated request DTO for public auth sign-in (Rule 3, Rule 37, Rule 116).
// FLOW: HTTP Body -> PublicAuthSignInRequestDto -> PublicAuthSignInCommandController -> PublicAuthSignInService

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import {
  PublicAuthRoleIds,
  PublicAuthSignInRole,
  type PublicAuthRole,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';

export { PublicAuthRoleIds, type PublicAuthRole };

/**
 * Validated sign-in request payload.
 * Stripped of unrecognized fields by global ValidationPipe (whitelist + forbidNonWhitelisted).
 */
export class PublicAuthSignInRequestDto {
  /** User email or login identifier. */
  @ApiProperty({ example: 'admin@library.com', description: 'Registered user email address.' })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  declare email: string;

  /** Plaintext password verified against scrypt digest. */
  @ApiProperty({ example: 'Secret123', description: 'User account password.' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  declare password: string;

  /** Optional navigation context role (`superadmin` | `admin` | `manager`); omitted for unified email+password login. Server RBAC remains authoritative. */
  @ApiPropertyOptional({
    enum: PublicAuthSignInRole,
    example: PublicAuthSignInRole.ADMIN,
    description: 'Optional workspace navigation context role. When omitted, server resolves the assigned role deterministically after credential verification.',
  })
  @IsOptional()
  @IsEnum(PublicAuthSignInRole)
  declare role?: PublicAuthRole;
}
