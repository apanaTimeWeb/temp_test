// RESPONSIBILITY: Pure mapping for usage-overview (response); no I/O, no framework state (Rule 89).
// FLOW: SuperadminUsageOverviewLibraryUsageDetailQueryService | SuperadminUsageOverviewSystemUsageSummaryQueryService | SuperadminUsageOverviewUsageListQueryService -> SuperadminUsageOverviewResponseMapper -> mapped output

import { Injectable } from '@nestjs/common';

import { computeSystemUsageAggregates } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-domain/superadmin-usage-overview-read-model.domain.js';

import type { SuperadminUsageOverviewLibraryUsageDetailResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-library-usage-detail-response.dto.js';
import type { SuperadminUsageOverviewSystemUsageSummaryResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-system-usage-summary-response.dto.js';
import type { SuperadminUsageOverviewUsageListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-dto/superadmin-usage-overview-usage-list-response.dto.js';
import type { LibraryUsageRecord } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

@Injectable()
export class SuperadminUsageOverviewResponseMapper {
  toListResponse(input: {
    items: readonly LibraryUsageRecord[];
    total: number;
    page: number;
    limit: number;
    allItemsForSummary?: readonly LibraryUsageRecord[];
  }): SuperadminUsageOverviewUsageListResponseDto {
    return {
      items: input.items,
      total: input.total,
      page: input.page,
      limit: input.limit,
      summary: computeSystemUsageAggregates(input.allItemsForSummary ?? input.items),
      generatedAt: new Date().toISOString(),
    };
  }

  toDetailResponse(
    library: LibraryUsageRecord,
  ): SuperadminUsageOverviewLibraryUsageDetailResponseDto {
    return {
      library,
      generatedAt: new Date().toISOString(),
    };
  }

  toSummaryResponse(
    libraries: readonly LibraryUsageRecord[],
  ): SuperadminUsageOverviewSystemUsageSummaryResponseDto {
    return {
      summary: computeSystemUsageAggregates(libraries),
      generatedAt: new Date().toISOString(),
    };
  }
}
