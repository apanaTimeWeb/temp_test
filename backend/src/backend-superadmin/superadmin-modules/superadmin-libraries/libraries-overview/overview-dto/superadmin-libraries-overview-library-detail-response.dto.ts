import { ApiProperty } from '@nestjs/swagger';
// RESPONSIBILITY: Response DTO for library detail reads (Rule 28, Rule 82A, Rule 116).
// FLOW: ResponseMapper -> superadmin-libraries-overview-library-detail-response.dto.ts -> QueryController.

import type { LibraryOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-types/superadmin-libraries-overview-types.js';

/**
 * Canonical detail response envelope for `GET /api/v1/superadmin/libraries/:id`.
 */
export class SuperadminLibrariesOverviewLibraryDetailResponseDto {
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
