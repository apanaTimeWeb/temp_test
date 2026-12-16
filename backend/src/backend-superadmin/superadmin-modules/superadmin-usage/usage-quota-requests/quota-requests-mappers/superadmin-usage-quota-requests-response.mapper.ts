// RESPONSIBILITY: Pure mapping for usage-quota-requests (response); no I/O, no framework state.
// FLOW: Services -> SuperadminUsageQuotaRequestsResponseMapper -> DTO output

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
    let branchExpansionRequestsCount = 0;
    let totalAddonMrrInr = 0;

    for (const item of items) {
      if (item.resourceType === 'BRANCH') branchExpansionRequestsCount += 1;
      if (item.status === 'PENDING') pendingCount += 1;
      else if (item.status === 'APPROVED') {
        approvedCount += 1;
        totalAddonMrrInr += item.addonFeeMonthlyInr;
      } else if (item.status === 'REJECTED') rejectedCount += 1;
    }

    return Object.freeze({
      totalRequests: items.length,
      pendingCount,
      pendingReviewCount: pendingCount,
      approvedCount,
      rejectedCount,
      branchExpansionRequestsCount,
      totalAddonMrrInr: Math.round(totalAddonMrrInr * 100) / 100,
    });
  }

  toListResponse(
    items: readonly QuotaRequestRecord[],
    meta?:
      | readonly QuotaRequestRecord[]
      | { total: number; page: number; limit: number; summary: QuotaRequestsKpiSummary },
  ): SuperadminUsageQuotaRequestsQuotaRequestListResponseDto {
    if (Array.isArray(meta)) {
      return {
        items,
        total: items.length,
        summary: this.computeKpis(meta),
        generatedAt: new Date().toISOString(),
      };
    }
    if (meta && 'summary' in meta) {
      return {
        items,
        total: meta.total,
        page: meta.page,
        limit: meta.limit,
        summary: meta.summary,
        generatedAt: new Date().toISOString(),
      };
    }
    return {
      items,
      total: items.length,
      summary: this.computeKpis(items),
      generatedAt: new Date().toISOString(),
    };
  }
}
