// RESPONSIBILITY: Response DTO for library profile configuration queries (Rule 28 & Rule 116).
// FLOW: SuperadminLibrariesProfileConfigurationLibraryProfileQueryService | superadmin-libraries-profile-configuration-response.mapper.ts -> SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { LibraryProfileConfigurationDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';

export class SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto {
  @ApiProperty()
  declare success: true;
  @ApiProperty()
  declare message: string;
  @ApiProperty()
  declare data: LibraryProfileConfigurationDomainRecord;
  @ApiProperty()
  declare requestId: string;
  @ApiProperty()
  declare statusCode: number;
}
