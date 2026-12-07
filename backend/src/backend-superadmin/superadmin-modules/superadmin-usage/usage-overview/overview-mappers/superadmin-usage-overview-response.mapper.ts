import { Injectable } from '@nestjs/common';
import { computeSystemUsageAggregates } from '../overview-domain/superadmin-usage-overview-read-model.domain.ts';
import type { SuperadminUsageOverviewLibraryUsageDetailResponseDto } from '../overview-dto/superadmin-usage-overview-library-usage-detail-response.dto.ts';
import type { SuperadminUsageOverviewSystemUsageSummaryResponseDto } from '../overview-dto/superadmin-usage-overview-system-usage-summary-response.dto.ts';
import type { SuperadminUsageOverviewUsageListResponseDto } from '../overview-dto/superadmin-usage-overview-usage-list-response.dto.ts';
import type { LibraryUsageRecord } from '../overview-types/superadmin-usage-overview-types.ts';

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
