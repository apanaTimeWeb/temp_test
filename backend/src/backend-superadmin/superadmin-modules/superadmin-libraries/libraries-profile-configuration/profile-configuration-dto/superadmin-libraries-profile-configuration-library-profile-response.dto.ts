// RESPONSIBILITY: Response DTO for library profile configuration queries (Rule 28 & Rule 116).
// FLOW: ResponseMapper -> superadmin-libraries-profile-configuration-library-profile-response.dto.ts -> QueryController.

import type { LibraryProfileConfigurationDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';

export class SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto {
  declare success: true;
  declare message: string;
  declare data: LibraryProfileConfigurationDomainRecord;
  declare requestId: string;
  declare statusCode: number;
}
