// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-overview-library-usage-detail-response.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import type { LibraryUsageRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export class SuperadminUsageOverviewLibraryUsageDetailResponseDto {
  @ApiProperty()
  declare library: LibraryUsageRecord;
  @ApiProperty()
  declare generatedAt: string;
}
