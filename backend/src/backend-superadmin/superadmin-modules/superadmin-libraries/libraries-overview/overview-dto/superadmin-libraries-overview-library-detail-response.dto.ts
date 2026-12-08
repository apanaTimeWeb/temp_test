// RESPONSIBILITY: Response DTO for library detail reads (Rule 28, Rule 82A, Rule 116).
// FLOW: ResponseMapper -> superadmin-libraries-overview-library-detail-response.dto.ts -> QueryController.

import type { LibraryOverviewDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-types/superadmin-libraries-overview-types.js';

/**
 * Canonical detail response envelope for `GET /api/v1/superadmin/libraries/:id`.
 */
export class SuperadminLibrariesOverviewLibraryDetailResponseDto {
  declare success: true;
  declare message: string;
  declare data: LibraryOverviewDomainRecord;
  declare requestId: string;
  declare statusCode: number;
}
