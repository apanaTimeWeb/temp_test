// RESPONSIBILITY: Request DTO and Zod schema for updating Superadmin library profile configuration (Rule 3 & Rule 116).
// FLOW: SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> SuperadminLibrariesProfileConfigurationLibraryProfileUpdateRequestDto

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-constants.js';

const OptionalProfilePhoneSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => (typeof value === 'string' ? value.trim() : ''))
  .refine(
    (value) =>
      value === '' ||
      (SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.PHONE_REGEX.test(value) && /[0-9]/.test(value)),
    'Invalid phone number format.',
  )
  .transform((value) => (value === '' ? null : value));

export const LibraryProfileUpdateRequestSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(254),
    phone: OptionalProfilePhoneSchema,
  })
  .strict();

export class SuperadminLibrariesProfileConfigurationLibraryProfileUpdateRequestDto {
  @ApiProperty()
  declare fullName: string;
  @ApiProperty()
  declare email: string;
  @ApiPropertyOptional({ nullable: true })
  declare phone?: string | null;
}
