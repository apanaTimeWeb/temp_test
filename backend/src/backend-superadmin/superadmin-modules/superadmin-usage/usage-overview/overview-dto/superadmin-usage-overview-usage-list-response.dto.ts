// RESPONSIBILITY: Superadmin module artifact for superadmin-usage-overview-usage-list-response.dto.ts.
import { ApiProperty } from '@nestjs/swagger';
import type {
  LibraryUsageRecord,
  SystemUsageAggregates,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

export class SuperadminUsageOverviewUsageListResponseDto {
  @ApiProperty()
  declare items: readonly LibraryUsageRecord[];
  @ApiProperty()
  declare total: number;
  @ApiProperty()
  declare page: number;
  @ApiProperty()
  declare limit: number;
  @ApiProperty()
  declare summary: SystemUsageAggregates;
  @ApiProperty()
  declare generatedAt: string;
}
