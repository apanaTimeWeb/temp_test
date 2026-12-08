// RESPONSIBILITY: Command response DTO for library profile configuration updates (Rule 28 & Rule 116).
// FLOW: CommandController -> superadmin-libraries-profile-configuration-command-response.dto.ts -> ApiSuccess envelope.

import type { LibraryProfileConfigurationDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';

export class SuperadminLibrariesProfileConfigurationCommandResponseDto {
  declare success: true;
  declare message: string;
  declare data: LibraryProfileConfigurationDomainRecord;
  declare requestId: string;
  declare statusCode: number;
}
