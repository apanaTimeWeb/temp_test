// RESPONSIBILITY: Canonical command response DTO for library overview mutations (Rule 28 & Rule 116).
// FLOW: CommandController -> superadmin-libraries-overview-command-response.dto.ts -> Canonical ApiSuccess envelope.

import type { LibraryOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-types/superadmin-libraries-overview-types.js';

/**
 * Canonical command response envelope for library mutations.
 */
export class SuperadminLibrariesOverviewCommandResponseDto {
  declare success: true;
  declare message: string;
  declare data: LibraryOverviewDomainRecord;
  declare requestId: string;
  declare statusCode: number;
}
