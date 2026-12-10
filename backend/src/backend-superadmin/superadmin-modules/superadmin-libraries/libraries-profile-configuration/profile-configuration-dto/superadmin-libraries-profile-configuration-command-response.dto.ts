// RESPONSIBILITY: Command response DTO for library profile configuration updates (Rule 28 & Rule 116).
// FLOW: SuperadminLibrariesProfileConfigurationCommandController | SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> SuperadminLibrariesProfileConfigurationCommandResponseDto

import { ApiProperty } from '@nestjs/swagger';

import type { LibraryProfileConfigurationDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';

export class SuperadminLibrariesProfileConfigurationCommandResponseDto {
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
