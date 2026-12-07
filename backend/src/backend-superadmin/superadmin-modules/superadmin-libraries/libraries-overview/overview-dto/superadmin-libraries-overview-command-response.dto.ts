// RESPONSIBILITY: Canonical command response DTO for library overview mutations (Rule 28 & Rule 116).
// FLOW: CommandController -> superadmin-libraries-overview-command-response.dto.ts -> Canonical ApiSuccess envelope.

import type { LibraryOverviewDomainRecord } from '../overview-types/superadmin-libraries-overview-types.ts';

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
