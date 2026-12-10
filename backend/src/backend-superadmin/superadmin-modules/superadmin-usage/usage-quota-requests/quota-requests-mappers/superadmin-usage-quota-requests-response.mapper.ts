// RESPONSIBILITY: Pure mapping for usage-quota-requests (response); no I/O, no framework state (Rule 89).
// FLOW: SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService | SuperadminUsageQuotaRequestsQuotaRequestListQueryService -> SuperadminUsageQuotaRequestsResponseMapper -> mapped output

import { Injectable } from '@nestjs/common';

import type { SuperadminUsageQuotaRequestsQuotaRequestListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-dto/superadmin-usage-quota-requests-quota-request-list-response.dto.js';
import type {
  QuotaRequestRecord,
  QuotaRequestsKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

@Injectable()
export class SuperadminUsageQuotaRequestsResponseMapper {
  computeKpis(items: readonly QuotaRequestRecord[]): QuotaRequestsKpiSummary {
    let pendingCount = 0;
    let approvedCount = 0;
    let rejectedCount = 0;
    let totalAddonMrrInr = 0;

    for (const item of items) {
      if (item.status === 'PENDING') pendingCount += 1;
      else if (item.status === 'APPROVED') {
        approvedCount += 1;
        totalAddonMrrInr += item.addonFeeMonthlyInr;
      } else if (item.status === 'REJECTED') rejectedCount += 1;
    }

    return Object.freeze({
      totalRequests: items.length,
      pendingCount,
      approvedCount,
      rejectedCount,
      totalAddonMrrInr: Math.round(totalAddonMrrInr * 100) / 100,
    });
  }

  toListResponse(
    items: readonly QuotaRequestRecord[],
    allItems?: readonly QuotaRequestRecord[],
  ): SuperadminUsageQuotaRequestsQuotaRequestListResponseDto {
    return {
      items,
      total: items.length,
      summary: this.computeKpis(allItems ?? items),
      generatedAt: new Date().toISOString(),
    };
  }
}
