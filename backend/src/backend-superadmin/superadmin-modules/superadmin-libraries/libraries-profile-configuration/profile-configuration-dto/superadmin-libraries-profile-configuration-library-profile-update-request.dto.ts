// RESPONSIBILITY: Request DTO and Zod schema for updating Superadmin library profile configuration (Rule 3 & Rule 116).
// FLOW: SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> SuperadminLibrariesProfileConfigurationLibraryProfileUpdateRequestDto

import { ApiProperty } from '@nestjs/swagger';

import { z } from 'zod';

import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-constants.js';

export const LibraryProfileUpdateRequestSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(254),
    phone: z
      .string()
      .trim()
      .regex(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.PHONE_REGEX)
      .refine((v) => /[0-9]/.test(v)),
  })
  .strict();

export class SuperadminLibrariesProfileConfigurationLibraryProfileUpdateRequestDto {
  @ApiProperty()
  declare fullName: string;
  @ApiProperty()
  declare email: string;
  @ApiProperty()
  declare phone: string;
}
