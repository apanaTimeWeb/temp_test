import { ApiProperty } from '@nestjs/swagger';
// RESPONSIBILITY: Canonical command response DTO for library overview mutations (Rule 28 & Rule 116).
// FLOW: CommandController -> superadmin-libraries-overview-command-response.dto.ts -> Canonical ApiSuccess envelope.

import type { LibraryOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-types/superadmin-libraries-overview-types.js';

/**
 * Canonical command response envelope for library mutations.
 */
export class SuperadminLibrariesOverviewCommandResponseDto {
  @ApiProperty()
  declare success: true;
  @ApiProperty()
  declare message: string;
  @ApiProperty()
  declare data: LibraryOverviewDomainRecord;
  @ApiProperty()
  declare requestId: string;
  @ApiProperty()
  declare statusCode: number;
}
